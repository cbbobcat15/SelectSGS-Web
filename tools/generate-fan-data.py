#!/usr/bin/env python3
"""Build cf-fan-data.js / fl-fan-data.js from the CF and FL technical PDFs.

Usage: python3 -I tools/generate-fan-data.py CF_TECH.pdf cf-fan-data.js CF
       python3 -I tools/generate-fan-data.py FL_TECH.pdf fl-fan-data.js FL

Two tables are transcribed (page 5 and pages 8-33 of the technical data):
  * Internal Air Pressure Drop (inches w.g. by tube, rows deep, FPI and face velocity)
  * Fan Performance by Total Static Pressure (RPM and bhp for each face velocity / CFM row). The bhp and CFM
    printed are for the whole unit (all fans); RPM is per fan. Blank cells in the printed table are kept as null.
"""
import json, re, sys
import pdfplumber

TSP_COLUMNS = [0.25, 0.38, 0.50, 0.75, 1.0, 1.25, 1.50, 1.75, 2.0, 2.25, 2.50]
MODEL_PATTERN = re.compile(r"\b([1-4][A-H]-\d{2,3})\b")


def internal_pressure_drop(text):
    """Return {tube: {rows: {fpi: {faceVelocity: inchesWg}}}} from the 'Internal Air Pressure Drop' table."""
    section = text[text.index("Internal Air Pressure Drop"):]
    lines = [line for line in section.splitlines() if re.search(r"\.\d\d", line)]
    # Column order per row: 450 (3,4,6) 500 (3,4,6) 600 (3,4,6) 700 (3,4) 800 (3,4); the 1" tube has no 6 FPI columns.
    layout_d = [(450, 3), (450, 4), (450, 6), (500, 3), (500, 4), (500, 6), (600, 3), (600, 4), (600, 6), (700, 3), (700, 4), (800, 3), (800, 4)]
    layout_e = [(450, 3), (450, 4), (500, 3), (500, 4), (600, 3), (600, 4), (700, 3), (700, 4), (800, 3), (800, 4)]
    data = {"3/4": {}, "1": {}}
    d_rows = iter([4, 6, 8, 10, 12])
    e_rows = iter([6, 8, 10])
    for line in lines:
        values = [float(v) for v in re.findall(r"(?<![\d])\.\d\d", line)]
        if len(values) == len(layout_d):
            tube, rows, layout = "3/4", next(d_rows), layout_d
        elif len(values) == len(layout_e):
            tube, rows, layout = "1", next(e_rows), layout_e
        else:
            raise SystemExit(f"Unexpected pressure drop row: {line!r}")
        table = data[tube].setdefault(str(rows), {})
        for (velocity, fpi), value in zip(layout, values):
            table.setdefault(str(fpi), {})[str(velocity)] = value
    assert len(data["3/4"]) == 5 and len(data["1"]) == 3, data.keys()
    return data


def fan_table(page, label=""):
    """Parse one fan performance table.

    The printed table also lists an alternate fan wheel (a different model letter) for the high-pressure / low-airflow
    corner. That region is separated from the standard wheel by a stepped line; only the standard wheel cells are kept.
    """
    words = page.extract_words()
    header_y = next(w["top"] for w in words if w["text"] == "Fan" and w["top"] > 100)
    tsp_words = sorted((w for w in words if re.fullmatch(r'\d\.\d+"', w["text"]) and abs(w["top"] - header_y - 12) < 6),
                       key=lambda w: w["x0"])
    assert [float(w["text"].rstrip('"')) for w in tsp_words] == TSP_COLUMNS, [w["text"] for w in tsp_words]
    rpm_words = sorted((w for w in words if w["text"] == "RPM" and abs(w["top"] - header_y - 26) < 8), key=lambda w: w["x0"])
    assert len(rpm_words) == len(TSP_COLUMNS), len(rpm_words)
    rpm_x = [(w["x0"] + w["x1"]) / 2 for w in rpm_words]
    # Column cell edges (RPM|bhp pairs), taken from the grid lines in the header row.
    edges = sorted({round(l["x0"]) for l in page.lines
                    if abs(l["x0"] - l["x1"]) < 1 and l.get("linewidth") == 1.0 and header_y + 30 < l["top"] < header_y + 45})
    # Alternate-wheel boundary: 0.5pt vertical lines inside the data rows.
    boundaries = [l for l in page.lines
                  if abs(l["x0"] - l["x1"]) < 1 and l.get("linewidth") == 0.5 and header_y + 30 < l["top"] < header_y + 170
                  and l["bottom"] - l["top"] < 20]
    rows = {}
    for w in words:
        if header_y + 30 < w["top"] < header_y + 170 and re.fullmatch(r"\d+\.?\d*|[A-H]", w["text"]):
            rows.setdefault(round(w["top"] / 4), []).append(w)
    table = []
    notes = []
    for key in sorted(rows):
        line = sorted(rows[key], key=lambda w: w["x0"])
        velocity_word = next((w for w in line if w["x0"] < 90 and re.fullmatch(r"[4-8]\d0", w["text"])), None)
        if velocity_word is None:
            continue
        top, bottom = velocity_word["top"] - 3, velocity_word["bottom"] + 3
        row_notes = []
        first_pair_x = rpm_x[0] - 10
        cfm_words = [w for w in line if w["x0"] > velocity_word["x1"] and w["x1"] < first_pair_x]
        cfm_text = "".join(w["text"] for w in cfm_words)
        if cfm_text:
            cfm = int(cfm_text)
        else:
            # The printed CFM is missing on a few rows; airflow is proportional to face velocity.
            first_cfm = table[0]["cfm"] / table[0]["faceVelocity"] if table else None
            cfm = int(round(first_cfm * int(velocity_word["text"]), -2)) if first_cfm else None
            row_notes.append(f"CFM not printed, derived as {cfm}")
        tokens = [w for w in line if w["x1"] >= first_pair_x and w["x0"] > velocity_word["x1"] and not re.fullmatch(r"[A-H]", w["text"])]
        alternate = next((w["text"] for w in line if w["x0"] >= 540 and re.fullmatch(r"[A-H]", w["text"])), None)
        velocity = int(velocity_word["text"])
        # Pair up tokens: an RPM (integer) followed by a bhp (decimal). A cell missing one half is dropped.
        cells = [None] * len(TSP_COLUMNS)
        pairs = []
        i = 0
        while i < len(tokens):
            rpm, bhp = tokens[i]["text"], tokens[i + 1]["text"] if i + 1 < len(tokens) else ""
            if "." not in rpm and bhp and "." in bhp:
                pairs.append((tokens[i], tokens[i + 1], int(rpm), float(bhp), bhp.endswith(".")))
                i += 2
            else:
                row_notes.append(f"unpaired value {rpm!r} skipped")
                i += 1
        for rpm_word, bhp_word, rpm, bhp, truncated in pairs:
            x = (rpm_word["x0"] + rpm_word["x1"]) / 2
            column = min(range(len(TSP_COLUMNS)), key=lambda c: abs(rpm_x[c] - x))
            if cells[column]:
                row_notes.append(f"two values in column {TSP_COLUMNS[column]}")
            if truncated:
                row_notes.append(f"{TSP_COLUMNS[column]}\" bhp printed as {bhp_word['text']!r}, read as {bhp:g}")
            cells[column] = [rpm, bhp]
        # Cells to the right of this row's boundary segment belong to the alternate wheel.
        row_boundary = [l["x0"] for l in boundaries if l["top"] >= top - 2 and l["bottom"] <= bottom + 2]
        if row_boundary:
            limit = min(row_boundary)
            for column, cell in enumerate(cells):
                if cell and rpm_x[column] >= limit - 3:
                    cells[column] = None
        # A leading digit dropped by the print (e.g. 118 for 718) is restored when the neighbours make it unambiguous.
        for index in range(1, len(TSP_COLUMNS)):
            if cells[index] and cells[index - 1] and cells[index][0] < cells[index - 1][0] - 40 and cells[index][0] + 600 > cells[index - 1][0]:
                row_notes.append(f"{TSP_COLUMNS[index]}\" RPM printed as {cells[index][0]}, read as {cells[index][0] + 600}")
                cells[index][0] += 600
        for message in row_notes:
            notes.append(f"{velocity} FPM: {message}")
        entry = {"faceVelocity": velocity, "cfm": cfm, "cells": cells}
        table.append(entry)
    assert len(table) >= 6, (label, len(table))
    for message in notes:
        print(f"  note {label} {message}")
    # Consistency checks on the transcription: RPM and bhp rise with static pressure and with airflow.
    for entry in table:
        values = [c for c in entry["cells"] if c]
        for before, after in zip(values, values[1:]):
            if after[0] < before[0] or after[1] < before[1]:
                print(f"  CHECK {label} {entry['faceVelocity']} FPM across: {before} then {after}")
    for index in range(len(TSP_COLUMNS)):
        column = [(e["faceVelocity"], e["cells"][index]) for e in table if e["cells"][index]]
        for (v1, c1), (v2, c2) in zip(column, column[1:]):
            if c2[0] < c1[0] or c2[1] < c1[1]:
                print(f"  CHECK {label} column {TSP_COLUMNS[index]}\": {v1} FPM {c1} then {v2} FPM {c2}")
    return table


def main(pdf_path, out_path, product):
    pdf = pdfplumber.open(pdf_path)
    data = {"totalStaticPressures": TSP_COLUMNS, "fanTables": {}}
    data["internalPressureDrop"] = internal_pressure_drop(pdf.pages[4].extract_text())
    # Frost / wet adders from the footnote under the pressure drop table.
    data["frostedCoilFactor"] = 1.25
    data["wetCoilFactor"] = 1.10
    for number, page in enumerate(pdf.pages, start=1):
        text = page.extract_text() or ""
        if "Fan Performance Total Static" not in text:
            continue
        title = next(line for line in text.splitlines() if re.match(r"Models?\s+[1-4][A-H]-", line))
        models = MODEL_PATTERN.findall(title.split("Alternate")[0])
        table = fan_table(page, f"p{number} {'/'.join(models)}")
        for model in models:
            data["fanTables"][model] = table
        print(f"page {number}: {models} {len(table)} rows")
    with open(out_path, "w") as handle:
        handle.write(f"// {product} internal air pressure drop and fan performance (RPM / bhp by total static pressure), transcribed from the {product} technical data.\n")
        handle.write(f"window.selectSgs{product.capitalize()}FanData = {json.dumps(data, separators=(',', ':'))};\n")
    print(len(data["fanTables"]), "models")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3])
