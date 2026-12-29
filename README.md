# B1 Visual Coding SVG 与动画 · 地图可视化（中等）｜星澜智造园区物流配送拓扑

一道完整的「地图可视化 · SVG 与动画 · 中等」Visual Coding 题包，包含原始需求、输入素材、参考成品、验收 rubric 四部分，以及来源授权说明与可复核验证证据。所有园区、路网、站点与吞吐数值均为原创抽象虚构内容，不含真实生产数据、地理坐标或个人隐私。

| 部分 | 路径 | 内容 |
|---|---|---|
| 冻结契约 | `SPEC.md` | 12 站点 / 14 线路 / 精确贝塞尔路径 / 配色 / 交互 / 文件清单与验收映射的唯一真值 |
| 1. 原始需求 | `brief/原始需求.md` | 真实委托口吻，含两轮需求演进与 A1–A12 逐条验收标准 |
| 2. 输入素材 | `inputs/` | `路网.svg`（原创底图与同源路网）、`站点路线.json`（结构化数据）、`素材说明.md` |
| 3. 参考成品 | `reference/` | 零依赖单文件 `index.html` + `README.md` 构建运行说明 |
| 4. 验收 rubric | `rubric/验收rubric.md` | 41 条二元（是/否）判据、38 条 Blocking Criteria、平台 5 条验收标准逐条对应表 |
| 来源与授权 | `SOURCE.md` | 16 项逐文件来源与 CC0-1.0 授权（覆盖训练、评测与改写） |
| 验证记录 | `evidence/` | `verify.py` 静态断言、`browser_check.mjs` 真实浏览器回归、`evidence.md` 原始输出与三张截图 |

## 快速运行

```sh
# 方式一：直接双击打开 reference/index.html（零依赖，无需构建、无需联网）
# 方式二：本地静态服务
cd reference
python3 -m http.server 8000
# 浏览器打开 http://127.0.0.1:8000/index.html
```

## 复现验证

```sh
python3 evidence/verify.py       # 静态断言：SPEC↔JSON↔SVG↔HTML 四方一致、文件清单、零外链、rubric/授权
node evidence/browser_check.mjs  # 原生 CDP 驱动无头 Edge：点击高亮、tooltip、筛选、键盘、320px、reduced-motion、截图
```

原始命令与运行输出见 `evidence/evidence.md`；真实渲染截图见 `evidence/screenshots/`。

## 数据同源与交互

- `reference/index.html` 内嵌 `<script id="map-data" type="application/json">`，与 `inputs/站点路线.json`、`inputs/路网.svg`、`SPEC.md` 逐字段一致；采用内嵌而非 `fetch` 是为了保证 `file://` 双击打开也能运行。
- 交互：点击站点/线路高亮相邻路径与站点、沿路径货运光点（`<animateMotion>` + `<mpath>`，周期 3.0s）、站点 tooltip（名称/分类/吞吐权重/连接线路数）、站点与线路分类独立多选筛选；支持键盘操作、`prefers-reduced-motion` 与 320px 窄屏适配。
