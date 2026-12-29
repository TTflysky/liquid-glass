"""Browser acceptance tests for the saved glass plans. No real network or clipboard."""

import argparse
import json
import re
import subprocess
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "docs" / "index.html"
URL = "https://glass.test/studio/"
KEY = "liquid-glass.plans.v1"
errors = []
count = 0


def check(label, ok):
    global count
    if not ok:
        raise AssertionError(label)
    count += 1
    if count % 10 == 0:
        print(count, label, flush=True)


def launch(pw, engine):
    if engine in ("chrome", "edge"):
        return pw.chromium.launch(
            channel="msedge" if engine == "edge" else "chrome", headless=True
        )
    return getattr(pw, engine).launch(headless=True)


def studio(browser, ctx=None, width=1280, height=812, init=None):
    if ctx is None:
        ctx = browser.new_context(
            viewport={"width": width, "height": height},
            locale="zh-CN",
            reduced_motion="reduce",
            accept_downloads=True,
        )
    p = ctx.new_page()
    p.set_default_timeout(12000)

    def intercept(route):
        if route.request.url == URL:
            route.fulfill(path=SITE, content_type="text/html;charset=UTF-8")
        elif route.request.url.endswith("/favicon.ico"):
            route.fulfill(status=204, body="")
        else:
            errors.append("Unexpected request: " + route.request.url[:76])
            route.abort()

    # WebKit also routes local blob: images with a wildcard. Only intercept network URLs.
    p.route(re.compile(r"^https?://"), intercept)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.add_init_script(
        "Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.copied=s},configurable:true});"
    )
    if init:
        p.add_init_script(init)
    p.goto(URL)
    p.wait_for_selector("#new-plan", state="visible")
    return p


def library(p):
    return p.evaluate("key=>JSON.parse(localStorage.getItem(key))", KEY)


def value(p, key, v):
    p.locator("#" + key).evaluate(
        """(e,v)=>{e.value=v;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))}""",
        v,
    )


def create(p, title):
    p.click("#new-plan")
    p.fill("#plan-name", title)
    p.press("#plan-name", "Enter")
    p.wait_for_selector("#plan-dialog", state="hidden")


def file(p, data):
    data = json.dumps(data, ensure_ascii=False) if not isinstance(data, bytes) else data
    p.set_input_files(
        "#library-file",
        {
            "name": "backup.json",
            "mimeType": "application/json",
            "buffer": data.encode("utf-8") if isinstance(data, str) else data,
        },
    )


def pick(p, title):
    p.locator("#plan-list button").filter(has_text=title).first.click()


def text(p, sel):
    return p.locator(sel).text_content()


def skill_backup_test(p, backup, download):
    # Invoke without a shell, including a title containing HTML metacharacters.
    with tempfile.TemporaryDirectory(prefix="glass-", dir=ROOT / "build") as folder:

        def read_plan(path, *args):
            return subprocess.run(
                ["node", str(ROOT / "scripts" / "read-plan.cjs"), str(path), *args],
                check=False,
                capture_output=True,
                encoding="utf-8",
            )

        location = download.path()
        names = read_plan(location)
        check(
            "skill lists exact names",
            names.returncode == 0
            and json.loads(names.stdout) == [item["name"] for item in backup["plans"]],
        )
        title = backup["plans"][0]["name"]
        output = read_plan(location, title)
        css = output.stdout
        check(
            "skill exports only validated material tokens",
            output.returncode == 0
            and title not in css
            and "url(" not in css
            and css.count("--lg-") == 36,
        )
        p.keyboard.press("Escape")
        p.evaluate("window.copied=''")
        p.click("#copy-plan")
        p.wait_for_function("()=>!!window.copied")
        copied = p.evaluate("window.copied")
        declarations = [
            line.strip()
            for line in css.splitlines()
            if line.strip().startswith("--lg-")
        ]
        check(
            "36 values match browser CSS",
            len(set(declarations)) == 36
            and all(line in copied for line in declarations)
            and "--lg-cut: 7.3px;" in declarations
            and css.splitlines()[0] == copied.splitlines()[0],
        )
        p.click("#manage-plans")
        missing = read_plan(location, "未知方案")
        check(
            "unknown name produces no CSS",
            missing.returncode != 0 and not missing.stdout,
        )
        problem = Path(folder) / "无效 方案.json"
        for key, value in [
            ("cut", 3.25),
            ("fog", 1000),
            ("dye", "#ffffff; color: blue"),
        ]:
            item = json.loads(json.dumps(backup))
            item["plans"][0]["recipe"]["values"][key] = value
            problem.write_text(json.dumps(item), encoding="utf-8")
            run = read_plan(problem, title)
            check(
                "skill rejects invalid " + key, run.returncode != 0 and not run.stdout
            )
        item = json.loads(json.dumps(backup))
        item["plans"][1]["name"] = title
        problem.write_text(json.dumps(item), encoding="utf-8")
        run = read_plan(problem, title)
        check("skill rejects ambiguous title", run.returncode != 0 and not run.stdout)


def slow_palette(p):
    p.wait_for_selector('.scene:not([aria-busy="true"]) .lg-lens', state="attached")
    p.evaluate("""()=>{
      const decode=HTMLImageElement.prototype.decode;
      const sel=q=>document.querySelector(q);
      window.waitBeforeCopy=bg=>{
        let resume;
        const gate=new Promise(done=>{resume=done;});
        HTMLImageElement.prototype.decode=async function(){
          await gate;return decode.call(this);
        };
        window.finishDecode=()=>{HTMLImageElement.prototype.decode=decode;resume()};
        window.copied='';
        sel('[data-bg="'+bg+'"]').click();
        sel('#copy-plan').click();
      };
      waitBeforeCopy("light");
    }""")
    check(
        "copy waits for the new palette",
        p.evaluate(
            "!window.copied && document.querySelector('#copy-plan').textContent.includes('取色中')"
        ),
    )
    p.evaluate("finishDecode()")
    p.wait_for_function("()=>!!window.copied")
    check(
        "all four current corner colors are copied",
        p.evaluate("""()=>{
      const panel=document.querySelector('.glass-panel');
      return ['tl','tr','bl','br'].every(key=>{
        const variable='--lg-env-'+key;
        const value=panel.style.getPropertyValue(variable);
        return value&&window.copied.includes(variable+': '+value+';');
      })
    }"""),
    )
    p.evaluate("""()=>{
        waitBeforeCopy("dark");
        document.querySelector('[data-bg="plain"]').click();
        finishDecode();
    }""")
    p.wait_for_function(
        "()=>document.querySelector('#notice').textContent.includes('预览已改变')"
    )
    check("a newer selection cancels a queued copy", p.evaluate("!window.copied"))
    p.context.close()


def main(browser):
    slow_palette(studio(browser))
    p = studio(browser)
    check(
        "empty initial state",
        p.is_visible("#plan-empty") and not p.is_visible("#update-plan"),
    )
    value(p, "cut", 5.7)
    p.locator("#new-plan").focus()
    p.keyboard.press("Enter")
    check(
        "keyboard opens focused form",
        p.evaluate("document.activeElement.id==='plan-name'"),
    )
    p.fill("#plan-name", "   ")
    p.press("#plan-name", "Enter")
    check("empty name rejected", p.is_visible("#plan-alert") and library(p) is None)
    p.fill("#plan-name", "  暖肤柔光   A ")
    p.press("#plan-name", "Enter")
    warm = library(p)["plans"][0]
    check(
        "trimmed snapshot",
        warm["name"] == "暖肤柔光 A"
        and len(warm["recipe"]["values"]) == 36
        and warm["recipe"]["values"]["cut"] == 5.7,
    )
    p.click("#new-plan")
    p.fill("#plan-name", "暖肤柔光 a")
    p.press("#plan-name", "Enter")
    check(
        "case insensitive duplicate",
        "同名" in text(p, "#plan-alert") and len(library(p)["plans"]) == 1,
    )
    p.keyboard.press("Escape")
    check(
        "Escape restores trigger",
        not p.is_visible("#plan-dialog")
        and p.evaluate("document.activeElement.id==='new-plan'"),
    )
    p.click('[data-bg="prism"]')
    p.select_option("#material", "crystal")
    value(p, "cut", 8.4)
    value(p, "split", 6.4)
    value(p, "drift", -42)
    value(p, "brightness", 108)
    check(
        "dirty indication",
        p.is_visible("#update-plan")
        and p.locator("#plan-list button[data-dirty]").count() == 1,
    )
    create(p, "琉璃")
    check(
        "save as new leaves original",
        library(p)["plans"][1] == warm and not p.is_visible("#update-plan"),
    )
    pick(p, "暖肤")
    check(
        "click switches all",
        p.input_value("#cut-value") == "5.7"
        and p.input_value("#drift") == "0"
        and p.locator(".scene").get_attribute("data-scene") == "skin",
    )
    p.click("#undo")
    check(
        "undo switch",
        p.input_value("#cut-value") == "8.4"
        and "琉璃" in text(p, "#plan-list [aria-pressed=true]"),
    )
    p.click("#redo")
    check(
        "redo switch",
        p.input_value("#cut-value") == "5.7" and not p.is_visible("#update-plan"),
    )
    pick(p, "琉璃")
    value(p, "cut", 7.3)
    p.reload()
    check(
        "reload restores last selected, not draft",
        p.input_value("#cut-value") == "8.4"
        and p.input_value("#split") == "6.4"
        and p.input_value("#drift") == "-42"
        and p.input_value("#brightness") == "108"
        and not p.is_visible("#update-plan"),
    )
    p.click("#copy-plan")
    p.wait_for_function("() => !!window.copied")
    css = p.evaluate("window.copied")
    check(
        "copy only selected CSS",
        "$liquid-glass | v1" in css
        and "--lg-cut: 8.4px" in css
        and "琉璃" not in css
        and "url(" not in css
        and "暖肤" not in css,
    )
    value(p, "cut", 7.3)
    p.click("#update-plan")
    p.click("#cancel-plan")
    check(
        "cancel update",
        library(p)["plans"][0]["recipe"]["values"]["cut"] == 8.4
        and p.is_visible("#update-plan"),
    )
    p.click("#update-plan")
    p.click("#confirm-plan")
    check(
        "update snapshot",
        library(p)["plans"][0]["recipe"]["values"]["cut"] == 7.3
        and not p.is_visible("#update-plan"),
    )
    p.click("#manage-plans")
    p.locator(".rename-plan").first.click()
    p.fill("#plan-name", "彩光 <em>1</em>")
    p.click("#confirm-plan")
    check(
        "rename treated as text",
        p.locator("#saved-plans em").count() == 0
        and "彩光 <em>1</em>" in text(p, "#plan-list"),
    )
    p.locator(".remove-plan").first.click()
    check(
        "destructive action safe focus",
        p.evaluate("document.activeElement.id==='cancel-plan'"),
    )
    p.keyboard.press("Escape")
    check(
        "Escape returns to library",
        p.is_visible("#plan-manager") and len(library(p)["plans"]) == 2,
    )
    with p.expect_download() as pending:
        p.click("#backup-plans")
    download = pending.value
    backup = json.loads(download.path().read_text(encoding="utf-8"))
    check(
        "portable backup has no local IDs",
        download.suggested_filename == "liquid-glass-plans.json"
        and len(backup["plans"]) == 2
        and "id" not in backup["plans"][0]
        and "active" not in backup,
    )
    skill_backup_test(p, backup, download)
    p.locator(".remove-plan").first.click()
    p.click("#confirm-plan")
    check(
        "delete preserves view",
        library(p)["active"] is None
        and p.input_value("#cut-value") == "7.3"
        and p.locator("#plan-list button").count() == 1,
    )
    p.keyboard.press("Escape")
    check("manager dismissed", not p.is_visible("#plan-dialog"))
    # A new browser context has no access to the other one's local storage.
    m = studio(browser, width=320, height=568)
    m.click("#manage-plans")
    check("empty backup unavailable", m.is_disabled("#backup-plans"))
    file(m, backup)
    m.wait_for_function("()=>document.querySelectorAll('.plan-item').length===2")
    check("small screen import", m.locator(".plan-item").count() == 2)
    file(m, backup)
    m.wait_for_function(
        "()=>document.getElementById('plan-alert').textContent.includes('无需重复')"
    )
    check("idempotent merge", len(library(m)["plans"]) == 2)
    edited = json.loads(json.dumps(backup))
    edited["plans"][0]["recipe"]["values"]["cut"] = 2
    file(m, edited)
    m.wait_for_function("()=>document.querySelectorAll('.plan-item').length===3")
    check(
        "different same name auto numbered",
        library(m)["plans"][2]["name"].endswith("(2)")
        and library(m)["plans"][0]["recipe"]["values"]["cut"] == 7.3,
    )
    file(m, warm["recipe"])
    m.wait_for_function("()=>document.querySelectorAll('.plan-item').length===4")
    check(
        "version 2 recipe accepted", library(m)["plans"][-1]["recipe"] == warm["recipe"]
    )
    snap = library(m)
    edited["plans"][0]["name"] = "全新的方案"
    edited["plans"][1]["recipe"]["values"]["dye"] = "url(https://glass.test/invalid)"
    for bad in (
        edited,
        {"format": "liquid-glass-plans", "version": 5},
        b"not JSON",
        b"*" * 1048577,
    ):
        m.evaluate("document.querySelector('#plan-alert').textContent=''")
        file(m, bad)
        m.wait_for_function(
            "()=>document.getElementById('plan-alert').textContent.includes('无效')"
        )
        check("invalid import leaves library intact", library(m) == snap)
    m.locator(".plan-pick").first.click()
    check(
        "tap imported plan",
        m.input_value("#cut-value") == "7.3" and m.input_value("#drift") == "-42",
    )
    m.reload()
    check("manager selected plan persists", m.input_value("#cut-value") == "7.3")
    m.click("#manage-plans")
    m.click("#show-guide")
    check(
        "guide uses the active plan name as plain text",
        "彩光 <em>1</em>" in text(m, "#voice-example")
        and m.locator("#voice-example em").count() == 0,
    )
    check(
        "no overflow in narrow guide",
        m.evaluate(
            "()=>document.querySelector('#plan-dialog').scrollWidth<=document.querySelector('#plan-dialog').clientWidth+1"
        ),
    )
    m.keyboard.press("Escape")
    check("guide returns to manager", m.is_visible("#plan-manager"))
    m.click("#close-plans")
    for w, h in [
        (320, 568),
        (360, 740),
        (390, 844),
        (768, 1024),
        (900, 675),
        (1280, 720),
        (1440, 900),
    ]:
        m.set_viewport_size({"width": w, "height": h})
        value(m, "cut", 6.2)
        m.click("#manage-plans")
        check(
            "width " + str(w),
            m.evaluate(
                """()=> [document.documentElement,...document.querySelectorAll('#plan-dialog,.tray,.collection,.plan-foot')].every(el=>el.clientWidth>=el.scrollWidth-1) && document.querySelector('#plan-dialog').getBoundingClientRect().right<=innerWidth"""
            ),
        )
        m.keyboard.press("Escape")
    m.context.close()
    q = studio(browser, ctx=p.context)
    create(q, "另一个标签页")
    p.wait_for_function(
        "()=>document.querySelector('#plan-list').textContent.includes('另一个标签页')"
    )
    check("cross-tab sync preserves current work", p.input_value("#cut-value") == "7.3")
    check("other tab cannot reopen a closed dialog", not p.is_visible("#plan-dialog"))
    p.click("#manage-plans")
    p.locator(".rename-plan").first.click()
    q.click("#manage-plans")
    q.locator(".rename-plan").first.click()
    q.fill("#plan-name", "其他页已修改")
    q.click("#confirm-plan")
    p.wait_for_function(
        "()=>document.querySelector('#plan-list').textContent.includes('其他页已修改')"
    )
    p.fill("#plan-name", "不要覆盖")
    p.click("#confirm-plan")
    check(
        "stale changes do not overwrite",
        library(p)["plans"][0]["name"] == "其他页已修改"
        and "重新选择" in text(p, "#plan-alert"),
    )
    p.keyboard.press("Escape")
    q.close()
    p.click('[data-bg="plain"]')
    value(p, "plain", "#13a8d5")
    p.select_option("#palette", "dark")
    value(p, "brightness", 126)
    create(p, "私有纯色")
    p.reload()
    check(
        "plain color restored",
        p.input_value("#plain") == "#13a8d5"
        and p.input_value("#brightness") == "126"
        and p.input_value("#palette") == "dark"
        and p.locator(".scene").get_attribute("data-scene") == "plain",
    )
    local = p.locator(".glass-panel").screenshot()
    p.set_input_files(
        "#photo", {"name": "do-not-store.png", "mimeType": "image/png", "buffer": local}
    )
    p.wait_for_selector('.scene[data-scene="photo"]')
    create(p, "自选背景")
    persisted = json.dumps(library(p))
    check(
        "photo never persisted",
        len(persisted) < 12000
        and not any(
            x in persisted for x in ["blob:", "data:image", "do-not-store.png"]
        ),
    )
    pick(p, "私有纯色")
    pick(p, "自选背景")
    check(
        "same session reuses photo",
        p.locator(".scene").get_attribute("data-scene") == "photo",
    )
    p.reload()
    check(
        "restore without photo",
        p.locator(".scene").get_attribute("data-scene") == "dark"
        and "图片" in text(p, "#notice"),
    )
    p.context.close()
    for label, script in [
        (
            "read blocked",
            "Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError')}})",
        ),
        (
            "write blocked",
            "Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')}",
        ),
        ("corrupt", "localStorage.setItem('liquid-glass.plans.v1','bad library')"),
    ]:
        z = studio(browser, init=script)
        create(z, "临时预览")
        check(
            label + " session warning",
            z.locator("#plan-list button").count() == 1
            and "仅本次" in text(z, "#notice"),
        )
        if label == "corrupt":
            check(
                "corrupt data preserved",
                z.evaluate("key=>localStorage.getItem(key)", KEY) == "bad library",
            )
        z.context.close()
    p = studio(browser)
    for bg in ["skin", "light", "dark", "prism"]:
        p.click('[data-bg="' + bg + '"]')
        for preset in ["clear", "soft", "crystal", "frost"]:
            p.select_option("#material", preset)
            create(p, bg + " " + preset)
    p.reload()
    check(
        "all presets survive schema checks",
        p.locator("#plan-list button").count() == 16,
    )
    p.locator("#plan-list button").last.click()
    value(p, "cut", 4.9)
    check(
        "update action keeps the current plan visible",
        p.evaluate("""()=>{
        const list=document.querySelector('#plan-list');
        const chip=list.querySelector('[aria-pressed="true"]').getBoundingClientRect();
        const bounds=list.getBoundingClientRect();
        return !!list.querySelector('[data-dirty]')&&chip.left>=bounds.left-1&&chip.right<=bounds.right+1;
    }"""),
    )
    p.evaluate(
        "()=>{Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')}}"
    )
    p.click("#new-plan")
    p.click("#confirm-plan")
    check(
        "quota during update preserves library",
        "无法写入" in text(p, "#plan-alert") and len(library(p)["plans"]) == 16,
    )
    p.context.close()
    check("no network or JS errors: " + str(errors)[:200], not errors)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Exercise the saved glass plans in a temporary browser profile."
    )
    parser.add_argument(
        "engine",
        choices=["chrome", "edge", "chromium", "firefox", "webkit"],
        nargs="?",
        default="chromium",
    )
    engine = parser.parse_args().engine
    with sync_playwright() as pw:
        browser = launch(pw, engine)
        try:
            main(browser)
        finally:
            browser.close()
    print(engine, count, "OK")
