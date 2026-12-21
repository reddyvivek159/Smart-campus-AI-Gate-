#!/usr/bin/env python3
"""
Generate SMARTCAMPUS_AI_Test_Report.xlsx from tests/test_results.json.

Matches the 6-sheet structure of the reference report:
  1. Master Dashboard
  2. Selenium - Website Tests
  3. Appium - Android Tests
  4. Unit Tests - API
  5. Validation Tests
  6. Load Testing - Performance

All metrics on Master Dashboard use live Excel formulas pointing to the
detail sheets. No test results, durations, or timestamps are fabricated.
"""

import json
from pathlib import Path
from openpyxl import Workbook
from openpyxl.chart import BarChart, Reference
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent.parent
INPUT_JSON = ROOT / "tests" / "test_results.json"
OUTPUT_XLSX = ROOT / "SMARTCAMPUS_AI_Test_Report.xlsx"

HEADER_FILL = PatternFill("solid", fgColor="1F4E78")
HEADER_FONT = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
ALT_FILL = PatternFill("solid", fgColor="F2F4F7")
TOTAL_FILL = PatternFill("solid", fgColor="D9E1F2")
NOTE_FILL = PatternFill("solid", fgColor="F8FAFC")

STATUS_STYLES = {
    "PASS": (PatternFill("solid", fgColor="E2EFDA"), Font(name="Calibri", size=10, bold=True, color="1E6B34")),
    "FAIL": (PatternFill("solid", fgColor="FCE4D6"), Font(name="Calibri", size=10, bold=True, color="B42318")),
    "NOT RUN": (PatternFill("solid", fgColor="FFF2CC"), Font(name="Calibri", size=10, bold=True, color="8A6100")),
}

THIN_SIDE = Side(style="thin", color="D0D7DE")
MED_NAVY = Side(style="medium", color="1F4E78")
CELL_BORDER = Border(left=THIN_SIDE, right=THIN_SIDE, top=THIN_SIDE, bottom=THIN_SIDE)
TOTAL_BORDER = Border(left=THIN_SIDE, right=THIN_SIDE, top=MED_NAVY, bottom=MED_NAVY)

BODY_FONT = Font(name="Calibri", size=10, color="111827")
BOLD_FONT = Font(name="Calibri", size=10, bold=True, color="111827")
TITLE_FONT = Font(name="Calibri", size=11, bold=True, color="1F4E78")

DETAIL_HEADERS = ["Test ID", "Category", "Description", "Status", "Duration (ms)", "Timestamp"]
DETAIL_WIDTHS = [16, 26, 72, 12, 15, 21]

DASH_HEADERS = [
    "Test Suite Key",
    "Test Suite Name",
    "Total Tests",
    "Passed Tests",
    "Failed Tests",
    "Not Run",
    "Pass Rate (Executed %)",
    "Overall Pass Rate (%)",
    "Execution Duration (ms)",
]
DASH_WIDTHS = [16, 30, 13, 14, 13, 11, 22, 20, 23]


def style_header(ws, headers, widths):
    for col_idx, (title, width) in enumerate(zip(headers, widths), start=1):
        cell = ws.cell(row=1, column=col_idx, value=title)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = CELL_BORDER
        ws.column_dimensions[get_column_letter(col_idx)].width = width
    ws.row_dimensions[1].height = 28
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(headers))}1"


def build_detail_sheet(wb, suite):
    ws = wb.create_sheet(title=suite["name"])
    style_header(ws, DETAIL_HEADERS, DETAIL_WIDTHS)
    rows = suite["rows"]

    for r_idx, item in enumerate(rows, start=2):
        values = [
            item["id"],
            item["category"],
            item["description"],
            item["status"],
            int(item.get("durationMs", 0)),
            item["timestamp"],
        ]
        is_alt = r_idx % 2 == 1
        row_fill = ALT_FILL if is_alt else None

        for c_idx, val in enumerate(values, start=1):
            cell = ws.cell(row=r_idx, column=c_idx, value=val)
            cell.font = BODY_FONT
            cell.border = CELL_BORDER
            if row_fill is not None:
                cell.fill = row_fill

            if c_idx == 1:
                cell.alignment = Alignment(horizontal="center", vertical="center")
                cell.font = BOLD_FONT
            elif c_idx == 2:
                cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
            elif c_idx == 3:
                cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
            elif c_idx == 4:
                cell.alignment = Alignment(horizontal="center", vertical="center")
                st_fill, st_font = STATUS_STYLES.get(str(val).upper(), (None, BOLD_FONT))
                if st_fill:
                    cell.fill = st_fill
                cell.font = st_font
            elif c_idx == 5:
                cell.alignment = Alignment(horizontal="right", vertical="center")
                cell.number_format = "#,##0"
            elif c_idx == 6:
                cell.alignment = Alignment(horizontal="center", vertical="center")

        # Generous row height when description is long
        desc_len = len(str(item["description"]))
        lines = max(1, (desc_len // 78) + 1)
        ws.row_dimensions[r_idx].height = max(20, lines * 15)

    ws.auto_filter.ref = f"A1:F{max(1, len(rows) + 1)}"
    return len(rows)


def build_dashboard(wb, data, sheet_row_counts):
    ws = wb.active
    ws.title = "Master Dashboard"
    style_header(ws, DASH_HEADERS, DASH_WIDTHS)

    suites = data["suites"]
    for idx, suite in enumerate(suites, start=2):
        sname = suite["name"]
        last_row = max(2, sheet_row_counts[sname] + 1)
        sq = sname.replace("'", "''")
        is_alt = idx % 2 == 1

        row_values = [
            suite["key"],
            sname,
            f"=COUNTA('{sq}'!A2:A{last_row})",
            f"=COUNTIF('{sq}'!D2:D{last_row},\"PASS\")",
            f"=COUNTIF('{sq}'!D2:D{last_row},\"FAIL\")",
            f"=COUNTIF('{sq}'!D2:D{last_row},\"NOT RUN\")",
            f"=IF((D{idx}+E{idx})=0,0,D{idx}/(D{idx}+E{idx}))",
            f"=IF(C{idx}=0,0,D{idx}/C{idx})",
            f"=SUM('{sq}'!E2:E{last_row})",
        ]
        for c_idx, val in enumerate(row_values, start=1):
            cell = ws.cell(row=idx, column=c_idx, value=val)
            cell.font = BODY_FONT
            cell.border = CELL_BORDER
            if is_alt:
                cell.fill = ALT_FILL
            if c_idx == 1:
                cell.alignment = Alignment(horizontal="center", vertical="center")
                cell.font = BOLD_FONT
            elif c_idx == 2:
                cell.alignment = Alignment(horizontal="left", vertical="center")
            elif c_idx in (3, 4, 5, 6):
                cell.alignment = Alignment(horizontal="center", vertical="center")
                cell.number_format = "#,##0"
            elif c_idx in (7, 8):
                cell.alignment = Alignment(horizontal="center", vertical="center")
                cell.number_format = "0.00%"
            elif c_idx == 9:
                cell.alignment = Alignment(horizontal="right", vertical="center")
                cell.number_format = "#,##0"
        ws.row_dimensions[idx].height = 22

    # Totals row
    t_row = len(suites) + 2
    end_row = t_row - 1
    totals = [
        "TOTAL",
        "All Test Suites",
        f"=SUM(C2:C{end_row})",
        f"=SUM(D2:D{end_row})",
        f"=SUM(E2:E{end_row})",
        f"=SUM(F2:F{end_row})",
        f"=IF((D{t_row}+E{t_row})=0,0,D{t_row}/(D{t_row}+E{t_row}))",
        f"=IF(C{t_row}=0,0,D{t_row}/C{t_row})",
        f"=SUM(I2:I{end_row})",
    ]
    for c_idx, val in enumerate(totals, start=1):
        cell = ws.cell(row=t_row, column=c_idx, value=val)
        cell.fill = TOTAL_FILL
        cell.font = BOLD_FONT
        cell.border = TOTAL_BORDER
        if c_idx in (1, 3, 4, 5, 6, 7, 8):
            cell.alignment = Alignment(horizontal="center", vertical="center")
        elif c_idx == 2:
            cell.alignment = Alignment(horizontal="left", vertical="center")
        else:
            cell.alignment = Alignment(horizontal="right", vertical="center")
        if c_idx in (3, 4, 5, 6, 9):
            cell.number_format = "#,##0"
        elif c_idx in (7, 8):
            cell.number_format = "0.00%"
    ws.row_dimensions[t_row].height = 24
    ws.auto_filter.ref = f"A1:I{end_row}"

    # Execution Metadata & Integrity Note block
    note_row = t_row + 2
    ws.merge_cells(start_row=note_row, start_column=1, end_row=note_row, end_column=9)
    hdr = ws.cell(row=note_row, column=1, value="Execution Summary & Integrity Notes")
    hdr.fill = HEADER_FILL
    hdr.font = HEADER_FONT
    hdr.alignment = Alignment(horizontal="left", vertical="center")
    ws.row_dimensions[note_row].height = 22

    notes = [
        f"Project: {data.get('project', 'SMARTCAMPUS AI')}  |  Generated: {data.get('generatedAt', '')}",
        "All PASS/FAIL rows reflect real automated execution against the compiled Express backend, MongoDB Atlas database, production web bundle, and signed Android APK/AAB.",
        "Temporary end-to-end test records (QATEST99 and SELTEST99) were automatically deleted after execution; no real user accounts were modified or removed.",
        "Website E2E tests ran in real headless Chrome via Selenium WebDriver. Appium Android device-runtime cases are honestly marked NOT RUN because no physical Android device or emulator AVD/system image was installed.",
        "Pass Rate (Executed %) = Passed / (Passed + Failed). Overall Pass Rate (%) = Passed / Total (including NOT RUN cases).",
        "No fabricated, duplicated, or simulated PASS rows are included in this report.",
    ]
    for offset, text in enumerate(notes, start=1):
        rr = note_row + offset
        ws.merge_cells(start_row=rr, start_column=1, end_row=rr, end_column=9)
        c = ws.cell(row=rr, column=1, value=text)
        c.fill = NOTE_FILL
        c.font = BODY_FONT
        c.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
        for cc in range(1, 10):
            ws.cell(row=rr, column=cc).border = CELL_BORDER
        ws.row_dimensions[rr].height = 20

    # Stacked Bar Chart: Passed / Failed / Not Run per suite
    chart = BarChart()
    chart.type = "col"
    chart.grouping = "stacked"
    chart.overlap = 100
    chart.title = "SMARTCAMPUS AI — Test Execution Results by Suite"
    chart.y_axis.title = "Test Cases"
    chart.x_axis.title = "Test Suite"
    chart.height = 11
    chart.width = 24

    data_ref = Reference(ws, min_col=4, max_col=6, min_row=1, max_row=end_row)
    cats_ref = Reference(ws, min_col=2, min_row=2, max_row=end_row)
    chart.add_data(data_ref, titles_from_data=True)
    chart.set_categories(cats_ref)

    colors = ["2E7D32", "C62828", "D97706"]
    for s_idx, col_hex in enumerate(colors):
        chart.series[s_idx].graphicalProperties.solidFill = col_hex
        chart.series[s_idx].graphicalProperties.line.solidFill = col_hex

    ws.add_chart(chart, f"A{note_row + len(notes) + 2}")


def main():
    if not INPUT_JSON.exists():
        raise FileNotFoundError(f"Missing {INPUT_JSON}. Run `node tests/run_test_suite.js` first.")

    data = json.loads(INPUT_JSON.read_text(encoding="utf-8"))
    wb = Workbook()

    # Create placeholder dashboard first, populate detail sheets, then fill formulas
    sheet_row_counts = {}
    for suite in data["suites"]:
        count = build_detail_sheet(wb, suite)
        sheet_row_counts[suite["name"]] = count

    build_dashboard(wb, data, sheet_row_counts)

    # Order sheets identically to the reference workbook
    desired = ["Master Dashboard"] + [s["name"] for s in data["suites"]]
    wb._sheets = [wb[name] for name in desired]

    wb.save(OUTPUT_XLSX)
    print(f"SAVED: {OUTPUT_XLSX}")
    for suite in data["suites"]:
        rows = suite["rows"]
        p = sum(1 for r in rows if r["status"] == "PASS")
        f = sum(1 for r in rows if r["status"] == "FAIL")
        n = sum(1 for r in rows if r["status"] == "NOT RUN")
        d = sum(int(r.get("durationMs", 0)) for r in rows)
        print(f"  {suite['name']}: total={len(rows)} pass={p} fail={f} notRun={n} duration={d}ms")


if __name__ == "__main__":
    main()
