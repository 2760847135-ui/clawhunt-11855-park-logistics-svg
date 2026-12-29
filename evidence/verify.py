#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ClawHunt #11855 独立静态验收脚本（零依赖，只读被验对象）。

运行：python3 evidence/verify.py
逐项打印 PASS/FAIL 与真实读数；FAIL > 0 时退出码非 0。
"""
from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PASS = 0
FAIL = 0


def check(label: str, ok: bool, reading: str) -> bool:
    global PASS, FAIL
    if ok:
        PASS += 1
    else:
        FAIL += 1
    print(f"{'PASS' if ok else 'FAIL'} | {label} | {reading}")
    return ok


def read(rel: str) -> str | None:
    p = ROOT / rel
    if not p.is_file():
        return None
    return p.read_text(encoding="utf-8")


def spec_tables(spec: str) -> tuple[dict, dict]:
    section2 = spec.split("## 2.")[1].split("## 3.")[0]
    stations, routes = {}, {}
    for line in section2.splitlines():
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) < 6:
            continue
        if re.fullmatch(r"S\d\d", cells[0]):
            stations[cells[0]] = {
                "id": cells[0], "name": cells[1], "category": cells[2],
                "x": int(cells[3]), "y": int(cells[4]), "throughput": int(cells[5]),
            }
        elif re.fullmatch(r"R\d\d", cells[0]):
            d = cells[5].strip("`").strip()
            routes[cells[0]] = {
                "id": cells[0], "name": cells[1], "category": cells[2],
                "from": cells[3], "to": cells[4], "d": d,
            }
    return stations, routes


def spec_file_list(spec: str) -> list[str]:
    sec = spec.split("## 4.")[1].split("## 5.")[0]
    block = sec.split("```")[1]
    return [ln.strip() for ln in block.splitlines() if ln.strip()]


def main() -> int:
    print("=== ClawHunt #11855 独立静态验收 (verify.py) ===")
    print(f"ROOT = {ROOT}")
    spec = read("SPEC.md")
    check("SPEC.md 可读", spec is not None, f"exists={spec is not None}, bytes={len(spec.encode('utf-8')) if spec else 0}")
    if spec is None:
        return 1

    # --- 1. 文件清单与编码 ---
    declared = spec_file_list(spec)
    check("SPEC §4 清单项数 == 16", len(declared) == 16, f"declared={len(declared)}")
    missing = [f for f in declared if not (ROOT / f).is_file()]
    check("16 个文件全部存在", not missing, f"present={len(declared) - len(missing)}/{len(declared)}, missing={missing}")

    actual = sorted(
        str(p.relative_to(ROOT)).replace("\\", "/")
        for p in ROOT.rglob("*")
        if p.is_file() and ".git" not in p.parts and "__pycache__" not in p.parts
    )
    extra = sorted(set(actual) - set(declared))
    check("仓库内无清单外文件", not extra, f"actual={len(actual)}, extra={extra}")

    text_ext = {".md", ".html", ".svg", ".json", ".py", ".mjs", ".txt"}
    bad_enc = []
    for rel in declared:
        p = ROOT / rel
        if not p.is_file():
            continue
        data = p.read_bytes()
        if p.suffix.lower() in text_ext:
            if b"\x00" in data:
                bad_enc.append(f"{rel}:NUL")
            try:
                data.decode("utf-8")
            except UnicodeDecodeError as e:
                bad_enc.append(f"{rel}:UTF8({e})")
        elif p.suffix.lower() == ".png":
            if data[:8] != b"\x89PNG\r\n\x1a\n" or len(set(data)) < 4:
                bad_enc.append(f"{rel}:PNG-INVALID")
    check("文本文件无 NUL 且 UTF-8 可读 / PNG 头有效", not bad_enc,
          f"checked={len([f for f in declared if (ROOT / f).is_file()])}, bad={bad_enc}")

    # --- 2. 四方数据一致 ---
    spec_st, spec_rt = spec_tables(spec)
    check("SPEC §2 表格解析出 12 站点", len(spec_st) == 12, f"count={len(spec_st)}, ids={','.join(spec_st)}")
    check("SPEC §2 表格解析出 14 线路", len(spec_rt) == 14, f"count={len(spec_rt)}, ids={','.join(spec_rt)}")
    check("SPEC §2 viewBox", 'viewBox="0 0 960 600"' in spec, "viewBox=0 0 960 600" if 'viewBox="0 0 960 600"' in spec else "NOT FOUND")

    js = read("inputs/站点路线.json")
    svg = read("inputs/路网.svg")
    html = read("reference/index.html")
    check("inputs/站点路线.json 可读", js is not None, f"bytes={len(js.encode('utf-8')) if js else 0}")
    check("inputs/路网.svg 可读", svg is not None, f"bytes={len(svg.encode('utf-8')) if svg else 0}")
    check("reference/index.html 可读", html is not None, f"bytes={len(html.encode('utf-8')) if html else 0}")
    if js is None or svg is None or html is None:
        return 1

    data = json.loads(js)
    json_st = {s["id"]: s for s in data["stations"]}
    json_rt = {r["id"]: r for r in data["routes"]}
    check("JSON 站点数=12 且 ID 精确", len(data["stations"]) == 12 and set(json_st) == set(spec_st),
          f"count={len(data['stations'])}, ids={','.join(json_st)}")
    check("JSON 线路数=14 且 ID 精确", len(data["routes"]) == 14 and set(json_rt) == set(spec_rt),
          f"count={len(data['routes'])}, ids={','.join(json_rt)}")
    check("JSON meta.viewBox == SPEC", data.get("meta", {}).get("viewBox") == "0 0 960 600",
          f"viewBox={data.get('meta', {}).get('viewBox')}")

    m = re.search(r'<script id="map-data" type="application/json">\s*(.*?)\s*</script>', html, re.S)
    embedded = json.loads(m.group(1)) if m else None
    check("HTML 内嵌 map-data JSON 块存在且可解析", embedded is not None,
          f"found={m is not None}, bytes={len(m.group(1).encode('utf-8')) if m else 0}")
    if embedded is None:
        return 1
    check("HTML map-data 与 JSON 全对象相等", embedded == data,
          f"equal={embedded == data}, keys={list(embedded.keys())}")

    st_fields = ["id", "name", "category", "x", "y", "throughput"]
    rt_fields = ["id", "name", "category", "from", "to", "d"]
    st_diffs = [(sid, f, spec_st[sid].get(f), json_st.get(sid, {}).get(f))
                for sid in spec_st for f in st_fields if spec_st[sid].get(f) != json_st.get(sid, {}).get(f)]
    check("SPEC 站点表 ↔ JSON 逐字段一致 (12×6)", not st_diffs,
          f"diffs={len(st_diffs)}/{len(spec_st) * len(st_fields)}, detail={st_diffs[:3]}")
    rt_diffs = [(rid, f, spec_rt[rid].get(f), json_rt.get(rid, {}).get(f))
                for rid in spec_rt for f in rt_fields if spec_rt[rid].get(f) != json_rt.get(rid, {}).get(f)]
    check("SPEC 线路表 ↔ JSON 逐字段一致 (14×6)", not rt_diffs,
          f"diffs={len(rt_diffs)}/{len(spec_rt) * len(rt_fields)}, detail={rt_diffs[:3]}")

    st_diffs_h = [(sid, f, spec_st[sid].get(f), embedded["stations"][i].get(f))
                  for i, sid in enumerate(sorted(spec_st)) for f in st_fields
                  if spec_st[sid].get(f) != embedded["stations"][i].get(f)]
    rt_diffs_h = [(rid, f, spec_rt[rid].get(f), embedded["routes"][i].get(f))
                  for i, rid in enumerate(sorted(spec_rt)) for f in rt_fields
                  if spec_rt[rid].get(f) != embedded["routes"][i].get(f)]
    check("SPEC 站点表 ↔ HTML map-data 逐字段一致", not st_diffs_h,
          f"diffs={len(st_diffs_h)}, detail={st_diffs_h[:3]}")
    check("SPEC 线路表 ↔ HTML map-data 逐字段一致", not rt_diffs_h,
          f"diffs={len(rt_diffs_h)}, detail={rt_diffs_h[:3]}")

    # SVG 与 HTML 渲染 DOM
    svg_rt = dict(re.findall(r'<path id="(R\d\d)" d="([^"]+)"', svg))
    svg_st = {sid: (int(cx), int(cy), fill) for sid, cx, cy, fill in
              re.findall(r'<circle id="(S\d\d)" cx="(\d+)" cy="(\d+)" r="[\d.]+" fill="(#[0-9A-Fa-f]{6})"', svg)}
    svg_names = dict(re.findall(r'<circle id="(S\d\d)"[^>]*/>\s*<text[^>]*>([^<]+)</text>', svg, re.S))
    html_rt_dom = dict(re.findall(r'<path id="(R\d\d)" class="route [^"]*" d="([^"]+)"', html))
    html_st_dom = {sid: (int(cx), int(cy)) for sid, cx, cy in
                   re.findall(r'<circle id="(S\d\d)" class="station-core" cx="(\d+)" cy="(\d+)"', html)}

    check("SVG 根 viewBox == 0 0 960 600", 'viewBox="0 0 960 600"' in svg,
          f"viewBox={re.search(r'viewBox=\"([^\"]+)\"', svg).group(1) if re.search(r'viewBox=\"([^\"]+)\"', svg) else 'NONE'}")
    check("HTML 根 SVG viewBox == 0 0 960 600", 'viewBox="0 0 960 600"' in html,
          f"viewBox={re.search(r'viewBox=\"([^\"]+)\"', html).group(1) if re.search(r'viewBox=\"([^\"]+)\"', html) else 'NONE'}")

    check("inputs/路网.svg 14 条 path id 集合", set(svg_rt) == set(spec_rt) and len(svg_rt) == 14,
          f"count={len(svg_rt)}, missing={sorted(set(spec_rt) - set(svg_rt))}, extra={sorted(set(svg_rt) - set(spec_rt))}")
    check("HTML 渲染层 14 条 path id 集合", set(html_rt_dom) == set(spec_rt) and len(html_rt_dom) == 14,
          f"count={len(html_rt_dom)}, missing={sorted(set(spec_rt) - set(html_rt_dom))}")

    d_diffs = [(rid, "SVG", spec_rt[rid]["d"], svg_rt.get(rid)) for rid in spec_rt if spec_rt[rid]["d"] != svg_rt.get(rid)]
    d_diffs += [(rid, "HTML", spec_rt[rid]["d"], html_rt_dom.get(rid)) for rid in spec_rt if spec_rt[rid]["d"] != html_rt_dom.get(rid)]
    d_diffs += [(rid, "JSON", spec_rt[rid]["d"], json_rt.get(rid, {}).get("d")) for rid in spec_rt if spec_rt[rid]["d"] != json_rt.get(rid, {}).get("d")]
    check("14 条线路 d 字符串四方逐字符一致", not d_diffs,
          f"diffs={len(d_diffs)}/{14 * 4}, detail={d_diffs[:3]}")

    sc = {"hub": "#F59E0B", "warehouse": "#38BDF8", "dock": "#34D399"}
    st_diffs_svg = []
    for sid, s in spec_st.items():
        cx, cy, fill = svg_st.get(sid, (None, None, None))
        if (cx, cy) != (s["x"], s["y"]) or fill.upper() != sc[s["category"]].upper() or svg_names.get(sid) != s["name"]:
            st_diffs_svg.append((sid, (cx, cy, fill, svg_names.get(sid)), (s["x"], s["y"], sc[s["category"]], s["name"])))
    check("SVG 12 站点 cx/cy/fill/相邻 text 与 SPEC 一致", not st_diffs_svg and len(svg_st) == 12 and len(svg_names) == 12,
          f"circles={len(svg_st)}, names={len(svg_names)}, diffs={len(st_diffs_svg)}, detail={st_diffs_svg[:3]}")

    st_diffs_hdom = [(sid, html_st_dom.get(sid), (spec_st[sid]["x"], spec_st[sid]["y"]))
                     for sid in spec_st if html_st_dom.get(sid) != (spec_st[sid]["x"], spec_st[sid]["y"])]
    check("HTML 12 站点圆心与 SPEC 一致", not st_diffs_hdom and len(html_st_dom) == 12,
          f"circles={len(html_st_dom)}, diffs={len(st_diffs_hdom)}")

    st_cats = Counter(s["category"] for s in spec_st.values())
    rt_cats = Counter(r["category"] for r in spec_rt.values())
    check("站点分类计数 hub/warehouse/dock = 2/5/5",
          [st_cats[k] for k in ("hub", "warehouse", "dock")] == [2, 5, 5],
          f"hub={st_cats['hub']},warehouse={st_cats['warehouse']},dock={st_cats['dock']}")
    check("线路分类计数 trunk/feeder/express = 4/7/3",
          [rt_cats[k] for k in ("trunk", "feeder", "express")] == [4, 7, 3],
          f"trunk={rt_cats['trunk']},feeder={rt_cats['feeder']},express={rt_cats['express']}")

    bad_refs = [(r["id"], k, r[k]) for r in spec_rt.values() for k in ("from", "to") if r[k] not in spec_st]
    check("28 个 from/to 均命中 S01–S12", not bad_refs, f"bad={bad_refs}")

    # d 字符串端点闭合
    end_diffs = []
    for r in spec_rt.values():
        nums = [int(x) for x in re.findall(r"-?\d+", r["d"])]
        start = (nums[0], nums[1])
        end = (nums[-2], nums[-1])
        s_from, s_to = spec_st[r["from"]], spec_st[r["to"]]
        if start != (s_from["x"], s_from["y"]) or end != (s_to["x"], s_to["y"]):
            end_diffs.append((r["id"], start, end, (s_from["x"], s_from["y"]), (s_to["x"], s_to["y"])))
    check("14 条 d 起讫与 from/to 坐标闭合 (误差 0px)", not end_diffs, f"diffs={len(end_diffs)}, detail={end_diffs[:3]}")

    # --- 3. HTML 零外部依赖与交互要素 ---
    ext_hits = re.findall(r"https?://|@import|fetch\s*\(|XMLHttpRequest|<link\b|<image\b|\bsrc\s*=", html, re.I)
    check("HTML 零外部 URL / 零网络请求 API", not ext_hits, f"hits={len(ext_hits)}, detail={ext_hits[:5]}")
    motion = len(re.findall(r"<animateMotion\b", html))
    mpath = len(re.findall(r"<mpath\b", html))
    dur3 = len(re.findall(r'dur="3s"', html))
    check("animateMotion / mpath / dur=3s 各 14 处", motion == 14 and mpath == 14 and dur3 == 14,
          f"animateMotion={motion}, mpath={mpath}, dur3s={dur3}")
    for token in ["prefers-reduced-motion", "pauseAnimations", "stroke-dashoffset", "@keyframes", "tabindex=\"0\"", "role=\"button\"", "aria-label", "role=\"tooltip\""]:
        n = html.count(token)
        check(f"HTML 含 {token}", n > 0, f"count={n}")
    n_tab = len(re.findall(r'tabindex="0"', html))
    n_role = len(re.findall(r'role="button"', html))
    n_aria = len(re.findall(r'aria-label="[^"]+"', html))
    check("26 个可交互元素 tabindex/role/aria-label 覆盖", n_tab >= 26 and n_role >= 26 and n_aria >= 26,
          f"tabindex0={n_tab}, role=button={n_role}, aria-label={n_aria}")
    tokens = ["#0B1220", "#17243A", "#1E2F49", "#E2E8F0", "#94A3B8", "#38BDF8", "#64748B", "#F59E0B", "#34D399"]
    miss_token = [t for t in tokens if t not in html]
    check("9 个配色 token 全部出现在 HTML", not miss_token, f"missing={miss_token}")
    blocks = ["生产区", "仓储区", "研发区", "发运区"]
    miss_block = [b for b in blocks if b not in html or b not in svg]
    check("4 个功能区块在 SVG 与 HTML 均出现", not miss_block, f"missing={miss_block}")

    # --- 4. 文档契约校验 ---
    brief = read("brief/原始需求.md")
    rubric = read("rubric/验收rubric.md")
    source = read("SOURCE.md")
    for rel, txt in [("brief/原始需求.md", brief), ("rubric/验收rubric.md", rubric), ("SOURCE.md", source)]:
        check(f"{rel} 已到位", txt is not None, f"exists={txt is not None}, bytes={len(txt.encode('utf-8')) if txt else 0}")

    thresholds = ["0 0 960 600", "3.0s", "stroke-width >= 5", "opacity <= 0.15", "320px", "tabindex=\"0\"", "prefers-reduced-motion", "CC0-1.0"]
    if brief:
        miss = [t for t in thresholds + ["训练", "改写"] if t not in brief]
        check("brief 关键阈值与授权口径齐全", not miss, f"missing={miss}")
        a_items = [f"A{i}" for i in range(1, 13)]
        miss_a = [a for a in a_items if f"| {a} |" not in brief]
        check("brief 验收表 A1–A12 齐全", not miss_a, f"missing={miss_a}, count={12 - len(miss_a)}/12")

    if rubric:
        miss = [t for t in thresholds + ["是 / 否", "Blocking Criteria", "训练", "改写"] if t not in rubric]
        check("rubric 关键阈值/二元判据/授权口径齐全", not miss, f"missing={miss}")
        groups = {"V": 12, "F": 9, "Q": 8, "A": 6, "D": 6}
        counts = {g: len(re.findall(rf"^\| {g}\d\d \|", rubric, re.M)) for g in groups}
        check("rubric 41 条判据齐全 (12/9/8/6/6)", sum(counts.values()) == 41 and counts == groups,
              f"counts={counts}, total={sum(counts.values())}")
        sec7 = rubric.split("## 7.")[1].split("## 8.")[0] if "## 7." in rubric else ""
        plat_rows = re.findall(r"^\| ([1-5]) \|", sec7, re.M)
        check("rubric §7 平台 5 条验收标准逐条对应表完整", plat_rows == ["1", "2", "3", "4", "5"],
              f"platform_rows={plat_rows}")
        check("rubric §6 Blocking 声明 38 条", "38 条" in rubric, f"count_mentions={rubric.count('38 条')}")

        # 交叉一致性：rubric 内的示例数值必须与真值一致
        deg = Counter()
        for r in spec_rt.values():
            deg[r["from"]] += 1
            deg[r["to"]] += 1
        s12_claim = re.search(r"S12\s*=\s*(\d+)", rubric)
        s12_actual = deg["S12"]
        check("rubric Q06 中 S12 连接数示例与真值一致", s12_claim is not None and int(s12_claim.group(1)) == s12_actual,
              f"rubric_claim={s12_claim.group(1) if s12_claim else 'NONE'}, actual_degree={s12_actual}, routes={[r['id'] for r in spec_rt.values() if 'S12' in (r['from'], r['to'])]}")
        sec4_claim = re.search(r"SPEC §4 的?\s*(\d+)\s*项文件清单|SPEC §4 清单为\s*(\d+)\s*项", rubric)
        sec4_n = int(sec4_claim.group(1) or sec4_claim.group(2)) if sec4_claim else None
        check("rubric §7 平台1 中 SPEC §4 清单项数与真值一致", sec4_n == len(declared),
              f"rubric_claim={sec4_n}, spec_declared={len(declared)}")

    if source:
        src_files = ["README.md", "SPEC.md", "brief/原始需求.md", "inputs/路网.svg", "inputs/站点路线.json",
                     "inputs/素材说明.md", "reference/index.html", "reference/README.md", "rubric/验收rubric.md", "evidence/"]
        miss_src = [f for f in src_files if f not in source]
        check("SOURCE.md 逐文件/证据目录覆盖", not miss_src, f"missing={miss_src}, covered={len(src_files) - len(miss_src)}/{len(src_files)}")
        miss_lic = [t for t in ["CC0-1.0", "训练", "改写", "原创", "无第三方素材", "个人隐私"] if t not in source]
        check("SOURCE.md CC0-1.0 与训练/改写授权声明齐全", not miss_lic, f"missing={miss_lic}")

    print(f"=== SUMMARY: PASS={PASS}, FAIL={FAIL} ===")
    return 1 if FAIL else 0


if __name__ == "__main__":
    sys.exit(main())
