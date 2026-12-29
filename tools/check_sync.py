"""Real browser + disposable loopback studio. No real browser profile or user plans."""

import json
import os
import subprocess
import tempfile
import sys
from pathlib import Path
from urllib.request import urlopen
from playwright.sync_api import sync_playwright

from check_plans import launch, create, value, KEY

ROOT = Path(__file__).resolve().parents[1]
CODE = Path(os.environ.get("GLASS_TEST_ROOT", ROOT))
LOCAL = "http://127.0.0.1:47219/"
WEB = "https://ttflysky.github.io/liquid-glass/"
errors = []
checks = 0


def check(ok, what):
    global checks
    if not ok:
        raise AssertionError(what)
    checks += 1
    print(checks, what, flush=True)


def event_handling(p):
    p.set_default_timeout(18000)
    p.on(
        "requestfailed",
        lambda r: print(
            "network:", r.url.split("#")[0][:65], r.failure[:85], flush=True
        )
        if r.url.startswith(LOCAL)
        else None,
    )
    p.on("pageerror", lambda e: errors.append(str(e)[:120]))
    p.on(
        "console",
        lambda m: errors.append(m.text.split("#")[0][:500])
        if m.type == "error"
        else None,
    )


def status(p, state="ready", n=None):
    try:
        box = p.locator(f'#skill-sync[data-sync="{state}"] #sync-label')
        if n is not None:
            box = box.filter(has_text=f"· {n} 份")
        box.wait_for(state="attached")
        if n is not None:
            p.locator("#sync-dot[data-sync=ready]").wait_for(state="attached")
    except Exception:
        print("Sync state:", p.locator("#sync-label").text_content(), errors[:3])
        raise


def shot(p, name):
    if out := os.environ.get("GLASS_SHOTS"):
        folder = Path(out)
        folder.mkdir(exist_ok=True, parents=True)
        p.screenshot(path=folder / f"{name}.png", animations="disabled")


def verify(browser, env):
    def read(*args, fail=False):
        r = subprocess.run(
            ["node", CODE / "scripts/read-plan.cjs", *args],
            env=env,
            text=True,
            encoding="utf-8",
            capture_output=True,
            check=False,
        )
        assert (r.returncode != 0) == fail, r.stderr[:80]
        return r.stdout.strip()

    profile = dict(
        viewport={"width": 1392, "height": 868}, locale="zh-CN", reduced_motion="reduce"
    )
    ctx = browser.new_context(**profile)
    ctx.on("page", event_handling)
    if not os.environ.get("GLASS_TEST_LIVE"):
        ctx.route(
            WEB + "**",
            lambda route: route.fulfill(
                path=ROOT / "docs/index.html", content_type="text/html;charset=utf-8"
            ),
        )
    page = ctx.new_page()
    page.goto(LOCAL)
    status(page)
    check(
        page.locator(".logo").evaluate("i=>i.complete && i.naturalWidth===96"),
        "local icon",
    )
    check(read("--local") == "[]", "clean personal library")
    value(page, "cut", 5.7)
    create(page, "薄雾 · 微蓝")
    status(page, n=1)
    css = read("--local", "薄雾微蓝")
    check(
        "--lg-cut: 5.7" in css and "薄雾" not in css,
        "name lookup ignores spoken spaces and punctuation",
    )
    value(page, "cut", 7.3)
    page.click("#update-plan")
    page.click("#confirm-plan")
    status(page, n=1)
    check("--lg-cut: 7.3" in read("--desktop", "薄雾 · 微蓝"), "update reaches skill")
    page.click("#manage-plans")
    page.locator(".plan-item button").nth(1).click()
    page.fill("#plan-name", "海盐柔光")
    page.click("#confirm-plan")
    status(page, n=1)
    check(
        read("--local", "薄雾微蓝", fail=True) == ""
        and "--lg-cut: 7.3" in read("--local", "海盐柔光"),
        "rename and forget old name",
    )
    page.click("#close-plans")
    create(page, "晨曦")
    status(page, n=2)
    page.click("#manage-plans")
    shot(page, "desktop-sync")
    page.locator(".plan-item button").nth(2).click()
    page.click("#confirm-plan")
    status(page, n=1)
    check(json.loads(read("--desktop")) == ["海盐柔光"], "deletion sync")
    page.click("#close-plans")
    # A different clean browser on this machine must recover from the validated disk copy.
    fresh = browser.new_context(**profile)
    fresh.on("page", event_handling)
    second = fresh.new_page()
    second.goto(LOCAL)
    status(second, n=1)
    check(
        second.locator("#plan-list .plan-label").all_text_contents() == ["海盐柔光"],
        "restore after browser storage loss",
    )
    create(page, "暖玉")
    status(page, n=2)
    create(second, "霜白")
    status(second, "error")
    check(
        "两个窗口" in second.locator("#sync-label").text_content()
        and "霜白" not in read("--local"),
        "stale revision does not overwrite",
    )
    second.click("#manage-plans")
    second.click("#sync-action")
    status(second, n=3)
    check(
        set(json.loads(read("--desktop"))) == {"暖玉", "霜白", "海盐柔光"},
        "keep both revisions",
    )
    fresh.close()
    page.reload()
    status(page, n=3)
    shot(page, "desktop")
    page.click("#manage-plans")
    page.set_viewport_size({"width": 390, "height": 824})
    shot(page, "mobile-sync")
    for w in [320, 360, 390, 768, 1280]:
        page.set_viewport_size({"width": w, "height": 720})
        check(
            page.evaluate("""()=>{const d=document.querySelector('#plan-dialog');
            return d.scrollWidth<=d.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth}"""),
            "dialog layout " + str(w),
        )
    page.click("#show-guide")
    check(
        "海盐" in page.locator("#voice-example").inner_text()
        or "暖玉" in page.locator("#voice-example").inner_text()
        or "霜白" in page.locator("#voice-example").inner_text(),
        "spoken prompt",
    )
    page.click("#guide-back")
    if os.environ.get("GLASS_LOCAL_ONLY"):
        ctx.close()
        check(not errors, errors[:2] or "clean browser console")
        return
    # Simulate a user who already has plans in the previous browser version.
    prior = ctx.new_page()
    attempts = []
    prior.on(
        "request",
        lambda r: attempts.append(r.method) if r.url.startswith(LOCAL) else None,
    )
    prior.goto(WEB + "?v=1.2.0")
    create(prior, "海风")
    check(not attempts and read("--web") == "[]", "no probe or sync by unpaired site")
    prior.close()
    with ctx.expect_page() as opened:
        page.click("#sync-action")
    online = opened.value
    online.wait_for_selector("#sync-action")
    check(
        online.evaluate(
            "() => location.origin+location.pathname==='https://ttflysky.github.io/liquid-glass/' && !location.hash && !window.opener"
        ),
        "one-time link removed, no opener",
    )
    check(read("--web") == "[]", "old plans stay private before consent")
    if browser.browser_type.name == "chromium":
        # Only the disposable test profile. Model both choices in the local-network prompt.
        client = ctx.new_cdp_session(online)
        context_id = client.send("Target.getTargetInfo")["targetInfo"][
            "browserContextId"
        ]

        def permission(setting):
            client.send(
                "Browser.setPermission",
                {
                    "browserContextId": context_id,
                    "origin": WEB,
                    "permission": {"name": "loopback-network"},
                    "setting": setting,
                },
            )

        permission("denied")
        online.click("#sync-action")
        status(online, "error")
        check(
            read("--web") == "[]"
            and "海风" in online.evaluate("localStorage.getItem('" + KEY + "')"),
            "denying loopback preserves browser plans and leaves skill unchanged",
        )
        errors[:] = [
            err
            for err in errors
            if "loopback" not in err and "net::ERR_FAILED" not in err
        ]
        permission("granted")
    window_mode = browser.browser_type.name == "webkit" or os.environ.get(
        "GLASS_TEST_WINDOW"
    )
    if window_mode:
        with ctx.expect_page() as receiver:
            online.click("#sync-window")
        desktop = receiver.value
        desktop.wait_for_load_state()
        check(
            desktop.evaluate("!window.opener && !location.hash"),
            "window handoff removes opener and nonce",
        )
    else:
        online.click("#sync-action")
    status(online, n=1)
    check(
        json.loads(read("--web")) == ["海风"],
        "pair and transfer previous browser library",
    )
    online.click("#close-plans")
    value(online, "cut", 8.4)
    create(online, "海盐柔光")
    status(online, n=2)
    check(
        not read("--local", "海盐柔光", fail=True)
        and "--lg-cut: 8.4" in read("--web", "海盐柔光"),
        "different same-name materials never silently shadow each other",
    )
    online.click("#manage-plans")
    online.click("#sync-pause")
    status(online, "off")
    online.click("#close-plans")
    create(online, "晚樱")
    check("晚樱" not in read("--web"), "pause stops new web writes")
    online.click("#manage-plans")
    online.click("#sync-action")
    status(online, n=3)
    check("晚樱" in read("--web"), "resume includes changes")
    online.reload()
    if window_mode:
        status(online, "error")
        online.click("#manage-plans")
        with ctx.expect_page() as reopened:
            online.click("#sync-action")
        reopened.value.wait_for_load_state()
        online.click("#close-plans")
    status(online, n=3)
    create(online, "青瓷")
    status(online, n=4)
    check("青瓷" in read("--local"), "reconnect after reload")
    page.reload()
    status(page, n=7)
    check(
        page.locator("#plan-list .from-web").count() == 4,
        "linked web plans visible on desktop",
    )
    page.get_by_role("button", name="预览网页方案「青瓷」").click()
    check(
        page.input_value("#cut") == "8.4" and "青瓷" not in read("--desktop"),
        "read-only preview across sources",
    )
    shot(page, "linked")
    value(page, "cut", 4.2)
    create(page, "青瓷桌面副本")
    status(page, n=8)
    check(
        "--lg-cut: 4.2" in read("--desktop", "青瓷桌面副本")
        and "--lg-cut: 8.4" in read("--web", "青瓷"),
        "local copy never edits web material",
    )
    ctx.close()
    check("青瓷" in read("--local"), "lookup after closing all tabs")
    check(not errors, errors[:3] or "clean browser console")


def main():
    engine = sys.argv[1] if len(sys.argv) > 1 else "chrome"
    with tempfile.TemporaryDirectory(prefix="glass-sync-") as folder:
        env = dict(os.environ, LIQUID_GLASS_HOME=folder)
        service = subprocess.Popen(
            ["node", CODE / "scripts/studio.cjs", "--no-open"],
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        try:
            assert LOCAL.encode() in service.stdout.readline(), (
                "Port in use. No requests made."
            )
            assert urlopen(LOCAL, timeout=3).status == 200
            with sync_playwright() as pw:
                browser = launch(pw, engine)
                try:
                    verify(browser, env)
                finally:
                    browser.close()
        finally:
            service.terminate()
            service.wait(timeout=10)
        css = subprocess.check_output(
            ["node", CODE / "scripts/read-plan.cjs", "--local", "暖玉"], env=env
        )
        check(b"--lg-cut" in css, "offline skill resolution after server shutdown")
        print(engine, checks, "OK")


if __name__ == "__main__":
    main()
