from pathlib import Path
import argparse
import json
from playwright.sync_api import sync_playwright

src = Path(__file__).resolve().parents[1]
base = src / "build" / "tests"
base.mkdir(parents=True, exist_ok=True)
target = src / "assets" / "demo.html"
errors = []


def open_page(w=1440, h=922, scale=1, mobile=False, url=None):
    url = url or target
    p = browser.new_page(
        viewport={"width": w, "height": h},
        device_scale_factor=scale,
        is_mobile=mobile and engine != "firefox",
        has_touch=mobile,
    )
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on(
        "console",
        lambda m: errors.append("console " + m.text) if m.type == "error" else None,
    )
    p.on(
        "request",
        lambda r: errors.append("unexpected external request " + r.url[:100])
        if r.url.startswith(("http:", "https:"))
        else None,
    )
    p.set_default_timeout(25000)
    p.goto(url.resolve().as_uri())
    p.wait_for_load_state("load")
    p.wait_for_timeout(220)
    return p


parser = argparse.ArgumentParser(
    description="Check the offline lab and its exported component."
)
parser.add_argument(
    "engine",
    choices=["chrome", "edge", "chromium", "firefox", "webkit"],
    nargs="?",
    default="chromium",
)
engine = parser.parse_args().engine


def env(p):
    return p.evaluate(
        """()=>[...document.querySelectorAll('[data-lg]')].map(e=>['env-tl','env-tr','env-br','env-bl','guard-alpha'].map(s=>e.style.getPropertyValue('--lg-'+s)))"""
    )


def setval(p, id, v):
    p.locator("#" + id).evaluate(
        "(e,v)=>{e.value=v;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))}",
        v,
    )
    p.evaluate(
        "() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))"
    )


def select(p, key):
    p.locator('[data-bg="' + key + '"]').click()
    p.wait_for_selector(f'.scene[data-scene="{key}"]:not([aria-busy="true"])')


def sized(p):
    return p.evaluate(
        """()=>[innerWidth,innerHeight,document.documentElement.scrollWidth,document.documentElement.scrollHeight]"""
    )


def geometry(p):
    return p.evaluate(
        """()=>[...document.querySelectorAll('[data-lg]')].map(e=>[Math.round(e.getBoundingClientRect().x),Math.round(e.getBoundingClientRect().y),e.offsetWidth,e.offsetHeight])"""
    )


def new_browser(pw, engine):
    if engine in ("chrome", "edge"):
        return pw.chromium.launch(
            channel="msedge" if engine == "edge" else "chrome", headless=True
        )
    return getattr(pw, engine).launch(headless=True)


with sync_playwright() as pw:
    browser = new_browser(pw, engine)
    print("running", engine, flush=True)
    p = open_page(1280, 720)
    p.wait_for_selector(".lg-lens", state="attached", timeout=25000)
    tests = []

    def check(label, ok, extra=None):
        if not ok:
            raise AssertionError(label + " " + str(extra)[:150])
        tests.append(label)
        if len(tests) % 8 == 0:
            print(engine, len(tests), label, flush=True)

    def click(selector):
        p.locator(selector).click(timeout=25000)

    def evaluate(expr, args=None):
        return p.evaluate(expr, args)

    def bgkey():
        return p.locator(".scene").get_attribute("data-scene")

    def mode():
        return p.locator(".scene").get_attribute("data-view")

    def ticking(t=120):
        p.wait_for_timeout(t)

    def text(id):
        return p.locator("#" + id).text_content()

    def val(id):
        return p.locator("#" + id).input_value()

    check(
        "opening",
        not errors and p.locator(".lg-lens").count() == 4 and bgkey() == "skin",
        errors,
    )
    check(
        "36 material controls",
        p.locator("#controls input:is([type=range],[type=color])").count() == 36,
    )
    check(
        "4 independent color samples", len(set(tuple(row[:4]) for row in env(p))) == 4
    )
    initial = env(p)
    g = geometry(p)
    for v in ("legacy", "flat", "glass"):
        click('[data-view="' + v + '"]:is(button)')
        check("comparison " + v, mode() == v and geometry(p) == g)
    click("#tab-arc")
    p.keyboard.press("ArrowRight")
    check(
        "tabs keyboard",
        p.locator("#tab-spectrum").get_attribute("aria-selected") == "true"
        and geometry(p) == g,
    )
    click("#tab-arc")
    p.locator("#cut").focus()
    a = float(val("cut"))
    p.keyboard.press("ArrowRight")
    check("slider keyboard", abs(float(val("cut")) - a - 0.1) < 0.001)
    click("#undo")
    check("undo", float(val("cut")) == a)
    click("#redo")
    check("redo", float(val("cut")) > a)
    p.locator("#cut-value").fill("7.2")
    p.locator("#cut-value").press("Enter")
    check("numeric fine control", val("cut") == "7.2")
    setval(p, "soft", 4.1)
    click("#group-reset")
    check("group reset", float(val("cut")) == a and val("soft") == "2.8")
    panel = p.locator(".glass-panel")
    box = panel.bounding_box()
    x = box["x"] + 100
    y = box["y"] + 90
    p.mouse.move(x, y)
    p.mouse.down()
    p.mouse.move(x + 145, y + 40, steps=6)
    p.mouse.up()
    ticking(180)
    check("drag", panel.bounding_box()["x"] - box["x"] > 120 and env(p) != initial)
    click("#center")
    ticking()
    check("recenter", geometry(p) == g and env(p) == initial)
    panel.focus()
    p.keyboard.press("Shift+ArrowRight")
    check("keyboard move", geometry(p)[0][0] - g[0][0] == 40)
    p.keyboard.press("Home")
    click("#detail")
    ticking()
    check("zoomed", abs(panel.bounding_box()["width"] / box["width"] - 2) < 0.01)
    check(
        "zoom color stable",
        max(
            [
                abs(int(c1) - int(c2))
                for i in range(4)
                for c1, c2 in zip(env(p)[0][i].split(), initial[0][i].split())
            ]
        )
        < 15,
        (env(p)[0], initial[0]),
    )
    p.keyboard.press("Escape")
    check("escape restores", geometry(p) == g)
    click("#expand")
    ticking()
    check("expanded", not p.locator(".inspector").is_visible())
    p.keyboard.press("Escape")
    ticking(200)
    click("#scene-tools")
    setval(p, "drift", 95)
    ticking(250)
    check("backdrop panning", env(p)[0] != initial[0])
    click("#bg-reset")
    click("#scene-tools")
    presetlist = ["soft", "clear", "crystal", "frost"]
    for name in presetlist:
        p.locator("#material").select_option(name)
        ticking(75)
        config = evaluate(
            """()=>[...document.querySelectorAll('#controls input[type=range]')].filter(s=>!s.validity.valid||!Number.isFinite(+s.value)).map(e=>e.id)"""
        )
        check(name + " preset valid", not config, config)
    click("#reset")
    select(p, "light")
    check("light palette", val("soft") == "2.5" and env(p)[0] != initial[0])
    select(p, "dark")
    check("dark palette", val("soft") == "1.7" and env(p)[0] != initial[0])
    select(p, "prism")
    check("prism palette", len(set(env(p)[0][:4])) == 4)
    select(p, "plain")
    setval(p, "plain", "#5678ab")
    ticking()
    check(
        "solid color",
        env(p)[0][:4] == ["86 120 171"] * 4 and p.locator(".lg-lens").count() == 0,
        env(p)[0],
    )
    p.locator("#photo").set_input_files(src / "docs" / "media" / "dark.png")
    p.wait_for_selector(
        '.scene[data-scene="photo"]:not([aria-busy="true"]) .lg-lens', state="attached"
    )
    check(
        "local photo",
        bgkey() == "photo"
        and p.locator(".lg-lens").count() == 4
        and env(p)[0][0] != "86 120 171",
    )
    select(p, "skin")
    click("#tab-spectrum")
    setval(p, "dispersion", 0)
    p.wait_for_function(
        """() => {const a=document.querySelector('.lg-prism'), b=document.querySelector('.lg-lens');return !!(a&&b)&&getComputedStyle(a,'::before').opacity==='0' && getComputedStyle(b,'::before').transform===getComputedStyle(b,'::after').transform}""",
        timeout=9000,
    )
    check(
        "dispersion zero",
        evaluate(
            """()=>getComputedStyle(document.querySelector('.lg-prism'),'::before').opacity==='0' && getComputedStyle(document.querySelector('.lg-lens'),'::before').transform===getComputedStyle(document.querySelector('.lg-lens'),'::after').transform"""
        ),
    )
    setval(p, "dispersion", 89)
    setval(p, "split", 4)
    ticking()
    ticking(200)
    check(
        "channel split",
        evaluate(
            """()=>getComputedStyle(document.querySelector('.lg-lens'),'::before').transform!==getComputedStyle(document.querySelector('.lg-lens'),'::after').transform"""
        ),
    )
    click("#tab-face")
    p.locator("#ink-value").fill("321522")
    p.locator("#ink-value").press("Enter")
    check("color edit", val("ink") == "#321522")
    setval(p, "radius", 51)
    ticking(260)
    check(
        "radius constrained",
        evaluate(
            """()=>parseFloat(document.querySelector('.glass-panel .lg-lens')?.style.getPropertyValue('--_lg-cap'))===51"""
        ),
        [
            val("radius"),
            evaluate(
                """()=>document.querySelector('.glass-panel .lg-lens')?.style.getPropertyValue('--_lg-cap')"""
            ),
        ],
    )
    click("#plus")
    check("timer +5", text("clock") == "30:00")
    click("#play")
    ticking(1150)
    click("#play")
    check("start pause", text("state") == "已暂停" and text("clock").startswith("29:"))
    click("#restart")
    check("restart", text("clock") == "25:00")
    play = p.locator("#play")
    ticking(220)
    b = play.bounding_box()
    p.mouse.move(b["x"] + 40, b["y"] + 24)
    p.mouse.down()
    check("press lighting", play.get_attribute("data-lg-down") is not None)
    p.mouse.move(3, 8)
    ticking()
    p.mouse.up()
    check(
        "drag-out cancellation",
        play.get_attribute("data-lg-down") is None and text("clock") == "25:00",
    )
    # Test the clipboard boundary without reading or overwriting the OS clipboard.
    evaluate("""() => {
        Object.defineProperty(navigator, 'clipboard', {
            configurable:true, value:{writeText: async text=>{ window.copiedCSS=text }}
        });
    }""")
    click("#copy-plan")
    p.wait_for_function("() => !!window.copiedCSS")
    plan = evaluate("() => window.copiedCSS")
    check(
        "one-click plan",
        "$liquid-glass" in plan
        and "data-lg-tone=" in plan
        and "已复制" in text("copy-plan")
        and p.locator("#export-panel").is_hidden(),
    )
    check(
        "all 36 material properties",
        evaluate(
            """css => {
        const live=document.querySelector('.glass-panel').style;
        const matches=Array.from(css.matchAll(/(--lg-[a-z-]+):\\s*([^;]*);/g));
        const props=matches.filter(([_,k])=>!k.startsWith('--lg-env-')&&!k.startsWith('--lg-guard-'));
        return new Set(props.map(m=>m[1])).size===36 &&
            props.every(([_,k,v])=>live.getPropertyValue(k).trim()===v.trim())
    }""",
            plan,
        ),
    )
    check(
        "CSS only",
        "--lg-env-tl:" in plan
        and "--lg-radius: 51px;" in plan
        and not any(
            x in plan.lower()
            for x in (
                "<script",
                "<button",
                "@import",
                "url(",
                "base64",
                "dark.png",
                "blob:",
                "file:",
                '"values":',
            )
        ),
    )
    evaluate("""() => {
        navigator.clipboard.writeText=async()=>{throw Error('clipboard unavailable')};
        document.execCommand=k=>{
            window.selectedCSS=document.activeElement.value;
            return k==='copy';
        };
    }""")
    click("#copy-plan")
    check(
        "selection fallback",
        evaluate("() => window.selectedCSS") == plan
        and p.locator("#manual-css").count() == 0
        and p.locator("#export-panel").is_hidden(),
    )
    evaluate("() => {document.execCommand=()=>false}")
    click("#copy-plan")
    check(
        "manual copy",
        val("preset") == plan
        and "手动" in text("copy-state")
        and evaluate(
            "() => { const e=document.querySelector('#preset'); return e.selectionStart===0 && e.selectionEnd===e.value.length}"
        ),
    )
    click("#close-export")
    click("#export")
    css = val("preset")
    check(
        "CSS export",
        "--lg-dispersion: 0.89;" in css
        and "--lg-radius: 51px;" in css
        and "--lg-env-bl:" in css
        and "base64" not in css
        and "blob:" not in css,
    )
    result = {"css": css}
    for f in ["js", "html", "json"]:
        click("[data-format=" + f + "]")
        result[f] = val("preset")
    check("recipe json", len(json.loads(result["json"])["values"]) == 36)
    saved = dict(
        name="glass.json", mimeType="application/json", buffer=result["json"].encode()
    )
    p.locator("#import").set_input_files(
        dict(name="bad.json", mimeType="application/json", buffer=b'{"version":2}')
    )
    ticking()
    check("reject bad recipe", "无效" in text("copy-state"))
    click("#close-export")
    click("#reset")
    click("#export")
    click("[data-format=json]")
    p.locator("#import").set_input_files(saved)
    ticking()
    check(
        "restore recipe",
        val("radius") == "51" and val("dispersion") == "89" and val("ink") == "#321522",
    )
    check("no page or network errors", not errors, errors)
    for width in (320, 360, 390, 420, 768, 1024):
        p.set_viewport_size(dict(width=width, height=800))
        p.evaluate("document.documentElement.style.fontSize='125%'")
        ticking(75)
        check(
            "copy button visible at " + str(width),
            evaluate("""() => {
           const button=document.querySelector('#copy-plan').getBoundingClientRect();
           const brand=document.querySelector('h1').getBoundingClientRect();
           const undo=document.querySelector('#undo').getBoundingClientRect();
           return button.right<=innerWidth && brand.right<=undo.left+1 && button.height>=36 && brand.height<39;
        }"""),
            sized(p),
        )
    p.close()
    import shutil
    import base64

    dest = base / ("component-" + engine)
    dest.mkdir(exist_ok=True)
    root = target.resolve().parent
    for name in ["liquid-glass.css", "environment-light.js", "press-light.js"]:
        shutil.copy2(root / name, dest / name)
    photo = (
        "data:image/png;base64,"
        + base64.b64encode((src / "docs" / "media" / "dark.png").read_bytes()).decode()
    )
    body = (
        result["html"]
        .replace("<!-- <img", "<img")
        .replace('alt=""> -->', 'alt="">')
        .replace("./background.jpg", photo)
    )
    code = (
        '<!doctype html><meta charset="utf-8"><style>'
        + result["css"]
        + ".glass-area{display:grid;padding:110px;gap:25px}.my-glass{width:280px;}</style>"
        + body
        + '<script src="environment-light.js"></script><script>'
        + result["js"]
        + "</script>"
    )
    (dest / "index.html").write_text(code, encoding="utf-8")
    p = open_page(820, 680, url=dest / "index.html")
    ticking(280)
    data = env(p)
    check(
        "reusable CSS and JS",
        p.locator(".lg-lens").count() == 2 and len(data[0][1]) > 0 and not errors,
        errors,
    )
    p.evaluate(
        """()=>{document.querySelector('button').style.transform='translateX(300px)';}"""
    )
    ticking(340)
    p.evaluate("()=>lighting.update()")
    ticking(120)
    check("external environment changed", data[0] != env(p)[0], env(p))
    p.evaluate("()=>{lighting.destroy();unbind()}")
    ticking()
    check("cleanup", p.locator(".lg-lens").count() == 0 and not errors, errors)
    p.close()
    # The skill owns the base and the component markup. Paste the plan verbatim.
    (dest / "plan.html").write_text(
        '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="liquid-glass.css"><style>'
        + plan
        + '</style><section class="my-glass" data-lg="panel"><span class="lg-prism"></span>'
        + '<span class="lg-optics"></span>Example</section>',
        encoding="utf-8",
    )
    p = open_page(420, 600, url=dest / "plan.html")
    check(
        "reuse the copied plan",
        evaluate("""() => {
        const s=getComputedStyle(document.querySelector('.my-glass'));
        return s.borderTopLeftRadius==='51px' && s.getPropertyValue('--lg-dispersion').trim()==='0.89'
            && s.getPropertyValue('--lg-ink').trim()==='#321522';
    }""")
        and not errors,
        errors,
    )
    print(engine, len(tests), "OK")
    (base / (engine + "-verified.json")).write_text(
        json.dumps(tests, indent=2), encoding="utf-8"
    )
    browser.close()
