# 独立验证证据 · ClawHunt #11855

> 验证者：`qa-verifier`（与作者隔离，仅写 `evidence/`，只读被验对象）。
> 本文所有命令与输出均为真实执行记录的原文，未改写为「预期输出」。

## 1. 环境与版本

命令原文：

```bash
python3 --version; node --version; "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --version
```

原始输出：

```text
Python 3.13.14
v22.23.4
Microsoft Edge 159.0.4402.78 
```

工作目录：`C:/Users/D/WorkBuddy/2026-12-28-18-09-52/clawhunt-11855-park-logistics-svg`
运行方式：零 npm 依赖、零 pip 依赖；`browser_check.mjs` 通过 Node 22 全局 WebSocket 驱动无头 Edge CDP，临时 profile 与浏览器进程在 `finally` 中清理。

## 2. 命令 1：静态验收 `python3 evidence/verify.py`

原始输出（最终 16 文件复跑，退出码 0）：

```text
=== ClawHunt #11855 独立静态验收 (verify.py) ===
ROOT = C:\Users\D\WorkBuddy\2026-12-28-18-09-52\clawhunt-11855-park-logistics-svg
PASS | SPEC.md 可读 | exists=True, bytes=8457
PASS | SPEC §4 清单项数 == 16 | declared=16
PASS | 16 个文件全部存在 | present=16/16, missing=[]
PASS | 仓库内无清单外文件 | actual=16, extra=[]
PASS | 文本文件无 NUL 且 UTF-8 可读 / PNG 头有效 | checked=16, bad=[]
PASS | SPEC §2 表格解析出 12 站点 | count=12, ids=S01,S02,S03,S04,S05,S06,S07,S08,S09,S10,S11,S12
PASS | SPEC §2 表格解析出 14 线路 | count=14, ids=R01,R02,R03,R04,R05,R06,R07,R08,R09,R10,R11,R12,R13,R14
PASS | SPEC §2 viewBox | viewBox=0 0 960 600
PASS | inputs/站点路线.json 可读 | bytes=3533
PASS | inputs/路网.svg 可读 | bytes=8443
PASS | reference/index.html 可读 | bytes=42963
PASS | JSON 站点数=12 且 ID 精确 | count=12, ids=S01,S02,S03,S04,S05,S06,S07,S08,S09,S10,S11,S12
PASS | JSON 线路数=14 且 ID 精确 | count=14, ids=R01,R02,R03,R04,R05,R06,R07,R08,R09,R10,R11,R12,R13,R14
PASS | JSON meta.viewBox == SPEC | viewBox=0 0 960 600
PASS | HTML 内嵌 map-data JSON 块存在且可解析 | found=True, bytes=3532
PASS | HTML map-data 与 JSON 全对象相等 | equal=True, keys=['meta', 'stations', 'routes']
PASS | SPEC 站点表 ↔ JSON 逐字段一致 (12×6) | diffs=0/72, detail=[]
PASS | SPEC 线路表 ↔ JSON 逐字段一致 (14×6) | diffs=0/84, detail=[]
PASS | SPEC 站点表 ↔ HTML map-data 逐字段一致 | diffs=0, detail=[]
PASS | SPEC 线路表 ↔ HTML map-data 逐字段一致 | diffs=0, detail=[]
PASS | SVG 根 viewBox == 0 0 960 600 | viewBox=0 0 960 600
PASS | HTML 根 SVG viewBox == 0 0 960 600 | viewBox=0 0 960 600
PASS | inputs/路网.svg 14 条 path id 集合 | count=14, missing=[], extra=[]
PASS | HTML 渲染层 14 条 path id 集合 | count=14, missing=[], extra=[]
PASS | 14 条线路 d 字符串四方逐字符一致 | diffs=0/56, detail=[]
PASS | SVG 12 站点 cx/cy/fill/相邻 text 与 SPEC 一致 | circles=12, names=12, diffs=0, detail=[]
PASS | HTML 12 站点圆心与 SPEC 一致 | circles=12, diffs=0
PASS | 站点分类计数 hub/warehouse/dock = 2/5/5 | hub=2,warehouse=5,dock=5
PASS | 线路分类计数 trunk/feeder/express = 4/7/3 | trunk=4,feeder=7,express=3
PASS | 28 个 from/to 均命中 S01–S12 | bad=[]
PASS | 14 条 d 起讫与 from/to 坐标闭合 (误差 0px) | diffs=0, detail=[]
PASS | HTML 零外部 URL / 零网络请求 API | hits=0, detail=[]
PASS | animateMotion / mpath / dur=3s 各 14 处 | animateMotion=14, mpath=14, dur3s=14
PASS | HTML 含 prefers-reduced-motion | count=2
PASS | HTML 含 pauseAnimations | count=2
PASS | HTML 含 stroke-dashoffset | count=1
PASS | HTML 含 @keyframes | count=1
PASS | HTML 含 tabindex="0" | count=27
PASS | HTML 含 role="button" | count=26
PASS | HTML 含 aria-label | count=30
PASS | HTML 含 role="tooltip" | count=1
PASS | 26 个可交互元素 tabindex/role/aria-label 覆盖 | tabindex0=27, role=button=26, aria-label=30
PASS | 9 个配色 token 全部出现在 HTML | missing=[]
PASS | 4 个功能区块在 SVG 与 HTML 均出现 | missing=[]
PASS | brief/原始需求.md 已到位 | exists=True, bytes=8428
PASS | rubric/验收rubric.md 已到位 | exists=True, bytes=24593
PASS | SOURCE.md 已到位 | exists=True, bytes=6813
PASS | brief 关键阈值与授权口径齐全 | missing=[]
PASS | brief 验收表 A1–A12 齐全 | missing=[], count=12/12
PASS | rubric 关键阈值/二元判据/授权口径齐全 | missing=[]
PASS | rubric 41 条判据齐全 (12/9/8/6/6) | counts={'V': 12, 'F': 9, 'Q': 8, 'A': 6, 'D': 6}, total=41
PASS | rubric §7 平台 5 条验收标准逐条对应表完整 | platform_rows=['1', '2', '3', '4', '5']
PASS | rubric §6 Blocking 声明 38 条 | count_mentions=2
PASS | rubric Q06 中 S12 连接数示例与真值一致 | rubric_claim=2, actual_degree=2, routes=['R11', 'R14']
PASS | rubric §7 平台1 中 SPEC §4 清单项数与真值一致 | rubric_claim=16, spec_declared=16
PASS | SOURCE.md 逐文件/证据目录覆盖 | missing=[], covered=10/10
PASS | SOURCE.md CC0-1.0 与训练/改写授权声明齐全 | missing=[]
=== SUMMARY: PASS=57, FAIL=0 ===
```

## 3. 命令 2：真实浏览器回归 `node evidence/browser_check.mjs`

原始输出：

```text
=== ClawHunt #11855 独立浏览器回归 (browser_check.mjs) ===
EDGE = C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe
URL  = file:///C:/Users/D/WorkBuddy/2026-12-28-18-09-52/clawhunt-11855-park-logistics-svg/reference/index.html
PORT = 58123, USER_DATA_DIR = C:\Users\D\AppData\Local\Temp\clawhunt11855-vPVOTP
WS   = ws://127.0.0.1:58123/devtools/page/A68B355BB656A284B9DFAECB3FBC1752
PASS | 页面加载完成 | readyState=complete, title=星澜智造园区 · 物流配送 SVG 拓扑地图可视化
PASS | a) 初始态 14 路线 / 12 站点 / 14 animateMotion+mpath | {"routes":14,"stations":12,"animateMotion":14,"mpath":14,"dur":["3s"],"activeDots":4,"paused":false,"bodyBg":"rgb(11, 18, 32)"}
PASS | a) 动效周期 3.0s 与默认 4 条干线光点 | dur=["3s"], activeDots=4, paused=false
PASS | 截图 desktop-idle.png | bytes=342320, header=89504e470d0a1a0a, distinctBytes=256
PASS | b) 点击 S01 相邻 5 条线路高亮且 stroke-width>=5 | highlighted=R01:6px,R02:6px,R03:6px,R10:6px,R12:6px
PASS | b) 其余 9 条线路 opacity<=0.15 | others=9, maxOpacity=0.12, values=0.12
PASS | b) 相邻站点高亮集合 | highlightedStations=S01,S02,S03,S04,S10,S11
PASS | 截图 desktop-highlight.png | bytes=352257, header=89504e470d0a1a0a, distinctBytes=256
PASS | b) 再点 S01 取消高亮 | isHighlight=0, minRouteOpacity=1, status=当前状态：全览模式 / 货运光点沿 4 条干线循环（3.0s）
PASS | c) 悬停 S01 tooltip 出现且含 >=4 项信息 | visible=true, ariaHidden=false, text=中央枢纽 | S01 | 分类 | 枢纽中心 (hub) | 吞吐权重 | 100 / 100 | 连接线路 | 5 条 | 线路编号 | R01 · R02 · R03 · R10 · R12
PASS | c) tooltip 不遮挡站点本体且不溢出视口 | overlap=false, inViewport=true, tip={"l":659.984375,"t":497.71875,"r":893.5,"b":630.234375}, core={"l":620.0104370117188,"t":550.7291259765625,"r":644.9895629882812,"b":575.7083740234375}
PASS | c) 键盘聚焦 S01 显示 tooltip 且内容一致 | visible=true, ariaHidden=false, sameAsHover=true
PASS | c) 失焦后 tooltip 隐藏 | visible=false
PASS | d) 取消 trunk 后 4 条 trunk opacity<=0.15 且 pointer-events=none | checked=false, trunk=R01:op=0.12,pe=none ; R02:op=0.12,pe=none ; R03:op=0.12,pe=none ; R08:op=0.12,pe=none
PASS | d) 其余 10 条线路不受影响 | restMaxOpacity=1, restPointerEvents=auto
PASS | d) 恢复 trunk 分类后复原 | checked=true, trunk=R01:op=1,pe=auto ; R02:op=1,pe=auto ; R03:op=1,pe=auto ; R08:op=1,pe=auto
PASS | e) 26 个站点/线路 tabindex=0 + role=button + aria-label 齐全 | count=26, missing=[]
PASS | e) Enter 触发 S01 高亮 | highlighted=R01,R02,R03,R10,R12, aria-pressed=true
PASS | e) 再次 Enter 取消 S01 高亮 | isHighlight=0
PASS | e) Space 触发 R01 高亮 | highlighted=R01, strokeWidth=6, aria-pressed=true
PASS | e) 再次 Space 取消 R01 高亮 | isHighlight=0
PASS | f) 320px 视口无横向滚动 | {"scrollWidth":305,"innerWidth":320,"bodyScrollWidth":305}
PASS | 截图 mobile-320.png | bytes=109880, header=89504e470d0a1a0a, distinctBytes=256
PASS | g) reduced-motion 下 svg.animationsPaused()=true 且动效停止 | matches=true, paused=true, animationName=none, dotOpacity=0, noMove=true
PASS | h) 除主文档外零网络请求 | totalRequests=1, extra=[]
PASS | h) 控制台零 error / 异常 | errors=[]
=== SUMMARY: PASS=26, FAIL=0 ===
CLEANUP | browser killed, temp dir removed=C:\Users\D\AppData\Local\Temp\clawhunt11855-vPVOTP
```

## 4. 命令 3：外部依赖零命中与编码自检

命令原文：

```bash
grep -nE "https?://|@import|fetch\(|XMLHttpRequest" reference/index.html
python3 -c "import pathlib; [print(p.as_posix(), 'OK' if b'\x00' not in (b:=p.read_bytes()) and p.read_text(encoding='utf-8') else 'FAIL') for p in pathlib.Path('.').rglob('*') if p.is_file() and p.suffix in ('.md','.html','.svg','.json','.py','.mjs')]"
```

原始输出：

```text
(no matches, exit=1)
README.md OK
SOURCE.md OK
SPEC.md OK
brief/原始需求.md OK
evidence/browser_check.mjs OK
evidence/evidence.md OK
evidence/verify.py OK
inputs/站点路线.json OK
inputs/素材说明.md OK
inputs/路网.svg OK
reference/index.html OK
reference/README.md OK
rubric/验收rubric.md OK
```

3 张截图均由 CDP `Page.captureScreenshot` 针对当前 `reference/index.html`（42963 B，功能区标签 y=250/374/110/470/350，统一 `paint-order=stroke` 深色描边光晕）重新生成，文件头 `89504e470d0a1a0a`（PNG）、字节数分别为 342320 / 352257 / 109880，且经人工目视核对为真实渲染画面（桌面默认态、S01 高亮+tooltip 态、320px 窄屏态）。

## 5. PASS / FAIL 汇总

| 脚本 | PASS | FAIL | 退出码 | 备注 |
|---|---:|---:|---:|---|
| `python3 evidence/verify.py`（最终复跑） | 57 | 0 | 0 | 16/16 文件齐全，四方数据一致性 diffs=0/56 |
| `node evidence/browser_check.mjs` | 26 | 0 | 0 | 真实 CDP 点击/悬停/键盘/视口/媒体查询回归全通过 |

过程中发现并已由对应角色修复的缺陷（验证者未修改任何被验对象）：
1. `rubric/验收rubric.md:55` Q06 示例曾写「S12 = 3」，与 `inputs/站点路线.json` 邻接表实测 S12 度数 2（R11、R14）不符 → 已由 `rubric-writer` 修正为 2，最终 `verify.py` 断言 `rubric_claim=2, actual_degree=2` PASS。
2. `rubric/验收rubric.md:99` §7 平台 1 注记曾写「SPEC §4 清单为 15 项」，与 SPEC §4 实际 16 项不符 → 已修正为 16 项，最终 `verify.py` 断言 `rubric_claim=16, spec_declared=16` PASS。

目视复核结论（最终微调后）：逐一查看刷新后的 `desktop-idle.png`、`desktop-highlight.png`、`mobile-320.png`，此前「仓储区 / WAREHOUSE」与「西南仓」的叠字已消除（仓储区移至 x=132, y=374），「发运区 / DISPATCH」(x=564, y=470) 已避开 R08 干线，5 个功能区标签均清晰可读；高亮态 tooltip 与站点本体无重叠，320px 窄屏无横向滚动。无遗留视觉缺陷。

## 6. 平台 5 条验收标准逐条结论

| 平台 # | 标准 | 实测结论 | 依据 |
|---|---|---|---|
| 1 | 四部分齐全放一个目录/仓库 | **通过** | SPEC §4 全部 16 文件存在、无清单外文件、文本文件无 NUL 且 UTF-8 可读；`brief/原始需求.md`、`inputs/`、`reference/`、`rubric/验收rubric.md` 与 `SPEC.md`、`SOURCE.md` 互相引用一致；verify.py 全项 PASS |
| 2 | 参考成品干净环境启动运行、与原始需求逐条对应 | **通过** | `file://` 直接打开无构建无网络，14 路线/12 站点/14 animateMotion+mpath、高亮 6px vs 淡化 0.12、tooltip 4 项以上且不遮挡、筛选 opacity 0.12+pointer-events none、键盘 Enter/Space、320px scrollWidth 305<=320、reduced-motion paused=true；对应 brief A1–A12 全通过；26/26 浏览器断言 PASS + 3 张真实截图 |
| 3 | rubric 对视觉、功能、定量结果各有可判定（是/否）达标条件 | **通过** | 41 条判据（V12/F9/Q8/A6/D6）含明确阈值与二元「是/否」、38 条 Blocking Criteria 单列、平台 5 条逐条对应表完整；阈值与 SPEC 一致，无冲突 |
| 4 | 附素材来源与授权说明（覆盖训练并允许改写） | **通过** | `SOURCE.md` 逐文件覆盖 15 个文件 + `evidence/*` 三类产物，与 `inputs/素材说明.md` 口径一致；明确原创虚构、无第三方素材/瓦片/真实生产数据/个人隐私、CC0-1.0 及 AI 训练/微调/评测与改写许可 |
| 5 | 属指定场景与题型，不与其他单重复 | **通过** | 地图可视化 + Visual Coding SVG 与动画 + 中等；原创虚构「星澜智造园区」物流配送拓扑，纯 SVG 原生 `<animateMotion>` + `<mpath>` 与 `stroke-dashoffset`，零真实地理测绘、零第三方动效复刻 |
