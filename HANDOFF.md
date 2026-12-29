# Liquid Glass 开发交接

本文对应 `v1.1.0`。面向下一位修改材质、调试台或打包流程的维护者。想直接使用的读者请先看 [README](README.md)。

## 先确认入口

| 目的 | 入口 | 维护约定 |
| --- | --- | --- |
| 调试材质 | [assets/demo.html](assets/demo.html) | 浏览器直接打开。这里和相邻的 CSS、JS 是源文件 |
| 离线版与站点 | [docs/index.html](docs/index.html) | 从源文件内嵌生成。改源文件后用 `python tools/build.py --site` 刷新 |
| 接入已有项目 | [SKILL.md](SKILL.md) · [变量表](references/material-and-checks.md) | 识别用户粘贴的 CSS 方案，补齐基础材质、局部选择器和可选脚本 |
| 维护文档与媒体 | [中文](README.md) · [English](README.en.md) · [媒体](docs/media) | 可见标签、截图、操作顺序与当前版本保持一致 |
| 发布 | [构建工具](tools/build.py) · [更新记录](CHANGELOG.md) | 分支为 `main`，两站使用同一提交与同一带版本号的标签 |

GitHub 仓库为 [TTflysky/liquid-glass](https://github.com/TTflysky/liquid-glass)，Gitee 仓库为 [tang-changxu/liquid-glass](https://gitee.com/tang-changxu/liquid-glass)。[在线调试台](https://ttflysky.github.io/liquid-glass/) 由 GitHub Pages 从 `main` 的 `/docs` 发布，入口文件为 `docs/index.html`。Gitee 的 Raw HTML 可能被拦截，分享时使用在线入口或发行版 ZIP。项目包含独立的网页组件和 Skill。运行时不需要账号、数据库、应用后端或第三方 CDN。

## 用户最常走的路径

1. 在「彩光 → 厚切水晶 → 色散」中拖动计时面板，观察四角取样。调整「分光距离」「环境映色」和圆角。
2. 点击「新建方案」，命名并保存。点名称恢复材质与背景，调参只改变工作区。点「更新」后确认才替换原版。点「管理」可重命名、删除、合并备份或查看「技能用法」。
3. 点击右上角 **复制方案**。剪贴板只接收一段 CSS。查看[实际输出样例](docs/example.css)。
4. 用户把 CSS 和目标控件名称交给 `$liquid-glass`。允许只提供 CSS。保持交互语义、可读性和原组件尺寸。
5. 需要手动组装组件、单独下载脚本或还原调参状态时才进入「高级导出」。遇到浏览器拒绝剪贴板写入，先降级到选区复制，仍失败则自动展开并选中 CSS。检查提示和焦点，不能把失败报成成功。

### 三种数据格式

- **方案 CSS v1** 以 `$liquid-glass | v1` 注释标记，包含色调、起始预设、36 项生效值，以及可用的映色和文字衬底快照。`.my-glass` 是待替换的局部选择器。预设名仅说明起点，自定义值优先。`--lg-radius` 只作用于面板，按钮保留胶囊轮廓。禁止在一键方案中拼接用户图片、文件名、路径、脚本、远程请求、整页布局或 JSON。
- **配方 JSON v2** 由 `version`、`tone`、`material`、`values` 组成。导入时校验版本、枚举、范围、步长、颜色和大小。它保存可重新调节的参数，不还原照片、背景平移、亮度、面板位置、计时和撤销历史。三个格式的版本独立于发行版本。
- **方案库 JSON v1** 格式名为 `liquid-glass-plans`。每条记录包含 `name`、`recipe`（v2）和 `scene`。场景只允许 `bg`、`plain`、`brightness` 与 `drift`。校验整份后合并，最多 120 份，每个名字最多 28 个 UTF-16 码元，文件不超过 1 MB。等名等值跳过，异值自动编号。内存中的选中状态、内部 ID、Blob URL 和用户图片不进入备份。
- 若增加或改名参数，同时检查默认 CSS 变量、`spec`、预设、单位转换、导入校验、旧配方迁移、复制示例、README 数量和测试断言。未知 CSS 仅作为文本数据处理。

### 方案库、技能与本地数据

- 浏览器只写入 `localStorage` 的 `liquid-glass.plans.v1`，包括 `version`、`active` 与 `plans`。从本站切换到离线 HTML、移动或重命名 HTML、切换浏览器前，先备份。已选方案会在重开时恢复，临时更改和撤销记录仅在当前页有效。
- 切换会按保存时生效的 36 项值重建覆盖项。按计划保留计时和拖动位置。图片方案沿用当前页已选的照片，重开后先用对应色调预览并提示再选图。出现存储禁用或原记录损坏时，界面告知仅本页可用，不自动覆盖原记录。
- 其他标签页改动触发 `storage` 同步列表，不切换当前预览。确认修改前再检查列表与原方案引用。没有跨浏览器云同步或数据库事务。个人备份不要加入公共仓库。
- 用户可以直接说「用液态玻璃技能」。要精确按名字使用，请用户把备份放到项目或随请求提供。Skill 在本机用 Node.js 执行 `node scripts/read-plan.cjs "liquid-glass-plans.json" "琉璃彩光"`。省略第二个参数会列出名称。脚本从白名单字段生成纯 CSS，不执行输入内容，不读取浏览器配置。按名字取出时没有当前背景快照，使用目标页面的底图重新映色。普通「复制方案」仍可直接粘贴，不需要 Node.js。

## 文件与运行时

| 文件 | 职责与回归风险 |
| --- | --- |
| [liquid-glass.css](assets/liquid-glass.css) | `data-lg` 宿主及光学层。外缘只在圆角边界裁切。内弧独立羽化，避免遮罩把模糊截成实线。注意高对比和降低透明度时的可读性 |
| [recipe.js](assets/recipe.js) | `spec` 声明六组字段。调试台与按名读取脚本共用 `checkRecipe()` 和 `cssLines()`，保持范围、单位和精度一致 |
| [plans.js](assets/plans.js) | 方案条、原生对话框、本地持久化与备份导入。方案名称一律使用 `textContent` |
| [read-plan.cjs](scripts/read-plan.cjs) | Skill 的可选本地读取工具。缺名、重名、参数不合法时退出并输出错误 |
| [demo.js](assets/demo.js) | `values()` 合并预设和自定义值。`paint()` 写 CSS 变量，`updateEnv()` 采样，`cssSnippet()` 分开生成精简方案和手动接入版本 |
| [demo.css](assets/demo.css) | 工具栏、场景和侧栏的布局。调整按钮后检查 320、390、420、768 px 以及放大字体，避免标题换行或横向滚动 |
| [environment-light.js](assets/environment-light.js) | 只读取指定图像，采样网格最长边 752 px。每个控件独立取四角颜色，RGB 通道位移限制在边带。静态取色和动态采样可独立使用 |
| [press-light.js](assets/press-light.js) | 按压高光跟随指针，处理滑出、取消和失焦。注册后保留返回的解绑函数，不延迟原点击逻辑 |
| [agents/openai.yaml](agents/openai.yaml) | Skill 显示名、简介与默认提示。Skill 包只收录构建脚本白名单里的 13 个文件 |

### 常见排查点

- **内弧像白线。** 选暖肤色，把退距设到 7 px，用 2× 比较原版和新版。检查内弧的 `mask-clip`、负扩散、羽化与外缘半径。不要用整圈实色边框补亮。
- **拖动时颜色不变。** 先核对目标底图能否读取，再查映色强度与控件边界。只贴 CSS 得到的是静态取色。组件移动后调用 `env.update()`，卸载时 `env.destroy()`。纯色底上的通道可能接近重合。
- **高光重叠或按钮不响应。** 检查是否重复绑定，保持光学层 `pointer-events:none`，只让业务组件处理点击。优先用原有控件结构。
- **掉帧。** 先检查重复读写布局和嵌套背景滤镜。必要时用 `{lens:false}` 保留局部映色并关闭三个通道的采样层。不要在每次拖动时重建整张底图。
- **复制方案缺少映色。** 预览背景解码期间，复制会等待本轮取色。等待中再次切换会取消旧请求。测试按预览的 `aria-busy` 和实际镜面状态同步，避免依赖固定延时。
- **页面看起来还是旧版。** 先核对打开的是源文件还是生成单页，再运行 `--check`，最后刷新浏览器。单页内容跟随打包时间。

## 复验

运行调试台无需安装依赖。方案库测试和 Skill 按名称读取备份会调用 Node.js，建议使用 18 或更新版本。构建只使用 Python 标准库。以下命令从仓库根目录执行。建议 Python 3.10 以上，浏览器自动化使用隔离的虚拟环境。

```sh
python tools/build.py --check
python -m pip install -r tools/requirements.txt
python -m playwright install chromium firefox webkit
python tools/check.py chromium
python tools/check.py firefox
python tools/check.py webkit
python tools/check_plans.py chromium
python tools/check_plans.py firefox
python tools/check_plans.py webkit
```

机器上已有 Chrome 或 Edge 时可分别执行 `python tools/check.py chrome`、`python tools/check.py edge`。测试会使用独立浏览器上下文，剪贴板测试使用内存接收器，结果写入 `build/tests/`。建议逐个运行，等上一轮退出后再切换浏览器。

在 Windows 上用 Chrome、Edge、Firefox 与 Playwright WebKit 分别运行两组测试。基础回归有 58 项，方案库有 68 项，包含模拟 HTTPS、跨标签、导入合并、损坏存储、照片隐私、键盘焦点和按名读取。重点包括分光归零、取色移动、36 项 CSS 一致性、复制失败回退、粘贴到独立组件、JSON 往返、键盘和窄屏。窄屏为模拟视口，WebKit 结果不能替代 iOS 真机。未对所有设备的帧率、照片对比度和系统剪贴板权限作保证。

### 更新媒体

安装 Chrome、Playwright 和支持 `libwebp_anim`、`libx264` 的 FFmpeg 后执行 `python tools/record.py`。该命令重新录制当前调试台，覆盖 `docs/media/` 中的同名成品和 `docs/example.css`。原始帧保存在已忽略的 `build/recording/`。录像用测试剪贴板承接按钮输出，并从真实操作结果生成 CSS 样例。只用内置场景，避免录入用户相册和桌面。

核对暖肤色、浅色、深色、彩光四张材质快照、两张内弧对照、桌面与手机操作台。确认拖动动画首尾回到中央、方案动画展示新建与切换、管理截图包含技能用法、完整录像末尾出现「已复制」。修改页面但不修改媒体时也要确认没有过期的按钮文案。

## 发布清单

1. 更新版本说明与两份 README 中的下载链接，审阅 [LICENSE](LICENSE)。公开项目保留著作权，允许个人学习和贡献，商用需另行书面授权。不要提交任何本地密钥、个人配置、测试缓存或原始帧。
2. 执行 `python tools/build.py --site --check`。在 `build/release/` 取得单文件 HTML、离线调试台 ZIP、Skill ZIP 和 `SHA256SUMS.txt`。生成的 `docs/index.html` 与 HTML 附件应逐字节一致。检查 ZIP 无额外目录嵌套，断网打开网页并下载三个基础资源。
3. 执行回归和 `git diff --check`，审阅待提交文件名、媒体、公开链接和署名。确认两个远端未分叉。远端别名可能与本地环境不同，先运行 `git remote -v`。
4. 获得本次发布授权后，把同一提交推到两站的 `main`。发布新的注释标签与两个 Release，使用同一份构建附件和校验文件。避免移动已经发布的标签、覆盖他人的修改或强制推送。
5. 用 `git ls-remote` 比较两站分支与剥离后的标签提交，分别核对匿名可见性、首页动图、下载文件 SHA-256 及在线调试台。审核中的站点单列状态，提交成功不能代替公开验收。
6. 如需修复，先在分支复现并加回归，发布补丁版本。恢复旧版时基于旧标签重新构建或回退问题提交，保留历史。
