<p align="center"><a href="assets/glass-1024.png"><img src="assets/glass-512.png" alt="Liquid Glass" width="86" height="86"></a></p>

<h1 align="center">Liquid Glass</h1>

<p align="center"><strong>Tune the rim, save your material and reuse it by name.</strong></p>

<p align="center">
  <a href="https://ttflysky.github.io/liquid-glass/"><strong>Launch studio</strong></a> ·
  <a href="https://github.com/TTflysky/liquid-glass/releases/download/v1.2.0/liquid-glass-studio.zip">Offline studio</a> ·
  <a href="https://github.com/TTflysky/liquid-glass/releases/download/v1.2.0/liquid-glass-skill.zip">Codex skill</a> ·
  <a href="https://gitee.com/tang-changxu/liquid-glass/releases">Gitee releases</a> ·
  <a href="README.md">中文</a>
</p>

![The panel picks up warm and cool hues as it moves over the background.](docs/media/drag.webp)

A small CSS material studio with 36 parameters, four presets and a companion skill. The studio runs offline in a browser. The controls are in Chinese. This guide includes the labels you will see.

[Full walkthrough](https://ttflysky.github.io/liquid-glass/media/demo.mp4) · [Desktop screenshot](docs/media/studio.png) · [Mobile layout](docs/media/mobile.png) · [Maintainer handoff in Chinese](HANDOFF.md)

## Save once and ask for the material by name

> $liquid-glass Apply the “Sea Mist” plan to the settings panel and preserve the button behavior.

1. Extract the [skill ZIP](https://github.com/TTflysky/liquid-glass/releases/download/v1.2.0/liquid-glass-skill.zip) so that `~/.codex/skills/liquid-glass/SKILL.md` exists. For local sync, install Node.js 20+ and run `node scripts/studio.cjs` from that folder. On Windows, double-click `scripts/start.cmd` or run `.\scripts\shortcut.ps1` in PowerShell to create a desktop shortcut.
2. In the desktop studio choose **新建方案** (new plan) or **更新** (update). Open **管理** (manage). When it shows **技能已同步**, the plan is available by name even with the studio closed. Renaming and deletion also sync.
3. To connect previous plans, choose **管理 → 接入网页版** in the desktop studio. In the original browser profile choose **允许同步** and approve the browser’s local network prompt. For a window-only session, choose **通过桌面窗口同步** and keep both windows open. Reconnect after reloading. If sync is pending, open the desktop shortcut and choose **重试** in the web studio.

<p align="center"><img src="docs/media/sync.png" width="448" alt="Desktop library showing successful local skill sync"></p>

The public site only connects after you opt in. The local studio can preview a linked web plan and save a separate copy. If two sources have different materials with the same name, tell the skill which source to use. The selected design values are available to your project. Private libraries and background photos stay out of the published packages.

## Try the studio or copy a CSS plan

1. [Open the studio](https://ttflysky.github.io/liquid-glass/) or unzip `liquid-glass-studio.zip` and open `liquid-glass.html`. From a clone, open `assets/demo.html`. No build step or API key is required.
2. Choose **彩光** (spectrum), **厚切水晶** (thick crystal) and **色散** (dispersion). Drag the timer over the blue ribbon. Four swatches below the sliders follow its corners.
3. Vary **分光距离** (channel separation) between 0 and 4 px. Compare the rim with the text, which stays sharp.
4. Click **新建方案** (new plan), give your settings a name and press Enter. Click a name to switch.
5. Click **复制方案** (copy plan). Paste the [resulting CSS](docs/example.css) into your project conversation with a short instruction.

> $liquid-glass Apply the following material to the settings panel and confirm button. Keep the layout, button shape and click handlers intact.

The skill supplies the base stylesheet, optical layers and optional runtime hooks. The CSS plan carries the 36 settings and a color snapshot. Images, paths, scripts and JSON stay out of the clipboard.

## Keep a material library

![Save a named material, switch between looks and open a spoken example](docs/media/plans.webp)

The strip under the preview holds your saved plans. Scroll it horizontally or open [管理 (manage)](docs/media/library.png). A dot marks unsaved edits. Choose **更新** to replace the selected plan after confirmation, or **新建方案** to keep both. Reloading restores the last selected saved version. Save edits before closing.

- Each plan stores all 36 material values, preset, tone, background mode, solid color, brightness and offset. Pick local photos again after a reload. No images, file names or paths enter the backup.
- Each library stores up to 120 plans. Unpaired web plans stay in this browser profile. Clearing site data, closing a private window or moving a local HTML file can lose access. For a different device or an offline copy, use **管理 → 备份全部** (back up all), then **管理 → 导入** (import). Duplicate entries are skipped. Conflicting names get a numeric suffix.
- Ask for “the liquid glass skill” or type `$liquid-glass`. In the Codex CLI and IDE extension, `/skills` also opens the skill list. [OpenAI invocation guide](https://learn.chatgpt.com/docs/build-skills)
- For a one-off request, paste the copied CSS. To use a specific backup, provide <code>liquid-glass-plans.json</code> and name the plan inside it. Keep personal backups out of public commits.

## Studio

![The studio shows the timer, the copy button and seven optical controls.](docs/media/spectrum.png)

| Warm tones · soft glass | Light · clear |
| :---: | :---: |
| ![Soft glass over peach](docs/media/skin.png) | ![Clear glass over pale blue](docs/media/light.png) |
| **Dark · frosted** | **Spectrum · crystal** |
| ![Frosted panel](docs/media/dark.png) | ![Crystal panel](docs/media/prism.png) |

### Inspect the inner rim

Both crops use the same warm background, a 7 px inset and 2× magnification. The new version feathers opposite light and shadow lobes independently.

| Original | Feathered |
| :---: | :---: |
| ![Hard inner contour](docs/media/arc-legacy.png) | ![Feathered inner contour](docs/media/arc-glass.png) |

### Integrate by hand

**高级导出** opens the advanced export panel. Save the CSS and [base stylesheet](assets/liquid-glass.css) in the same folder. The panel also offers markup, an environment example and a JSON recipe for later editing.

- Leave the supplied CSS values in place for static corner colors. The RGB split is confined to the rim.
- For live colors, give [environment-light.js](assets/environment-light.js) a same-origin or CORS-enabled background image. Call `update()` after moving the component and `destroy()` when unmounting it. The sampler only reads the specified background.
- [press-light.js](assets/press-light.js) adds pointer lighting. Keep its cleanup function. Avoid duplicating existing press handlers.
- Arrow keys move the focused panel. Hold Shift for longer steps. Home centers it. Escape exits magnification.

See [the integration reference](references/material-and-checks.md) for the variable map and [HANDOFF.md](HANDOFF.md) for repeatable checks and release commands.

## License

Personal, non-commercial study and local experimentation are permitted. Issues and contribution PRs are welcome. **Commercial use requires prior written permission.** See [LICENSE](LICENSE) for the terms and redistribution limits.

© 2026 TTflysky / tang-changxu
