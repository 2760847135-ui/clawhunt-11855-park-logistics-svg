# SPEC.md — 园区物流 SVG 拓扑地图可视化（冻结契约 v1.0）

> 本文件由团长单人写定，是所有角色的**唯一真值**。全员只读，不得自行修改；任何变更必须由团长升版本号并广播。
> 对应 ClawHunt 任务 #11855（[客户代发] B1 Visual Coding SVG 与动画·地图可视化·中等·#02844）。

## 1. 选题与定位

- **题名**：星澜智造园区 · 物流配送 SVG 拓扑地图可视化
- **场景**：地图可视化（Visual Coding SVG 与动画），难度中等
- **虚构设定**：星澜智造园区是一座完全虚构的智能制造园区，由 1 座中央枢纽、2 座分枢纽/仓储区、若干装卸口构成闭环配送网络。路网、站点、数值均为原创抽象数据，不含任何真实生产数据、地理坐标、个人隐私或第三方内容。
- **交付四部分**：原始需求、输入素材、参考成品、验收 rubric，外加来源与授权说明、可复核验证证据。

## 2. 几何与数据契约（严禁漂移）

- **画布**：`viewBox="0 0 960 600"`，坐标单位 px，左上角为原点。
- **站点 12 个**：ID `S01`–`S12`，分类 3 类：`hub`（枢纽中心）、`warehouse`（仓储站）、`dock`（装卸口）。

| ID | 名称 | 分类 | x | y | 吞吐权重(0-100) |
|---|---|---|---|---|---|
| S01 | 中央枢纽 | hub | 480 | 300 | 100 |
| S02 | 北门仓 | warehouse | 300 | 110 | 72 |
| S03 | 东北装卸口 | dock | 700 | 120 | 58 |
| S04 | 东环仓 | warehouse | 820 | 260 | 80 |
| S05 | 东南装卸口 | dock | 760 | 460 | 64 |
| S06 | 南门枢纽 | hub | 470 | 510 | 92 |
| S07 | 西南仓 | warehouse | 220 | 470 | 70 |
| S08 | 西装卸口 | dock | 130 | 320 | 55 |
| S09 | 西北仓 | warehouse | 210 | 160 | 68 |
| S10 | 研发楼配载点 | dock | 600 | 240 | 48 |
| S11 | 冷链仓 | warehouse | 350 | 380 | 76 |
| S12 | 成品发运口 | dock | 620 | 400 | 85 |

- **线路 14 条**：ID `R01`–`R14`，分类 3 类：`trunk`（干线）、`feeder`（支线）、`express`（快线）。`d` 属性为**精确字符串**，`inputs/路网.svg`、`inputs/站点路线.json` 与 `reference/index.html` 三处必须逐字符一致。

| ID | 名称 | 分类 | from | to | d |
|---|---|---|---|---|---|
| R01 | 中央—北门干线 | trunk | S01 | S02 | `M 480 300 Q 390 190 300 110` |
| R02 | 中央—东北干线 | trunk | S01 | S03 | `M 480 300 Q 590 190 700 120` |
| R03 | 中央—东环干线 | trunk | S01 | S04 | `M 480 300 Q 660 290 820 260` |
| R04 | 北门—西北支线 | feeder | S02 | S09 | `M 300 110 Q 250 130 210 160` |
| R05 | 西北—西装卸支线 | feeder | S09 | S08 | `M 210 160 Q 160 230 130 320` |
| R06 | 西装卸—西南支线 | feeder | S08 | S07 | `M 130 320 Q 160 410 220 470` |
| R07 | 西南—南门支线 | feeder | S07 | S06 | `M 220 470 Q 340 500 470 510` |
| R08 | 南门—东南干线 | trunk | S06 | S05 | `M 470 510 Q 620 510 760 460` |
| R09 | 东南—东环支线 | feeder | S05 | S04 | `M 760 460 Q 810 370 820 260` |
| R10 | 中央—研发快线 | express | S01 | S10 | `M 480 300 Q 540 250 600 240` |
| R11 | 研发—发运快线 | express | S10 | S12 | `M 600 240 Q 620 320 620 400` |
| R12 | 中央—冷链支线 | feeder | S01 | S11 | `M 480 300 Q 410 350 350 380` |
| R13 | 冷链—南门支线 | feeder | S11 | S06 | `M 350 380 Q 410 460 470 510` |
| R14 | 发运—东南快线 | express | S12 | S05 | `M 620 400 Q 700 420 760 460` |

- **数据同源硬约束**：`reference/index.html` 采用**零依赖单文件内嵌数据**（因 `file://` 双击打开时 `fetch` 本地 JSON 会受浏览器限制），内嵌的 `STATIONS` 与 `ROUTES` 常量必须与 `inputs/站点路线.json` 数值完全一致；`evidence/verify.py` 必须逐字段断言两者一致。

## 3. 视觉与交互契约

- **配色 token**（深色园区夜景）：
  - 背景 `#0B1220`，底图区块 `#17243A`，网格线 `#1E2F49`，文字主色 `#E2E8F0`，次色 `#94A3B8`
  - 线路分类：trunk `#38BDF8`、feeder `#64748B`、express `#F59E0B`
  - 站点分类：hub `#F59E0B`、warehouse `#38BDF8`、dock `#34D399`
- **底图元素**：抽象虚构园区轮廓、功能区块（生产区/仓储区/研发区/发运区）、网格线、绿地与水景装饰；全部原创矢量，不含真实地图瓦片或地理信息。
- **必备交互 4 项**（对应竞标承诺）：
  1. **路径高亮**：点击站点或线路，高亮其相邻线路与站点（高亮线 `stroke-width >= 5`），其余元素淡化（opacity <= 0.15）。再次点击空白或同一元素取消高亮。
  2. **沿路径动效**：高亮线路或默认 trunk 干线上有沿路径移动的货运光点，使用 `<animateMotion>` + `<mpath>`（或等价原生 SVG 动画），周期 `3.0s`；同时提供流动虚线动效（`stroke-dashoffset`）。
  3. **站点 tooltip**：悬停或键盘聚焦站点时显示浮层，至少含 4 项：名称、分类、吞吐权重、连接线路数；随指针/焦点定位，不遮挡站点本体。
  4. **分类筛选**：站点分类（3 类）与线路分类（3 类）各自独立多选复选控件，未选中分类对应元素 opacity <= 0.15 且 `pointer-events: none`，与高亮状态正确叠加。
- **可交付水准附加项**：
  - 键盘可达：站点与线路 `tabindex="0"` + `role="button"` + `aria-label`，Enter/Space 可触发高亮
  - `prefers-reduced-motion: reduce` 下暂停所有动效
  - 320px 窄屏无横向滚动（`document.documentElement.scrollWidth <= window.innerWidth`）
  - 零外部依赖：无 CDN、无外链字体、无网络请求，直接双击 `reference/index.html` 或 `python3 -m http.server` 均可运行

## 4. 文件清单（路径冻结，仓库内不得出现清单外文件）

```
README.md
SPEC.md
SOURCE.md
brief/原始需求.md
inputs/路网.svg
inputs/站点路线.json
inputs/素材说明.md
reference/index.html
reference/README.md
rubric/验收rubric.md
evidence/verify.py
evidence/browser_check.mjs
evidence/evidence.md
evidence/screenshots/desktop-idle.png
evidence/screenshots/desktop-highlight.png
evidence/screenshots/mobile-320.png
```

`delivery_draft.md` 与 `CHECKLIST.md` 属于仓库外的本地复核材料，不进入公开仓库。

## 5. 验收标准映射（平台 5 条 → 本地可判据）

| # | 平台验收标准 | 对应文件 | 可判定方式 |
|---|---|---|---|
| 1 | 四部分齐全放一个目录/仓库 | `brief/原始需求.md`、`inputs/`、`reference/`、`rubric/验收rubric.md` | 文件存在且内容互相引用一致 |
| 2 | 参考成品干净环境启动运行、与原始需求逐条对应 | `reference/index.html`、`reference/README.md` | 静态断言 + 无头浏览器真实交互回归 + 截图 |
| 3 | rubric 对视觉、功能、定量结果各有可判定（是/否）达标条件 | `rubric/验收rubric.md` | 每条判据含明确阈值与是/否，且可在成品上实测 |
| 4 | 附素材来源与授权说明（覆盖训练并允许改写） | `SOURCE.md`、`inputs/素材说明.md` | 逐文件来源、原创声明、CC0-1.0 授权与训练/改写许可 |
| 5 | 属指定场景与题型，不与其他单重复 | `SPEC.md`、`brief/原始需求.md` | 地图可视化 + SVG 与动画 + 中等，题材为园区物流拓扑，与 #05353 动效复刻不重复 |

## 6. 阶段门控与权限

- 团长（team-lead）：写 `SPEC.md`、总装对账、唯一 push 与唯一提交者；**提交 ClawHunt 前必须先交爸爸复核**。
- 阶段 1 主笔：`inputs/` + `reference/` 一并完成，禁止与其他角色并发写同一目录。
- 阶段 2 并行：文档 A 只读 `brief/原始需求.md`；文档 B 只读 `rubric/验收rubric.md` 与 `SOURCE.md`。
- 阶段 3 隔离验证：作者不得写 `evidence/`，验证者不得改 `reference/` 或 `inputs/`。
- 提交禁令：未经爸爸明确确认，任何人不得调用 `POST /api/v1/problems/11855/solution`。

## 7. 平台交付硬规则（来自 #11855 delivery_requirements）

1. 交付物必须能被平台匿名取回核对：公开 GitHub 仓库 + 正文写明仓库地址与 commit。
2. 正文点名的每个文件都要在仓库或正文中找得到；不得用网盘、登录页、localhost、仅托管页链接。
3. 验证记录贴真实运行的命令与原始输出，注明环境和版本，不写"预期输出"。
4. 验收逐条核对；提交后若需修复，走正式 v2 重交，不在 main 上静默追加修复造成 commit 错位。
