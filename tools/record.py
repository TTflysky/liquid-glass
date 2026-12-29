"""Capture the offline demo and an isolated, temporary local skill session."""

from pathlib import Path
import json
import math
import os
import shutil
import subprocess
import tempfile
from playwright.sync_api import sync_playwright

repo = Path(__file__).resolve().parents[1]
work = repo / "build"
dest = repo / "docs" / "media"
dest.mkdir(exist_ok=True, parents=True)
temp = work / "recording"
temp.mkdir(exist_ok=True, parents=True)
frames = temp / "frames"
frames.mkdir(exist_ok=True)
errors = []


def browserpage(width=1440, height=900):
    tab = browser.new_page(
        viewport={"width": width, "height": height},
        device_scale_factor=1,
        locale="zh-CN",
        color_scheme="dark",
    )
    tab.on("pageerror", lambda error: errors.append(str(error)))
    tab.on(
        "request",
        lambda request: errors.append(request.url[:80])
        if request.url.startswith(("http://", "https://"))
        else None,
    )
    tab.goto((repo / "assets" / "demo.html").as_uri())
    tab.wait_for_selector(".lg-lens", state="attached")
    tab.evaluate("document.fonts.ready")
    tab.wait_for_timeout(260)
    return tab


def ready(tab):
    tab.mouse.move(3, 4)
    tab.wait_for_timeout(310)
    tab.evaluate(
        "() => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(1))))"
    )


def choose(tab, bg, material, section):
    tab.locator("[data-bg=" + bg + "]").click()
    tab.select_option("#material", material)
    tab.locator("#tab-" + section).click()
    ready(tab)


def save(tab, name, locator=None, folder=dest):
    ready(tab)
    destfile = folder / (name + ".png")
    if locator:
        tab.locator(locator).screenshot(path=str(destfile))
    else:
        tab.screenshot(path=str(destfile))
    print(name, destfile.stat().st_size, flush=True)


def keep(tab, title):
    tab.click("#new-plan")
    tab.fill("#plan-name", title)
    tab.click("#confirm-plan")
    tab.wait_for_selector("#plan-dialog", state="hidden")


def quiet(tab):
    tab.wait_for_function("()=>!document.querySelector('#notice').textContent")
    ready(tab)


def shot_stills():
    tab = browserpage()
    save(tab, "studio")
    tab.locator("#cut-value").fill("7")
    tab.locator("#cut-value").press("Enter")
    tab.locator("#detail").click()
    for mode in ["legacy", "glass"]:
        tab.locator("button[data-view=" + mode + "]").click()
        save(tab, "arc-" + mode, ".scene", temp)
    tab.locator("#detail").click()
    for scene, mat, group in [
        ("skin", "soft", "arc"),
        ("light", "clear", "arc"),
        ("dark", "frost", "arc"),
        ("prism", "crystal", "spectrum"),
    ]:
        choose(tab, scene, mat, group)
        save(tab, scene, ".scene", temp)
        keep(
            tab,
            {
                "skin": "暖肤柔光",
                "light": "冰透",
                "dark": "极夜云雾",
                "prism": "琉璃彩光",
            }[scene],
        )
        if scene == "prism":
            quiet(tab)
            save(tab, "spectrum")
            tab.click("#manage-plans")
            save(tab, "library", "#plan-dialog")
            tab.click("#close-plans")
            tab.locator("#export").click()
            save(tab, "export", folder=temp)
    tab.close()
    mob = browserpage(390, 844)
    for bg, preset, label in [
        ("skin", "soft", "暖肤柔光"),
        ("dark", "frost", "极夜"),
        ("prism", "crystal", "琉璃彩光"),
    ]:
        choose(mob, bg, preset, "spectrum")
        keep(mob, label)
    quiet(mob)
    save(mob, "mobile", folder=temp)
    mob.close()
    print("errors", errors)
    assert not errors


counter = 0


def synced_example():
    # Never photograph an installed library. Stop if the fixed port is occupied.
    with tempfile.TemporaryDirectory(dir=temp) as directory:
        service = subprocess.Popen(
            ["node", repo / "scripts/studio.cjs", "--no-open"],
            env=dict(os.environ, LIQUID_GLASS_HOME=directory),
            stdout=subprocess.PIPE,
        )
        try:
            address = "http://127.0.0.1:47219/"
            if address.encode() not in service.stdout.readline():
                raise RuntimeError("Close the local studio before recording.")
            tab = browser.new_page(
                viewport={"width": 1420, "height": 920},
                device_scale_factor=2,
                locale="zh-CN",
                reduced_motion="reduce",
            )
            tab.goto(address)
            tab.locator("#skill-sync[data-sync=ready]").wait_for(state="attached")
            for index, (bg, material, name) in enumerate(
                [
                    ("skin", "soft", "暖肤柔光"),
                    ("dark", "frost", "极夜云雾"),
                    ("light", "clear", "海盐柔光"),
                    ("prism", "crystal", "琉璃彩光"),
                ]
            ):
                tab.locator(f"button[data-bg={bg}]").click()
                tab.select_option("#material", material)
                keep(tab, name)
                tab.locator("#sync-label").filter(
                    has_text=f"· {index + 1} 份"
                ).wait_for(state="attached")
            tab.click("#manage-plans")
            tab.locator("#plan-dialog").screenshot(path=dest / "sync.png")
            tab.close()
        finally:
            service.terminate()
            service.wait(timeout=10)


def filename(k):
    return frames / ("%04d.png" % k)


def capture_frame(tab, hold=1):
    global counter
    tab.evaluate(
        "() => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(1))))"
    )
    frame = filename(counter)
    if frame.exists():
        frame.unlink()
    tab.screenshot(path=str(frame), animations="allow")
    counter += 1
    for j in range(1, hold):
        dupe = filename(counter)
        if dupe.exists():
            dupe.unlink()
        try:
            os.link(frame, dupe)
        except OSError:
            shutil.copyfile(frame, dupe)
        counter += 1


def sample(tab):
    return tab.evaluate(
        """()=>Array.from(document.querySelectorAll('[data-lg]')).map(el=>['tl','tr','br','bl'].map(x=>el.style.getPropertyValue('--lg-env-'+x)))"""
    )


def tween(n):
    for i in range(n):
        t = (i + 1) / n
        yield 0.5 - 0.5 * math.cos(t * math.pi)


def slide(tab, slider, target, frames=26):
    loc = tab.locator("#" + slider)
    box = loc.bounding_box()
    limit = loc.evaluate("(e)=>[+e.min,+e.max,+e.value]")

    def coord(val):
        return (
            box["x"]
            + 8
            + (val - limit[0]) / (limit[1] - limit[0]) * (box["width"] - 16)
        )

    start = coord(limit[2])
    end = coord(target)
    y = box["y"] + box["height"] / 2
    tab.mouse.move(start, y)
    tab.mouse.down()
    for v in tween(frames):
        tab.mouse.move(start + v * (end - start), y)
        capture_frame(tab)
    tab.mouse.up()
    print(slider, loc.input_value(), flush=True)


def record():
    tab = browserpage()
    choose(tab, "prism", "crystal", "spectrum")
    meta = {"fps": 24}
    el = tab.locator(".glass-panel")
    bounds = el.bounding_box()
    x = bounds["x"] + bounds["width"] / 2
    y = bounds["y"] + bounds["height"] / 2
    meta["scene"] = tab.locator(".scene").bounding_box()
    meta["sample"] = []
    capture_frame(tab, 12)
    tab.mouse.move(x, y)
    tab.mouse.down()
    ax, ay = 0, 0
    for dx, dy, n, pause in [(-189, -60, 31, 7), (205, 60, 48, 8), (0, 0, 32, 0)]:
        for t in tween(n):
            tab.mouse.move(x + ax + (dx - ax) * t, y + ay + (dy - ay) * t)
            capture_frame(tab)
        if pause:
            capture_frame(tab, pause)
        ax, ay = dx, dy
        meta["sample"].append(sample(tab))
        print(counter, dx, dy, flush=True)
    tab.mouse.up()
    ready(tab)
    capture_frame(tab, 6)
    meta["loop"] = counter
    assert len({str(c) for c in meta["sample"]}) == 3
    slide(tab, "split", 7.6, 28)
    capture_frame(tab, 11)
    slide(tab, "split", 1.2, 26)
    capture_frame(tab, 13)
    meta["skin"] = counter
    tab.close()
    tab = browserpage()
    choose(tab, "prism", "crystal", "spectrum")
    keep(tab, "琉璃彩光")
    choose(tab, "skin", "soft", "arc")
    quiet(tab)
    tab.locator("#cut-value").fill("7")
    tab.locator("#cut-value").press("Enter")
    tab.locator("#detail").click()
    tab.locator("button[data-view=legacy]").click()
    ready(tab)
    capture_frame(tab, 37)
    tab.locator("button[data-view=glass]").click()
    ready(tab)
    capture_frame(tab, 36)
    slide(tab, "cut", 10.2, 25)
    slide(tab, "cut", 4.5, 27)
    capture_frame(tab, 10)
    tab.locator("#detail").click()
    ready(tab)
    capture_frame(tab, 24)
    # Demonstrate the actual save dialog, switching and the spoken example.
    meta["plans"] = counter
    tab.click("#new-plan")
    ready(tab)
    capture_frame(tab, 18)
    for n in range(1, 5):
        tab.fill("#plan-name", "暖肤柔光"[:n])
        capture_frame(tab, 6)
    capture_frame(tab, 25)
    tab.click("#confirm-plan")
    ready(tab)
    capture_frame(tab, 22)
    tab.get_by_role("button", name="琉璃彩光", exact=True).click()
    ready(tab)
    capture_frame(tab, 31)
    tab.click("#manage-plans")
    ready(tab)
    capture_frame(tab, 21)
    tab.click("#show-guide")
    ready(tab)
    assert "琉璃彩光" in tab.locator("#voice-example").inner_text()
    capture_frame(tab, 88)
    tab.click("#close-plans")
    tab.get_by_role("button", name="暖肤柔光", exact=True).click()
    ready(tab)
    capture_frame(tab, 45)
    meta["export"] = counter
    # Use an isolated clipboard in the capture session. The app does the copy and renders its own feedback.
    tab.evaluate(
        "() => Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.received=text}},configurable:true})"
    )
    tab.locator("#copy-plan").click()
    tab.wait_for_function(
        '() => window.received && window.received.includes("$liquid-glass")'
    )
    css = tab.evaluate("() => window.received")
    assert (
        css.count("--lg-") >= 36
        and "url(" not in css
        and "<script" not in css
        and "--lg-cut: 4.5px" in css
    )
    (temp / "copied.css").write_text(css, encoding="utf-8")
    capture_frame(tab, 46)
    tab.wait_for_function(
        "() => !document.getElementById('copy-plan').hasAttribute('data-done')"
    )
    ready(tab)
    capture_frame(tab, 19)
    tab.close()
    meta["len"] = counter
    print("done", counter, "frames", errors)
    assert not errors
    (temp / "frames.json").write_text(json.dumps(meta, indent=2), encoding="utf8")


def ff(src, out, *args, flags=()):
    subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-loglevel",
            "error",
            "-y",
            "-filter_threads",
            "2",
            "-filter_complex_threads",
            "2",
            *flags,
            "-threads",
            "2",
            "-i",
            str(src),
            *args,
            str(out),
        ],
        check=True,
    )
    print(out.name, out.stat().st_size, flush=True)


def still(name, crop, output=None):
    ff(
        temp / (name + ".png"),
        dest / ((output or name) + ".png"),
        "-vf",
        crop,
        "-compression_level",
        "9",
        "-frames:v",
        "1",
    )


def encode():
    for name in ["skin", "light", "dark", "prism"]:
        still(name, "crop=700:460:116:111")
    for name in ["arc-legacy", "arc-glass"]:
        still(name, "crop=440:186:58:64")
    still("mobile", "crop=390:844:0:0")

    # The preview starts and ends at the same position.
    fs = str(temp / "frames" / "%04d.png")
    frameopt = ("-framerate", "24", "-start_number", "0")
    ff(
        fs,
        dest / "drag.webp",
        "-vf",
        "trim=end_frame=144,crop=932:540:44:147,format=bgra",
        "-frames:v",
        "144",
        "-vcodec",
        "libwebp_anim",
        "-quality",
        "87",
        "-compression_level",
        "4",
        "-loop",
        "0",
        flags=frameopt,
    )

    meta = json.loads((temp / "frames.json").read_text())
    print("frames", meta["len"], "loop", meta["loop"], meta["skin"], meta["export"])
    assert meta["loop"] == 144
    # Encode only changed frames for the short library walkthrough.
    ff(
        fs,
        dest / "plans.webp",
        "-vf",
        f"trim=start_frame={meta['plans']}:end_frame={meta['export']},setpts=PTS-STARTPTS,fps=6,scale=960:-2:flags=lanczos,format=bgra",
        "-frames:v",
        str((meta["export"] - meta["plans"] + 3) // 4),
        "-vcodec",
        "libwebp_anim",
        "-quality",
        "88",
        "-compression_level",
        "4",
        "-loop",
        "0",
        flags=frameopt,
    )
    fs = str(temp / "frames" / "%04d.png")
    ff(
        fs,
        dest / "demo.mp4",
        "-frames:v",
        str(meta["len"]),
        "-c:v",
        "libx264",
        "-threads",
        "3",
        "-crf",
        "16",
        "-pix_fmt",
        "yuv420p",
        "-preset",
        "medium",
        "-movflags",
        "+faststart",
        "-an",
        flags=("-framerate", "24"),
    )
    (dest.parent / "example.css").write_bytes(
        (temp / "copied.css").read_text(encoding="utf8").rstrip().encode("utf-8")
        + b"\n"
    )


if __name__ == "__main__":
    if not shutil.which("ffmpeg"):
        raise SystemExit(
            "Install FFmpeg with libx264 and libwebp_anim before recording."
        )
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", headless=True)
        synced_example()
        shot_stills()
        record()
        browser.close()
    encode()
