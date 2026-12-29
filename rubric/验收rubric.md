# 验收 rubric · 星澜智造园区物流配送 SVG 拓扑地图可视化

> 对应 ClawHunt 任务 #11855（[客户代发] B1 Visual Coding SVG 与动画 · 地图可视化 · 中等 · #02844）。
> 唯一真值：`SPEC.md`（冻结契约 v1.0）、`inputs/站点路线.json`、`inputs/素材说明.md`、`reference/README.md`。本文件只把上述契约转成可判定判据，不新增、不修改任何规格。
> 复核基线目录：本仓库根目录（下文所有相对路径均以仓库根为基准）。

## 0. 判定规则与复核方法约定

- **二元判定**：每条判据只有「是 / 否」两种结果；必须给出可量化阈值或可观察事实，禁止「美观、合理、大致、尽量」等主观措辞。
- **通过条件**：41 条判据全部为「是」才判通过；其中 38 条列为 **Blocking Criteria**，任一为「否」立即判不通过，不得以其他项加分抵消。
- **三处一致**中的「三处」固定指：`inputs/路网.svg`、`inputs/站点路线.json`、`reference/index.html`（页面内嵌 `<script id="map-data" type="application/json">` 与渲染 DOM）；站点/线路的规格表真值另以 `SPEC.md` 第 2 节为准。
- **复核手段优先级**：静态解析（Python 标准库 / 正则）→ 无头浏览器实测（`evidence/browser_check.mjs`，配合 Playwright 或等价 Chromium/CDP 驱动）→ 截图人工核对（`evidence/screenshots/`）。所有命令须在干净环境（无构建、无网络、无缓存）从仓库根运行。
- **测量口径**：`opacity` / `stroke-width` / `pointer-events` 一律取浏览器 `getComputedStyle()` 的计算值，不取源码字符串；`scrollWidth` 取 `document.documentElement.scrollWidth`；动效周期取 `<animateMotion dur>` 与运行态 `getSimpleDuration()` 双重核对。

## 1. 视觉与几何数据契约（对应 SPEC §2、§3）— V01–V12

| 编号 | 判据（是/否） | 阈值与判定条件 | 复核方法 |
|---|---|---|---|
| V01 | 画布 viewBox 精确一致 | `inputs/路网.svg` 与 `reference/index.html` 的根 `<svg>` 均为 `viewBox="0 0 960 600"`，逐字符相等，坐标单位 px、左上角为原点 | 正则提取两处 `viewBox` 值并比较是否等于 `0 0 960 600` |
| V02 | 站点数量与 ID 集合冻结 | 恰为 12 个站点，ID 集合精确为 `S01`–`S12`，无重复、无缺失、无多余 | 解析 `inputs/站点路线.json` 的 `stations`、SVG 中 `circle[id^="S"]`、HTML 中 `circle[id^="S"]`，三处集合均等于 `{S01..S12}` 且长度 12 |
| V03 | 站点数值与三处一致 | 12 个站点的 `id`/`name`/`category`/`x`/`y` 在 `SPEC.md` 第 2 节表、`inputs/站点路线.json`、`reference/index.html` 内嵌 `map-data` 中逐字段相等；`inputs/路网.svg` 中对应 `circle` 的 `cx`/`cy` 等于 `x`/`y`、`fill` 等于该分类 token、相邻 `<text>` 等于 `name`；`throughput`（0–100）在 SPEC/JSON/HTML `map-data` 三处逐字段相等 | `python3 evidence/verify.py` 的 SPEC→JSON→HTML 字段断言 + SVG `circle` 坐标/填充色/文字比对；12/12 全中才算「是」 |
| V04 | 线路数量与 ID 集合冻结 | 恰为 14 条线路，ID 集合精确为 `R01`–`R14`，无重复、无缺失、无多余 | 解析 `stations` 之外的 `routes`、SVG 中 `path[id^="R"]`、HTML 中 `path[id^="R"]`，三处集合均等于 `{R01..R14}` 且长度 14 |
| V05 | 线路 `d` 字符串三处逐字符一致 | 14 条线路的 `d` 属性在 `inputs/路网.svg`、`inputs/站点路线.json`、`reference/index.html` 渲染 `<path id="Rxx" d="...">` 三处逐字符完全相等（含空格与大小写），与 `SPEC.md` 第 2 节反引号内字符串一致 | `python3 evidence/verify.py` 对 14 个 ID 逐一做精确字符串 `==` 比较，差异数必须为 0 |
| V06 | 线路其余字段一致 | `name`/`category`/`from`/`to` 在 `SPEC.md`、`inputs/站点路线.json`、`reference/index.html` 内嵌 `map-data` 三处逐字段相等；`from`/`to` 必须指向已存在的站点 ID | 与 V03 同源断言；14/14 全中且 28 个起讫引用均命中 `S01`–`S12` |
| V07 | 站点分类与配色 token | 站点分类集合恰为 `hub`/`warehouse`/`dock`，计数依次为 2/5/5；颜色严格为 `hub #F59E0B`、`warehouse #38BDF8`、`dock #34D399`（大小写不敏感） | 统计 JSON 分类计数；在 SVG 与 HTML 中核对每站渲染色或分类色映射 |
| V08 | 线路分类与配色 token | 线路分类集合恰为 `trunk`/`feeder`/`express`，计数依次为 4/7/3（`trunk` = R01/R02/R03/R08，`express` = R10/R11/R14）；颜色严格为 `trunk #38BDF8`、`feeder #64748B`、`express #F59E0B` | 统计 JSON 分类计数与 ID 列表；核对 SVG 与 HTML 中每条线路的分类色 |
| V09 | 全局深色夜景配色 token | 背景 `#0B1220`、底图区块 `#17243A`、网格线 `#1E2F49`、文字主色 `#E2E8F0`、文字次色 `#94A3B8` 均出现在 `reference/index.html` 且实际用于对应元素 | 静态检索 5 个 hex，并核对 `getComputedStyle(document.body).backgroundColor` 为 `rgb(11, 18, 32)` |
| V10 | 抽象底图元素齐全且无真实地理信息 | SVG/HTML 底图含抽象园区轮廓、4 个功能区块（生产区/仓储区/研发区/发运区）、网格线、绿地与水景装饰；不含真实地图瓦片、真实地名、真实经纬度或 `<image href="...">` 外部位图 | 文本检索 4 个区块名与 `grid`/绿地/水景元素；确认无 `<image>` 外链、无瓦片 URL、无真实坐标 |
| V11 | 线路端点与站点坐标闭合 | 14 条 `d` 字符串的首个坐标 `M x y` 等于 `from` 站 `(x,y)`，末尾坐标等于 `to` 站 `(x,y)`，误差 0 px | 解析每条 `d` 的起始 `M` 与末尾 `<Q cx cy x y>` 的终点，按 JSON 的 `from`/`to` 逐条比对 |
| V12 | 场景与题型定位、不重复 | `SPEC.md` 与 `brief/原始需求.md` 均明确「地图可视化（Visual Coding SVG 与动画）·中等」，题材为虚构「星澜智造园区」物流配送拓扑；不含真实地理测绘，与 #05353 动效复刻不重复 | 检索两份文档的场景/难度/题材字段；核对成品为纯 SVG 拓扑网而非第三方动效复刻 |

## 2. 功能交互（对应 SPEC §3）— F01–F09

| 编号 | 判据（是/否） | 阈值与判定条件 | 复核方法 |
|---|---|---|---|
| F01 | 3+3 分类筛选控件 | 站点分类 `hub`/`warehouse`/`dock` 与线路分类 `trunk`/`feeder`/`express` 各有一组独立多选复选控件（共 6 个可勾选复选框），两组互不影响 | 无头浏览器核对 6 个 `input[type=checkbox]` 存在且可独立切换；逐组切换后检查对应类目元素状态 |
| F02 | 未选中分类隐藏与不可交互 | 任一分类被取消勾选后，该分类全部元素的计算值 `opacity <= 0.15` **且** `pointer-events == none`；两条件须同时满足 | 取消勾选某类后，对该类全部站点与线路取 `getComputedStyle(el).opacity` 与 `.pointerEvents` 断言；对全部 6 个分类逐一执行 |
| F03 | 筛选与高亮叠加 | 同时存在高亮与筛选时，被筛掉的元素保持 `opacity <= 0.15` + `pointer-events: none` 且不得被高亮恢复；高亮且属于选中分类的元素保持 `stroke-width >= 5` 与 `opacity > 0.15` | 先点选 S01 形成高亮，再取消 `dock` 分类，实测被筛掉 dock 节点与高亮节点的计算样式 |
| F04 | 点击路径高亮 | 点击任一站点或线路后，其相邻线路与相邻站点高亮：高亮线路计算 `stroke-width >= 5`，其余线路/站点计算 `opacity <= 0.15`；相邻关系由 `routes[].from/to` 邻接表判定 | 无头浏览器逐一点击 S01–S12 与 R01–R14，核对高亮 ID 集合等于邻接表预期，并断言高亮线宽与非高亮 opacity |
| F05 | 取消高亮 | 再次点击同一元素或点击画布空白区域后，高亮清除：`is-highlight` 类为 0，全部非筛选元素 `opacity > 0.15`，线路恢复基础线宽 | 对至少 1 个站点、1 条线路执行「点击→再点同一元素」与「点击→点空白」，检查高亮集合为空 |
| F06 | 沿路径货运光点动效 | 使用 `<animateMotion>` + `<mpath>` 沿路径移动货运光点，周期精确 `3.0s`（`dur="3s"`）；默认态 4 条 trunk（R01/R02/R03/R08）上光点活动，高亮态高亮线路上光点活动 | 静态断言 `<animateMotion` 与 `<mpath>` 成对存在且 `dur="3s"`；浏览器实测默认 `.cargo-dot.is-active` 数为 4，点击线路后活动光点切换至该线路，运动坐标在 1 秒内发生位移 |
| F07 | 流动虚线动效 | 存在作用于 `stroke-dashoffset` 的 CSS/SVG 动画（如 `@keyframes` 中 `stroke-dashoffset` 变化），且动画在默认态处于运行态 | 检索 `stroke-dashoffset` 关键帧；浏览器读取 `getComputedStyle(flowEl).animationName != "none"` 并在间隔采样 `stroke-dashoffset` 值有变化 |
| F08 | 站点 tooltip | 悬停或键盘聚焦站点时显示浮层，**至少含 4 项**：名称、分类、吞吐权重、连接线路数；浮层随指针/焦点定位，其矩形与站点本体不重叠，且不超出视口 | 对 12 个站点逐一 `hover` 与 `focus`，断言浮层可见、文本含上述 4 项且数值与 JSON 匹配；比较 `tooltip.getBoundingClientRect()` 与站点本体矩形无交集、与视口边界无溢出 |
| F09 | 重置视图 | 点击「重置视图」后 6 个分类复选框全部勾选且高亮清除，与初始默认态一致 | 先改筛选并高亮，再点重置，断言 6 个 checkbox `checked == true`、高亮元素数 0 |

## 3. 定量结果（对应 SPEC §2、§3）— Q01–Q08

| 编号 | 判据（是/否） | 阈值与判定条件 | 复核方法 |
|---|---|---|---|
| Q01 | `d` 字符串一致率 | 14/14 = 100%，逐字符差异数 = 0（三处比较） | `python3 evidence/verify.py` 输出 14 条路径断言通过且差异数为 0 |
| Q02 | 站点字段一致率 | 12/12 = 100%，`id`/`name`/`category`/`x`/`y`/`throughput` 差异字段数 = 0；SVG 站点圆心误差 0 px | `python3 evidence/verify.py` SPEC→JSON→SVG→HTML 逐字段断言 |
| Q03 | 内嵌数据与真值零差异 | `reference/index.html` 的 `<script id="map-data" type="application/json">` 解析对象与 `inputs/站点路线.json` 完全相等，差异字段数 = 0 | `python3 -c` 读取两处 JSON 并做 `==` 比较，输出 `True` |
| Q04 | 高亮与淡化数值 | 高亮线路 `stroke-width >= 5`（成品为 6 px）；高亮态其余元素与筛选态未选中元素 `opacity <= 0.15`（成品为 0.12） | 浏览器 `getComputedStyle()` 取最小高亮线宽、最大淡化 opacity，断言 `>= 5` 与 `<= 0.15` |
| Q05 | 动效周期与数量 | 全部 `<animateMotion>` 的 `dur` 等于 `3.0s`（`3s` 视作等价，容差 0 s）；默认活动光点数 = 4（对应 4 条 trunk），高亮 1 条线路时活动光点数 = 1 | 静态统计 `dur="3s"` 数量与 `<animateMotion>` 数量；浏览器计数 `.cargo-dot.is-active` |
| Q06 | tooltip 信息项与连接数准确 | 信息项 >= 4，且 4 项必含；每个站点显示的「连接线路数」等于按 `routes[].from/to` 计算的度数，12/12 准确（如 S01 = 5，S12 = 2） | 浏览器逐一读取 tooltip 文本，与 Python 邻接表度数逐站比对，误差 0 |
| Q07 | 320px 窄屏无横向滚动 | 视口宽 320px、高 640px 时 `document.documentElement.scrollWidth <= window.innerWidth`（差值 <= 0 px） | 无头浏览器设 `viewport={width:320,height:640}`，读取两值做 `<=` 断言，并截图 `evidence/screenshots/mobile-320.png` |
| Q08 | 零外部依赖 | 静态扫描命中数 = 0：`http://`、`https://`、协议相对 `//` 外链、`@import`、`fetch(`、`XMLHttpRequest`、外链字体/图片；网络请求监听计数 = 0 | `grep -nE "https?://|@import|fetch\(|XMLHttpRequest" reference/index.html` 无结果；浏览器 `page.on('request')` 除主文档外计数 0（注意 SVG 根节点 `xmlns="http://www.w3.org/2000/svg"` 为命名空间声明，不计作网络请求，须在静态扫描中排除该字面量） |

## 4. 无障碍与运行（对应 SPEC §3）— A01–A06

| 编号 | 判据（是/否） | 阈值与判定条件 | 复核方法 |
|---|---|---|---|
| A01 | 键盘可达属性覆盖 | 12 个站点 + 14 条线路 = 26 个可交互元素，100% 具备 `tabindex="0"`、`role="button"`、非空 `aria-label`（覆盖率 26/26 = 100%） | 浏览器查询 26 个节点并断言 3 项属性全部满足，统计缺失数必须为 0 |
| A02 | Enter / Space 触发 | 对站点与线路各至少 1 个（建议 26/26）执行 `focus` + `Enter`、`focus` + `Space`，均触发高亮；再次执行同一按键取消高亮 | 无头浏览器派发 `KeyboardEvent('keydown', {key:'Enter'/' '})`，检查高亮集合增删 |
| A03 | 键盘聚焦显示 tooltip | 12/12 个站点在键盘 `focus` 时显示 tooltip，且内容与悬停态一致；失焦后隐藏 | 浏览器逐一 `focus()` 站点并断言 `#tooltip` 可见及 `aria-hidden="false"` |
| A04 | prefers-reduced-motion 降级 | 系统设置 `prefers-reduced-motion: reduce` 时暂停全部动效：动画光点不可见/暂停、SVG `pauseAnimations()` 生效、CSS `stroke-dashoffset` 动画 `animation-play-state: paused` 或 `animation-name: none`，采样 1 s 无位置变化 | 浏览器使用 `reducedMotion: 'reduce'` 上下文加载页面，检查媒体查询匹配及动效状态，并采样光点坐标无变化 |
| A05 | 离线双模式运行 | 无构建步骤；`file://` 双击 `reference/index.html` 与 `python3 -m http.server 8000` 访问 `http://localhost:8000/reference/index.html` 均能完整渲染与交互，控制台 error 数 = 0 | 分别在两种协议下用浏览器打开，检查 12 站/14 线渲染、点击高亮可用、`console.error` 计数 0 |
| A06 | ARIA 状态同步 | 高亮元素的 `aria-pressed="true"`、其余为 `"false"`；tooltip 具 `role="tooltip"`，显隐时 `aria-hidden` 分别为 `false`/`true` | 点击前后读取 `aria-pressed` 集合与 tooltip 角色/隐藏属性 |

## 5. 交付完整性、来源与证据（对应 SPEC §4、§5）— D01–D06

| 编号 | 判据（是/否） | 阈值与判定条件 | 复核方法 |
|---|---|---|---|
| D01 | 四部分齐全且同仓 | ① 原始需求 `brief/原始需求.md`；② 输入素材 `inputs/路网.svg`、`inputs/站点路线.json`、`inputs/素材说明.md`；③ 参考成品 `reference/index.html`、`reference/README.md`；④ 验收 `rubric/验收rubric.md` 全部存在且非空 | `python3 -c` 逐一 `Path(...).is_file() and stat().st_size > 0` |
| D02 | 文件清单精确一致 | `SPEC.md` 第 4 节列出的 16 个文件全部存在，仓库内无清单外文件；`delivery_draft.md` 与 `CHECKLIST.md` 不进入公开仓库 | `find . -type f` 结果与 SPEC §4 清单做集合差，两侧差集均为空 |
| D03 | 互相引用一致 | `SPEC.md`、`brief/原始需求.md`、`inputs/素材说明.md`、`reference/README.md`、`rubric/验收rubric.md`、`SOURCE.md` 引用的文件名均存在；站点数 12、线路数 14、周期 `3.0s`、高亮线宽 `>= 5`、淡化 `<= 0.15`、窄屏 `320px`、授权 `CC0-1.0` 各文档口径一致，冲突数 = 0 | 逐文件检索关键数值与路径名并交叉比对 |
| D04 | SOURCE.md 逐文件来源与授权 | `SOURCE.md` 逐文件列出 `SPEC.md`、`brief/原始需求.md`、`inputs/路网.svg`、`inputs/站点路线.json`、`inputs/素材说明.md`、`reference/index.html`、`reference/README.md`、`rubric/验收rubric.md`、`evidence/*`（覆盖 SPEC §4 全部 16 个文件）的来源、生成方式与授权；与 `inputs/素材说明.md` 口径一致；明确 CC0-1.0 并覆盖 AI 训练、微调、评测与改写加工 | 逐项核对上述 9 类条目与 16 行清单存在，检索 `CC0-1.0`、`训练`、`改写` 等关键词 |
| D05 | 原创性与合规声明 | 明确声明全部为原创抽象虚构内容；无第三方素材、真实地图瓦片、真实生产数据、有效凭证或个人隐私 | 核对 `SOURCE.md` 与 `inputs/素材说明.md` 的合规声明段落 |
| D06 | 可复核验证证据 | `evidence/verify.py`、`evidence/browser_check.mjs`、`evidence/evidence.md`、`evidence/screenshots/desktop-idle.png`、`desktop-highlight.png`、`mobile-320.png` 均存在；记录真实运行命令、原始输出、环境与版本，非「预期输出」 | 运行 `python3 evidence/verify.py` 与 `node evidence/browser_check.mjs` 全通过；核对 `evidence/evidence.md` 与 3 张截图 |

## 6. Blocking Criteria（不满足即判不通过）

以下 **38 条**为 Blocking Criteria，任一条为「否」直接判整体验收不通过，不得因其他项达标而放行：

- 视觉与几何数据契约：V01、V02、V03、V04、V05、V06、V07、V08、V09、V10、V11、V12
- 功能交互：F01、F02、F03、F04、F05、F06、F07、F08
- 定量结果：Q01、Q02、Q03、Q04、Q05、Q06、Q07、Q08
- 无障碍与运行：A01、A02、A03、A04、A05
- 交付完整性与授权：D01、D02、D03、D04、D05

非阻断但须全部为「是」才判满分：F09、A06、D06。

## 7. 平台 5 条验收标准逐条对应表

> 本表直接对应 ClawHunt #11855 的 5 条交付验收标准，用于消除自动预检 `acceptance=unclear` 风险：每条均显式写明对应文件、判据编号、复核命令/方法、约束与边界情况。

| 平台 # | 平台验收标准 | 对应文件 | 对应判据编号 | 复核命令 / 方法 | 约束与边界情况 |
|---|---|---|---|---|---|
| 1 | 四部分齐全放一个目录/仓库 | `brief/原始需求.md`；`inputs/路网.svg`、`inputs/站点路线.json`、`inputs/素材说明.md`；`reference/index.html`、`reference/README.md`；`rubric/验收rubric.md`；`SPEC.md`、`SOURCE.md` | D01、D02、D03、V12 | `python3 -c "from pathlib import Path; import sys; fs=['README.md','SPEC.md','SOURCE.md','brief/原始需求.md','inputs/路网.svg','inputs/站点路线.json','inputs/素材说明.md','reference/index.html','reference/README.md','rubric/验收rubric.md','evidence/verify.py','evidence/browser_check.mjs','evidence/evidence.md','evidence/screenshots/desktop-idle.png','evidence/screenshots/desktop-highlight.png','evidence/screenshots/mobile-320.png']; missing=[f for f in fs if not Path(f).is_file()]; print('missing:',missing); sys.exit(bool(missing))"`（注：与 SPEC §4 的 16 项文件清单完全一致，其中仓库根 `README.md` 由团长总装生成） | **约束**：四部分必须在同一仓库根目录内，不得用网盘/登录页/localhost/纯托管链接替代；`inputs/站点路线.json` 是唯一数据真值；仓库内不得出现 SPEC §4 清单外文件。<br>**边界**：`delivery_draft.md` 与 `CHECKLIST.md` 属仓库外本地复核材料，不得计入四部分也不得入仓；空文件不视为齐全；文档间引用的文件名必须逐字存在且站点 12/线路 14/阈值一致（D03），否则判「否」。 |
| 2 | 参考成品干净环境启动运行、与原始需求逐条对应 | `reference/index.html`、`reference/README.md`、`brief/原始需求.md`、`evidence/verify.py`、`evidence/browser_check.mjs`、`evidence/evidence.md`、`evidence/screenshots/*.png` | V01–V11、F01–F09、Q01–Q08、A01–A06、D06；对应 `brief/原始需求.md` 第四节 A1–A12 | ① `python3 evidence/verify.py`；② `node evidence/browser_check.mjs`；③ `python3 -m http.server 8000` 后访问 `http://localhost:8000/reference/index.html`；④ 直接以 `file:///.../reference/index.html` 打开验证离线模式 | **约束**：干净环境=不构建、不打包、不联网、不依赖 CDN/外链字体/本地服务端接口；`brief/原始需求.md` 的验收项 A1–A12 每条都须在成品上实测通过（需求 A1→V02/Q02，A2→V04/V05/Q01，A3→V07/V08/V09，A4→F01/F02/F03，A5→F04/Q04，A6→F06/F07/Q05，A7→F08/Q06，需求 A8→rubric A01/A02/A03，需求 A9→rubric A04，需求 A10→Q07，需求 A11→Q08 与 rubric A05，需求 A12→D01–D05；其中 A01–A06 为 rubric 第 4 节无障碍判据编号，与需求 A1–A12 编号体系互相独立）；须附真实命令原始输出与三张截图。<br>**边界**：`file://` 与 HTTP 两种协议均须可运行，仅 HTTP 可运行判「否」；`xmlns="http://www.w3.org/2000/svg"` 属命名空间而非网络请求，不应判为外部依赖；无头浏览器须关闭缓存与网络代理；控制台存在任意 `error` 判「否」。 |
| 3 | rubric 对视觉、功能、定量结果各有可判定（是/否）达标条件 | `rubric/验收rubric.md`、`SPEC.md` | 视觉：V01–V12；功能：F01–F09；定量：Q01–Q08；无障碍与运行：A01–A06；交付与授权：D01–D06；Blocking 见第 6 节 | 逐条检查本文件每个判据行是否同时含「是/否」语义、数值或可观察阈值、复核方法；并执行所列复核命令在成品上复测 | **约束**：三维均有>=8 条可判据，每条给出明确阈值（`viewBox="0 0 960 600"`、`opacity<=0.15`、`stroke-width>=5`、`3.0s`、4 项 tooltip、`320px`、0 外部依赖）与可复核方法；判据对应 SPEC §2、§3、§5，不得新增或改动规格。<br>**边界**：含「合理/美观/大致」等模糊词、无阈值、无法在成品上实测、或仅描述而不给是/否判定的判据视为无效；Blocking Criteria 未单列视为不合格；rubric 中任一阈值与 SPEC 冲突时判「否」，以 SPEC 为准。 |
| 4 | 附素材来源与授权说明（覆盖训练并允许改写） | `SOURCE.md`、`inputs/素材说明.md`、`SPEC.md`、`brief/原始需求.md`、`reference/README.md` | D04、D05、D03 | 逐文件核对 `SOURCE.md` 的 9 类条目与授权声明；`grep -nE "CC0-1.0|训练|改写" SOURCE.md inputs/素材说明.md` | **约束**：逐文件列出 `SPEC.md`、`brief/原始需求.md`、`inputs/路网.svg`、`inputs/站点路线.json`、`inputs/素材说明.md`、`reference/index.html`、`reference/README.md`、`rubric/验收rubric.md`、`evidence/*` 的来源、生成方式与授权；明确原创虚构、无第三方素材/真实地图瓦片/真实生产数据/有效凭证/个人隐私；授权 CC0-1.0，明确覆盖 AI 模型训练、微调、基准评测与改写加工、衍生创作；与 `inputs/素材说明.md` 口径一致。<br>**边界**：仅写「可自由使用」而未写明 CC0-1.0 或未明确覆盖 AI 训练与改写的判「否」；出现真实企业/园区/地名、真实指标或第三方图片/字体/瓦片引用的判「否」；`evidence/*` 作为目录汇总列出可接受，但须覆盖验证脚本、说明与截图三类。 |
| 5 | 属指定场景与题型，不与其他单重复 | `SPEC.md`、`brief/原始需求.md`、`reference/index.html`、`rubric/验收rubric.md` | V12、V01、V10、D02、D03 | 检索 `SPEC.md` 与 `brief/原始需求.md` 的场景/难度/题名字段；核对 `reference/index.html` 为纯 SVG 拓扑地图与原生动画实现 | **约束**：必须同时满足「地图可视化」+「Visual Coding SVG 与动画」+「中等」，题材为虚构星澜智造园区物流配送拓扑（12 站点/14 线路/深色夜景/货运光点），以 SVG 原生 `<animateMotion>` + `<mpath>` 与 `stroke-dashoffset` 表达流向。<br>**边界**：若改为真实地理测绘、真实地图瓦片/GIS、非 SVG 的 Canvas/WebGL 主实现、或复刻 #05353 的第三方动效/其他单的题材，判「否」；仅借用车厘子式通用动效模板而无园区物流拓扑语义的判「否」；不得与 #05353 重复提交同一成品。 |

## 8. 复核命令基线（从仓库根运行）

```bash
# 1) 静态与数据同源断言（SPEC -> JSON -> SVG -> HTML）
python3 evidence/verify.py

# 2) 无头浏览器真实交互回归、320px 窄屏、reduced-motion、file:// 与 HTTP 双模式
node evidence/browser_check.mjs

# 3) 外部依赖零命中（应仅允许 SVG 命名空间 http://www.w3.org/2000/svg，不计为请求）
grep -nE "https?://|@import|fetch\(|XMLHttpRequest" reference/index.html

# 4) 离线 HTTP 模式启动与访问
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000/reference/index.html

# 5) 文件清单与编码自检（无 NUL 字节、UTF-8 可读）
python3 -c "import pathlib; [print(p, 'OK' if b'\x00' not in (b:=p.read_bytes()) and p.read_text(encoding='utf-8') else 'FAIL') for p in pathlib.Path('.').rglob('*') if p.is_file() and p.suffix in ('.md','.html','.svg','.json','.py','.mjs')]"
```

> 说明：`evidence/verify.py`、`evidence/browser_check.mjs`、`evidence/evidence.md` 与截图由独立验证阶段产出；本 rubric 只定义判据与复核方式，不代写验证证据。
