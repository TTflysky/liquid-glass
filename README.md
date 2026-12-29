<p align="center"><a href="assets/glass-1024.png"><img src="assets/glass-512.png" alt="Liquid Glass" width="86" height="86"></a></p>

<h1 align="center">Liquid Glass · 液态玻璃</h1>

<p align="center"><strong>拖动玻璃看光线变化，保存材质，下一次直接说方案名。</strong></p>

<p align="center">
  <a href="https://ttflysky.github.io/liquid-glass/"><strong>打开在线调试台</strong></a>　·　
  <a href="https://github.com/TTflysky/liquid-glass/releases/download/v1.2.0/liquid-glass-studio.zip">离线版</a>　·　
  <a href="https://github.com/TTflysky/liquid-glass/releases/download/v1.2.0/liquid-glass-skill.zip">下载 Skill</a>　·　
  <a href="https://gitee.com/tang-changxu/liquid-glass/releases">Gitee 发布页</a>　·　
  <a href="README.en.md">English</a>
</p>

![拖动计时面板穿过暖粉、青蓝和深紫区域，四角映色随位置改变](docs/media/drag.webp)

<p align="center">
  <a href="https://ttflysky.github.io/liquid-glass/media/demo.mp4">完整操作演示</a>　·　
  <a href="docs/media/spectrum.png">桌面操作台</a>　·　
  <a href="docs/media/mobile.png">手机布局</a>　·　
  <a href="HANDOFF.md">开发交接</a>
</p>

**Liquid Glass** 是一套可离线运行的 CSS 材质调试台和配套 Skill。把计时面板从粉色区域拖到蓝色边缘，观察左上和右下的光为什么不同。你可以单独调出弧面厚度、边缘色散与按压高光，再把同一套参数用到项目里。

## 按名称调用，保存一次就能用

> 用液态玻璃技能，把「海盐柔光」方案用到设置面板，保留按钮的点击行为。

**第一次安装**　下载 [Skill 压缩包](https://github.com/TTflysky/liquid-glass/releases/download/v1.2.0/liquid-glass-skill.zip)，解压到个人技能目录。确认 `~/.codex/skills/liquid-glass/SKILL.md` 存在，安装 Node.js 20 或更新版本。在技能目录中运行 `node scripts/studio.cjs`。Windows 也可双击 `scripts/start.cmd`。要创建带图标的桌面快捷方式，在该目录中用 PowerShell 运行 `.\scripts\shortcut.ps1`。

1. **调好并命名**　在桌面调试台选择材质，点「新建方案」，取个容易说的名字。已有方案要点「更新」确认保存。
2. **看一次状态**　点「管理」。绿色圆点旁显示「技能已同步」时，本机方案库已更新。改名和删除也会同步。现在可以关闭页面。
3. **在项目里说出名字**　告诉 Codex 方案名和目标控件。想明确指定技能时输入 `$liquid-glass`。如果有同名的不同效果，再说明来自桌面版还是网页版。

<p align="center"><img src="docs/media/sync.png" alt="桌面版方案管理窗口，显示本机技能同步状态和网页接入入口" width="448"></p>

### 把原来网页里保存的方案接过来

先在同一台电脑上打开桌面版，点「管理 → 接入网页版」。用**原来保存方案的浏览器和用户配置**打开新标签页。点「允许同步」，按浏览器提示允许本地网络访问。已存方案会一起同步，之后保存就能更新。桌面版也能预览带「网页」标记的材质。

- 也可选择「通过桌面窗口同步」，使用期间保持两个窗口打开。重新载入网页后点「连接窗口」。
- 若显示「待同步」，重新打开桌面快捷方式，在网页「管理」里点「重试」。在网页里可暂停同步。桌面版与网页版分别保存，预览网页方案后可以新建桌面副本。
- 普通网页访客无需连接。个人方案写入本机，图片内容不会写入方案库。连接只用于保存方案。技能按名读取时会把对应的材质参数交给当前项目使用。

## 只想试试材质或复制 CSS

1. **打开。** 直接用[在线调试台](https://ttflysky.github.io/liquid-glass/)，或解压 `liquid-glass-studio.zip`，双击 `liquid-glass.html`。已经下载源码的话，直接打开 [assets/demo.html](assets/demo.html)。不需要安装 Node、启动服务器或配置密钥。
2. **调材质。** 选「彩光」和「厚切水晶」，打开「色散」。拖动计时面板，观察参数区底部的四个取色块。把「分光距离」从 0 拉到 4 px，对比边缘。
3. **保存。** 在预览下方点 **「＋ 新建方案」**，输入名字，按回车或点「保存方案」。之后点名称就能切换。
4. **复制。** 点右上角 **「复制方案」**。一次复制得到[纯 CSS 方案](docs/example.css)，包含 36 项材质值、色调和当前取色快照。无需再复制 HTML、环境 JS 或配方。
5. **交给 Skill。** 在目标项目中写下需求，再粘贴刚复制的 CSS。例如

> $liquid-glass 把下面的方案用在设置面板和底部确认按钮上。保留原来的点击行为和布局，按钮保持胶囊形。

也可以在「管理 → 技能用法」中查看以当前方案名生成的口述示例。

## 保存多套效果，点一下切换

![真实调试台演示从新建、命名、切换到按名称调用的步骤](docs/media/plans.webp)

| 想做什么 | 在调试台里怎么操作 |
| --- | --- |
| 在几套材质之间来回对比 | 点背景下方的方案名。方案多时左右滑动，或点 [管理](docs/media/library.png) 查看完整列表。 |
| 微调后保留两个版本 | 调整后，名称旁会出现小圆点。点「新建方案」另存一份，或点「更新」并确认覆盖。 |
| 换设备、浏览器或离线文件 | 「管理 → 备份全部」，在另一边点「管理 → 导入」。同名同内容会跳过，同名不同内容自动编号。 |
| 找回上次使用的方案 | 在同一浏览器、同一站点重新打开。恢复的是上次选中的保存版本。临时改动请先保存。 |

每套方案含 36 个参数、材质预设、色调、背景类型、纯色值、平移和亮度。每个方案库最多 120 份。未连接技能时，数据保存在当前浏览器。清理站点数据、无痕窗口关闭、离线文件改路径时都可能丢失。跨设备或转到单文件离线版时，请先备份。**备份包含名称和参数，本地照片始终不写入备份。** 重新打开照片方案时请再选图片。

### 怎么叫出液态玻璃技能

可以直接口述 **“用液态玻璃技能，把设置面板做成有厚度的玻璃，保留现在的布局。”** 如果希望明确点名，输入 `$liquid-glass`。在 Codex CLI 或 IDE 扩展中也可以输入 `/skills` 查看技能列表。[OpenAI 技能调用说明](https://learn.chatgpt.com/docs/build-skills)

- **偶尔使用**　点方案名 → 「复制方案」 → 粘贴 CSS 并说要改哪个控件。剪贴板只放这一份材质，不放整个方案库。
- **指定一份备份**　把「备份全部」生成的 <code>liquid-glass-plans.json</code> 放到目标项目或随对话提供，明确说「用这份备份里的琉璃彩光」。个人备份请留在本机，避免提交到公开仓库。

## 操作台

![彩光场景与厚切水晶预设，右侧展示色散、分光距离、折射和四角取色，右上角为复制方案](docs/media/spectrum.png)

[查看暖肤色操作台原图](docs/media/studio.png)　·　[查看 390 px 窄屏原图](docs/media/mobile.png)

| 要调的效果 | 先动哪个参数 | 观察哪里 |
| --- | --- | --- |
| 内弧 · 6 项 | 退距、羽化、光带宽度 | 在浅色底放大左上角，高光应向内逐渐消失 |
| 色散 · 7 项 | 强度、分光距离、环境映色 | 拖过明暗交界，看边缘分色和四角取色 |
| 表面 · 8 项 | 圆角、染色、模糊、文字衬底 | 检查亮底与暗底上的文字 |
| 光照 · 7 项 | 方向、外缘、回光 | 看高光和背光面是否对应 |
| 阴影 · 5 项 | 离地距离、柔度、接触阴影 | 看面板是否贴地或悬浮 |
| 按压 · 3 项 | 缩小比例、亮度、光斑半径 | 按住按钮再轻移，观察光斑与松手状态 |

## 材质快照

每张图都截自同一个计时器。换背景和预设，比较面板中部的透色与圆角侧壁的差别。

| 暖肤色 · 柔光玻璃 | 浅色 · 轻薄清透 |
| :---: | :---: |
| ![暖肤色上的柔光玻璃](docs/media/skin.png) | ![浅蓝底上的轻薄清透](docs/media/light.png) |
| **深色 · 柔雾磨砂** | **彩光 · 厚切水晶** |
| ![深蓝背景上的柔雾磨砂](docs/media/dark.png) | ![跨越彩光边界的厚切水晶](docs/media/prism.png) |

### 内弧退距拉大后，白线去哪了？

同一暖肤色背景，退距均为 **7 px**，左上角放大 **2×**。新版将外缘和内弧分开，让内侧的亮面与暗面分别渐隐。外侧轮廓依然清晰，里面的白线化成了过渡。

| 原版 | 新版 |
| :---: | :---: |
| ![原版左上角的白色硬线](docs/media/arc-legacy.png) | ![新版左上角的柔化亮面与暗部](docs/media/arc-glass.png) |

## 复制之后

- **交给 Skill** 时只贴一段 CSS。Skill 负责加载基础材质、把参数限定到目标控件、补齐光学层，并按项目条件接入取色和高光。
- **手工集成** 时打开「高级导出」。基础样式与 CSS 参数放在同一目录，按需取 HTML 和环境 JS 示例。完整结构见 [接入与调参指南](references/material-and-checks.md)。
- **下次接着调** 时在「高级导出 → 配方」下载或导入 JSON。配方保存材质值，不保存图片、计时和面板位置。
- **复制受限** 时调试台会自动选中方案。按 `Ctrl+C`、`⌘C` 或长按复制即可。

纯 CSS 可以保留导出那一刻的环境色。实时映色需要目标项目提供可读取的底图并接入 [environment-light.js](assets/environment-light.js)。它只采样指定的底图，无法读取其他窗口。调试台在本地处理图片，复制方案不含图片、文件名或路径。

<details>
<summary><strong>键盘操作与常见问题</strong></summary>

- 焦点放到计时面板后，方向键移动，`Shift` 加大步长，`Home` 或双击回到中央。放大时按 `Esc` 返回。
- 双击参数名恢复单项，数值框可直接输入。`Ctrl+Z` 撤销，`Ctrl+Shift+Z` 重做。
- 想看清分光时，先试高对比背景。纯色区域的通道内容相似，色散更含蓄。
- 手机打开本地 HTML 只有文本时，请先完整解压，再用支持 JavaScript 的浏览器打开。移动端快照来自模拟视口。

</details>

## 维护与许可

[交接文档](HANDOFF.md) · [调参手册](references/material-and-checks.md) · [更新记录](CHANGELOG.md) · [GitHub](https://github.com/TTflysky/liquid-glass) · [Gitee](https://gitee.com/tang-changxu/liquid-glass)

欢迎提交 Issue 和 PR。请附浏览器、视口宽度、复现步骤和可公开的对照图。个人可在本地学习和实验，**商用须事先取得作者书面授权**。完整条款见 [LICENSE](LICENSE)。

© 2026 TTflysky / tang-changxu
