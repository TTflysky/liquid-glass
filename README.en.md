<h1 align="center">Liquid Glass</h1>

<p align="center"><strong>Drag across a color boundary. Tune the rim. Copy a single CSS plan.</strong></p>

<p align="center">
  <a href="https://ttflysky.github.io/liquid-glass/"><strong>Launch studio</strong></a> ·
  <a href="https://github.com/TTflysky/liquid-glass/releases/download/v1.0.0/liquid-glass-studio.zip">Offline studio</a> ·
  <a href="https://github.com/TTflysky/liquid-glass/releases/download/v1.0.0/liquid-glass-skill.zip">Codex skill</a> ·
  <a href="https://gitee.com/tang-changxu/liquid-glass/releases">Gitee releases</a> ·
  <a href="README.md">中文</a>
</p>

![The panel picks up warm and cool hues as it moves over the background.](docs/media/drag.webp)

A small CSS material studio with 36 parameters, four presets and a companion skill. The studio runs offline in a browser. The controls are in Chinese. This guide includes the labels you will see.

[18-second walkthrough](https://ttflysky.github.io/liquid-glass/media/demo.mp4) · [Desktop screenshot](docs/media/studio.png) · [Mobile layout](docs/media/mobile.png) · [Maintainer handoff in Chinese](HANDOFF.md)

## Try it

1. [Open the studio](https://ttflysky.github.io/liquid-glass/) or unzip `liquid-glass-studio.zip` and open `liquid-glass.html`. From a clone, open `assets/demo.html`. No build step or API key is required.
2. Choose **彩光** (spectrum), **厚切水晶** (thick crystal) and **色散** (dispersion). Drag the timer over the blue ribbon. Four swatches below the sliders follow its corners.
3. Vary **分光距离** (channel separation) between 0 and 4 px. Compare the rim with the text, which stays sharp.
4. Click **复制方案** (copy plan). Paste the [resulting CSS](docs/example.css) into your project conversation with a short instruction.

> $liquid-glass Apply the following material to the settings panel and confirm button. Keep the layout, button shape and click handlers intact.

Install the companion skill by extracting `liquid-glass-skill.zip` into your personal skills directory. Check that `~/.codex/skills/liquid-glass/SKILL.md` exists. Start a new session to use `$liquid-glass`. The skill supplies the base stylesheet, optical layers and optional runtime hooks. The CSS plan carries the 36 settings and a color snapshot. Images, paths, scripts and JSON stay out of the clipboard.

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
