# 参考成品 · 星澜智造园区物流配送 SVG 拓扑地图可视化

## 构建与运行

`reference/index.html` 是**零依赖单文件**，不需要构建、打包或联网：

- 直接双击 `index.html` 在浏览器打开（`file://` 协议可正常运行）；
- 或在仓库根目录执行 `python3 -m http.server 8000`，访问 `http://localhost:8000/reference/index.html`。

无 CDN、无外链字体、无 `fetch` 或任何网络请求；所有 SVG 图形、样式与交互脚本均内嵌于该 HTML 文件。

## 交互操作

1. **路径高亮**：点击任意站点或线路，高亮其相邻线路与站点（高亮线宽 6px，其余元素淡化至 opacity 0.12）；再次点击同一元素或画布空白区域取消高亮。
2. **沿路径动效**：默认状态下 4 条 trunk 干线有货运光点沿 `<animateMotion>` + `<mpath>` 循环运动（周期 3.0s），并伴随 `stroke-dashoffset` 流动虚线；高亮时自动切换为沿高亮线路运动。系统开启 `prefers-reduced-motion: reduce` 时暂停全部动效。
3. **站点 tooltip**：鼠标悬停或键盘聚焦站点显示浮层，含站点名称、分类、吞吐权重、连接线路数与线路编号；浮层自动避让站点本体与画布边缘。
4. **分类筛选**：站点分类（hub / warehouse / dock）与线路分类（trunk / feeder / express）为两组独立多选复选框；未选中分类的元素 opacity 0.12 且 `pointer-events: none`，与高亮状态叠加生效。「重置视图」恢复全选并清除高亮。
5. **键盘可达**：所有站点与线路具备 `tabindex="0"`、`role="button"`、`aria-label` 与 `aria-pressed`；Tab 切换焦点，Enter / Space 触发高亮。

## 数据同源说明

唯一数据真值为 `inputs/站点路线.json`（12 站点、14 线路），`inputs/路网.svg` 与 `reference/index.html` 均由该数据逐字段派生：

- `index.html` 内嵌 `<script id="map-data" type="application/json">` 数据块，内容与 `inputs/站点路线.json` 完全一致；页面脚本读取该数据块生成统计条与交互状态，不使用 `fetch`，从而保证 `file://` 双击可用。
- 三处站点 ID/名称/分类/x/y/吞吐权重、线路 ID/名称/分类/from/to/`d` 字符串逐字符一致，可由 `evidence/verify.py` 自动断言。
- 画布 `viewBox="0 0 960 600"`；配色遵循 `SPEC.md` 深色园区夜景 token；全部内容为原创虚构数据，授权 CC0-1.0（详见 `inputs/素材说明.md`）。
