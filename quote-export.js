(function () {
    const encoder = new TextEncoder();
    const crcTable = Array.from({ length: 256 }, (_, value) => {
        let crc = value;
        for (let bit = 0; bit < 8; bit++) {
            crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
        }
        return crc >>> 0;
    });

    const spreadsheetNamespace = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";

    function parseXml(xml, errorMessage) {
        const document = new DOMParser().parseFromString(xml, "application/xml");
        if (document.getElementsByTagName("parsererror").length) {
            throw new Error(errorMessage);
        }
        return document;
    }

    function parseWorksheet(xml) {
        return parseXml(xml, "The quote template contains invalid worksheet XML.");
    }

    function serializeXml(document) {
        return new XMLSerializer().serializeToString(document);
    }

    function getSheetData(sheet) {
        const sheetData = sheet.getElementsByTagNameNS(spreadsheetNamespace, "sheetData")[0];
        if (!sheetData) throw new Error("The quote template worksheet is missing its data section.");
        return sheetData;
    }

    function getRow(sheetData, rowNumber) {
        return Array.from(sheetData.getElementsByTagNameNS(spreadsheetNamespace, "row"))
            .find(row => Number(row.getAttribute("r")) === rowNumber);
    }

    function insertRow(sheetData, row) {
        const rowNumber = Number(row.getAttribute("r"));
        const nextRow = Array.from(sheetData.getElementsByTagNameNS(spreadsheetNamespace, "row"))
            .find(existing => Number(existing.getAttribute("r")) > rowNumber);
        sheetData.insertBefore(row, nextRow ?? null);
    }

    function findCell(row, reference) {
        return Array.from(row.getElementsByTagNameNS(spreadsheetNamespace, "c"))
            .find(cell => cell.getAttribute("r") === reference);
    }

    function getColumnNumber(reference) {
        return reference.match(/[A-Z]+/)[0].split("").reduce((number, character) =>
            number * 26 + character.charCodeAt(0) - 64, 0
        );
    }

    function ensureCell(sheetData, rowNumber, reference) {
        const row = getRow(sheetData, rowNumber);
        const existingCell = row && findCell(row, reference);
        if (existingCell) return existingCell;
        if (!row) throw new Error(`The quote template is missing row ${rowNumber}.`);

        const column = reference.match(/[A-Z]+/)[0];
        const styleRow = getRow(sheetData, column === "B" ? 12 : 13);
        const styleCell = styleRow && findCell(styleRow, `${column}${column === "B" ? 12 : 13}`);
        if (!styleCell) throw new Error(`The quote template is missing a formatted ${column} line-item cell.`);

        const cell = styleCell.cloneNode(true);
        cell.setAttribute("r", reference);
        const nextCell = Array.from(row.getElementsByTagNameNS(spreadsheetNamespace, "c"))
            .find(existing => getColumnNumber(existing.getAttribute("r")) > getColumnNumber(reference));
        row.insertBefore(cell, nextCell ?? null);
        return cell;
    }

    function writeCell(cell, value) {
        while (cell.firstChild) cell.removeChild(cell.firstChild);
        if (typeof value === "number" && Number.isFinite(value)) {
            cell.removeAttribute("t");
            const numericValue = cell.ownerDocument.createElementNS(spreadsheetNamespace, "v");
            numericValue.textContent = String(value);
            cell.appendChild(numericValue);
            return;
        }

        cell.setAttribute("t", "inlineStr");
        const inlineString = cell.ownerDocument.createElementNS(spreadsheetNamespace, "is");
        const text = cell.ownerDocument.createElementNS(spreadsheetNamespace, "t");
        text.setAttributeNS("http://www.w3.org/XML/1998/namespace", "xml:space", "preserve");
        text.textContent = String(value ?? "");
        inlineString.appendChild(text);
        cell.appendChild(inlineString);
    }

    function setCellValue(sheetData, rowNumber, reference, value) {
        const row = getRow(sheetData, rowNumber);
        const cell = row && findCell(row, reference);
        if (!cell) throw new Error(`The quote template is missing cell ${reference}.`);
        writeCell(cell, value);
    }

    function findRelationship(document, relationshipId, namespace) {
        return Array.from(document.getElementsByTagNameNS(namespace, "Relationship"))
            .find(relationship => relationship.getAttribute("Id") === relationshipId);
    }

    function resolvePartPath(sourcePart, target) {
        const parts = sourcePart.split("/").slice(0, -1);
        for (const part of target.split("/")) {
            if (!part || part === ".") continue;
            if (part === "..") parts.pop();
            else parts.push(part);
        }
        return parts.join("/");
    }

    function makeRelativePartPath(sourcePart, targetPart) {
        const source = sourcePart.split("/").slice(0, -1);
        const target = targetPart.split("/");
        while (source.length && target.length && source[0] === target[0]) {
            source.shift();
            target.shift();
        }
        return [...source.map(() => ".."), ...target].join("/");
    }

    function getRelationshipsPath(partPath) {
        const separator = partPath.lastIndexOf("/");
        return `${partPath.slice(0, separator)}/_rels/${partPath.slice(separator + 1)}.rels`;
    }

    function cloneZipEntry(entry, name) {
        return { ...entry, name, compressed: entry.compressed.slice() };
    }

    function addContentTypeOverride(document, partName, contentType) {
        const contentTypesNamespace = "http://schemas.openxmlformats.org/package/2006/content-types";
        const overrides = Array.from(document.getElementsByTagNameNS(contentTypesNamespace, "Override"));
        if (overrides.some(override => override.getAttribute("PartName") === partName)) return;
        const override = document.createElementNS(contentTypesNamespace, "Override");
        override.setAttribute("PartName", partName);
        override.setAttribute("ContentType", contentType);
        document.documentElement.appendChild(override);
    }

    async function updateWorkbookProperties(files, sheetNames) {
        const appProperties = files.find(file => file.name === "docProps/app.xml");
        if (!appProperties) return;

        const properties = parseXml(
            await readZipEntryText(appProperties),
            "The quote template contains invalid application properties XML."
        );
        const propertiesNamespace = "http://schemas.openxmlformats.org/officeDocument/2006/extended-properties";
        const vectorNamespace = "http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes";
        const titles = properties.getElementsByTagNameNS(propertiesNamespace, "TitlesOfParts")[0]
            ?.getElementsByTagNameNS(vectorNamespace, "vector")[0];
        if (titles) {
            while (titles.firstChild) titles.removeChild(titles.firstChild);
            titles.setAttribute("size", String(sheetNames.length));
            for (const name of sheetNames) {
                const title = properties.createElementNS(vectorNamespace, "vt:lpstr");
                title.textContent = name;
                titles.appendChild(title);
            }
        }

        const headingPairs = properties.getElementsByTagNameNS(propertiesNamespace, "HeadingPairs")[0]
            ?.getElementsByTagNameNS(vectorNamespace, "vector")[0];
        const worksheetCount = headingPairs?.getElementsByTagNameNS(vectorNamespace, "i4")[0];
        if (worksheetCount) worksheetCount.textContent = String(sheetNames.length);

        replaceZipEntryText(appProperties, serializeXml(properties));
    }

    function getNextPartNumber(files, directory, prefix, extension) {
        const expression = new RegExp(`^${directory}/${prefix}(\\d+)\\.${extension}$`);
        return files.reduce((max, file) => {
            const match = file.name.match(expression);
            return match ? Math.max(max, Number(match[1])) : max;
        }, 0) + 1;
    }

    async function cloneWorksheetRelationships(files, sourceSheetPath, targetSheetPath, contentTypes) {
        const sourceRelationshipsPath = getRelationshipsPath(sourceSheetPath);
        const sourceRelationships = files.find(file => file.name === sourceRelationshipsPath);
        if (!sourceRelationships) return;

        const relationshipNamespace = "http://schemas.openxmlformats.org/package/2006/relationships";
        const relationships = parseXml(
            await readZipEntryText(sourceRelationships),
            "The quote template contains invalid worksheet relationship XML."
        );
        const drawingRelationship = Array.from(relationships.getElementsByTagNameNS(relationshipNamespace, "Relationship"))
            .find(relationship => relationship.getAttribute("Type").endsWith("/drawing"));
        if (drawingRelationship) {
            const sourceDrawingPath = resolvePartPath(sourceSheetPath, drawingRelationship.getAttribute("Target"));
            const sourceDrawing = files.find(file => file.name === sourceDrawingPath);
            if (sourceDrawing) {
                const drawingNumber = getNextPartNumber(files, "xl/drawings", "drawing", "xml");
                const targetDrawingPath = `xl/drawings/drawing${drawingNumber}.xml`;
                files.push(cloneZipEntry(sourceDrawing, targetDrawingPath));
                drawingRelationship.setAttribute("Target", makeRelativePartPath(targetSheetPath, targetDrawingPath));

                const sourceDrawingRelationshipsPath = getRelationshipsPath(sourceDrawingPath);
                const sourceDrawingRelationships = files.find(file => file.name === sourceDrawingRelationshipsPath);
                if (sourceDrawingRelationships) {
                    files.push(cloneZipEntry(
                        sourceDrawingRelationships,
                        getRelationshipsPath(targetDrawingPath)
                    ));
                }

                const sourceDrawingType = Array.from(contentTypes.getElementsByTagNameNS(
                    "http://schemas.openxmlformats.org/package/2006/content-types", "Override"
                )).find(override => override.getAttribute("PartName") === `/${sourceDrawingPath}`);
                if (sourceDrawingType) {
                    addContentTypeOverride(contentTypes, `/${targetDrawingPath}`, sourceDrawingType.getAttribute("ContentType"));
                }
            }
        }

        const targetRelationships = cloneZipEntry(sourceRelationships, getRelationshipsPath(targetSheetPath));
        replaceZipEntryText(targetRelationships, serializeXml(relationships));
        files.push(targetRelationships);
    }

    // Pricing-table banding: white row, then blue row, alternating by line position.
    // Style ids are fixed (not copied from template rows, which get overwritten as lines are added):
    // blue 8/9/20/21/22/23, white 4/19/25/28/29/32/39.
    // ---------------------------------------------------------------------------------------------------------------
    // Quote Page
    // The header (logo, customer block, column headings) comes from the template; everything from row 11 down is generated:
    // line items with their descriptions and options, per-line totals, carried-forward rows between printed pages, and the closing
    // block (lead time, grand total, terms). Page breaks, repeated headings and the footer are written into the worksheet so
    // the quote prints cleanly on as many pages as it needs.
    // ---------------------------------------------------------------------------------------------------------------
    const quoteColumns = "ABCDEFGHIJKL".split("");
    const leadTimes = "10-12 weeks,12-14 weeks,14-16 weeks,16-18 weeks,18-20 weeks,20-22 weeks";
    // Row heights in points. The page budgets leave a safety margin under what Letter paper holds at the fitted scale.
    const quoteRowHeights = { unit: 18, sub: 14, option: 15, lineTotal: 16, carry: 18 };
    const quotePageBudgets = { firstBudget: 700, nextBudget: 860, carryHeight: 18, closingHeight: 190 };
    const paperTerms = [
        "Quoted price is good for 30 days from today's date; freight and taxes not included.",
        "All Prices FOB Dixon, IL.",
        "If you have any questions, please contact your SGS Refrigeration Sales Representative.",
        "Please address Purchase Orders to SPX Cooling Tech, LLC: 827 W. Progress Drive, Dixon IL 61021"
    ];

    function formatQuoteDate(date) {
        return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    }

    // Adds the number formats, fonts, fills, borders and cell formats the new layout needs to the template's styles and returns
    // the ids of the cell formats by name. The template's own formats keep their ids.
    function appendCollection(xml, tag, items) {
        const opening = new RegExp(`<${tag} count="(\\d+)"([^>]*)>`);
        const match = xml.match(opening);
        if (!match) throw new Error(`The quote template styles are missing <${tag}>.`);
        const first = Number(match[1]);
        const updated = xml
            .replace(opening, () => `<${tag} count="${first + items.length}"${match[2]}>`)
            .replace(`</${tag}>`, () => `${items.join("")}</${tag}>`);
        return { xml: updated, first };
    }

    function buildQuoteStyles(stylesXml) {
        let xml = stylesXml;
        const grey = "FF5A6B7B";
        const brand = "FF004F9F";
        const font = ({ bold, italic, size = 10, color }) =>
            `<font>${bold ? "<b/>" : ""}${italic ? "<i/>" : ""}<sz val="${size}"/>${color ? `<color rgb="${color}"/>` : ""}<name val="Arial"/><family val="2"/></font>`;
        const fill = rgb => `<fill><patternFill patternType="solid"><fgColor rgb="${rgb}"/><bgColor indexed="64"/></patternFill></fill>`;
        const edge = (side, style, rgb) => {
            const parts = { top: "", bottom: "" };
            parts[side] = ` style="${style}"`;
            return `<border><left/><right/><top${parts.top}>${side === "top" ? `<color rgb="${rgb}"/>` : ""}</top><bottom${parts.bottom}>${side === "bottom" ? `<color rgb="${rgb}"/>` : ""}</bottom><diagonal/></border>`;
        };

        xml = appendCollection(xml, "numFmts", [
            '<numFmt numFmtId="166" formatCode="&quot;$&quot;#,##0;\\-&quot;$&quot;#,##0;&quot;Included&quot;"/>'
        ]).xml;
        const fonts = appendCollection(xml, "fonts", [
            font({ color: grey }),                         // +0 grey 10
            font({ size: 9, color: grey }),                // +1 grey 9
            font({ bold: true, size: 12, color: brand }),  // +2 brand 12 bold
            font({ bold: true, size: 14, color: brand }),  // +3 brand 14 bold
            font({ italic: true, size: 9, color: grey }),  // +4 grey 9 italic
            font({ bold: true, size: 10, color: brand })   // +5 brand 10 bold
        ]);
        xml = fonts.xml;
        const fontId = fonts.first;
        const fills = appendCollection(xml, "fills", [fill("FFF3F6F9"), fill("FFE8F1FB")]);
        xml = fills.xml;
        const greyFill = fills.first;
        const blueFill = fills.first + 1;
        const borders = appendCollection(xml, "borders", [
            edge("bottom", "hair", "FF9FB0C0"),   // +0 hairline under option rows
            edge("top", "thin", "FF9FB0C0"),      // +1 rule above a line total
            edge("bottom", "thin", "FF53677A")    // +2 signature line
        ]);
        xml = borders.xml;
        const borderId = borders.first;

        const defs = [];
        const names = [];
        const xf = (name, { numFmt = 0, font: fontIndex = 0, fill: fillIndex = 0, border: borderIndex = 0, h, indent, wrap, v = "center" }) => {
            names.push(name);
            defs.push(`<xf numFmtId="${numFmt}" fontId="${fontIndex}" fillId="${fillIndex}" borderId="${borderIndex}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment${h ? ` horizontal="${h}"` : ""} vertical="${v}"${indent ? ` indent="${indent}"` : ""}${wrap ? ' wrapText="1"' : ""}/></xf>`);
        };
        const f = offset => fontId + offset;
        // Quote page
        xf("unitFill", { fill: blueFill });
        xf("unitQty", { fill: blueFill, font: 4, h: "center" });
        xf("unitText", { fill: blueFill, font: 4, h: "left", indent: 1 });
        xf("unitMoney", { fill: blueFill, font: 4, numFmt: 164, h: "right", indent: 1 });
        xf("subText", { font: f(1), h: "left", indent: 3 });
        xf("optFill", { border: borderId });
        xf("optQty", { border: borderId, h: "center" });
        xf("optText", { border: borderId, h: "left", indent: 3 });
        xf("optMoney", { border: borderId, numFmt: 166, h: "right", indent: 1 });
        xf("totalLabel", { font: 4, h: "right", border: borderId + 1 });
        xf("totalMoney", { font: 4, numFmt: 164, h: "right", indent: 1, border: borderId + 1 });
        xf("totalBlank", { border: borderId + 1 });
        xf("carryFill", { fill: greyFill });
        xf("carryText", { fill: greyFill, font: f(4), h: "right" });
        xf("carryMoney", { fill: greyFill, font: 4, numFmt: 164, h: "right", indent: 1 });
        xf("bar", { fill: 2 });
        xf("leadLabel", { font: 4, h: "right" });
        xf("leadValue", { h: "left" });
        xf("grandLabel", { font: f(2), h: "right" });
        xf("grandMoney", { font: f(3), numFmt: 164, h: "right", indent: 1 });
        xf("term", { font: f(1), h: "left" });
        xf("signLabel", { font: f(0), h: "left" });
        xf("signLine", { border: borderId + 2 });
        xf("headLabel", { font: 4, h: "right" });
        xf("headValue", { h: "left", indent: 1 });
        xf("colHead", { font: 3, fill: 2, h: "center", wrap: true });
        // Specification sheet
        xf("specBand", { font: 3, fill: 2, h: "left", indent: 1 });
        xf("specLabel", { font: 4, h: "left" });
        xf("specValue", { h: "left" });
        xf("specWrap", { h: "left", wrap: true, v: "top" });
        xf("specWrapLabel", { font: 4, h: "left", v: "top" });
        xf("specHeadLabel", { font: f(0), h: "right" });
        xf("specHeadValue", { font: 4, h: "left" });

        const cellFormats = appendCollection(xml, "cellXfs", defs);
        xml = cellFormats.xml;
        const ids = {};
        names.forEach((name, index) => { ids[name] = cellFormats.first + index; });
        return { xml, ids };
    }

    // The text of a cell: a plain string, a number, or an array of [text, bold] runs.
    function quoteCell(reference, style, value) {
        if (value === undefined || value === null || value === "") return `<c r="${reference}" s="${style}"/>`;
        if (typeof value === "number" && Number.isFinite(value)) return `<c r="${reference}" s="${style}"><v>${value}</v></c>`;
        if (Array.isArray(value)) {
            const runs = value.map(([text, bold]) =>
                `<r><rPr>${bold ? "<b/>" : ""}<sz val="10"/><rFont val="Arial"/></rPr><t xml:space="preserve">${escapeXml(text)}</t></r>`).join("");
            return `<c r="${reference}" s="${style}" t="inlineStr"><is>${runs}</is></c>`;
        }
        return `<c r="${reference}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
    }

    // One quote row from [startColumn, endColumn, style, value] segments; segments with an end column are merged.
    function quoteRow(rowNumber, height, segments, merges) {
        const cells = [];
        for (const [first, last, style, value] of segments) {
            const from = quoteColumns.indexOf(first);
            const to = quoteColumns.indexOf(last ?? first);
            cells.push(quoteCell(`${first}${rowNumber}`, style, value));
            for (let index = from + 1; index <= to; index++) cells.push(quoteCell(`${quoteColumns[index]}${rowNumber}`, style));
            if (to > from) merges.push(`${first}${rowNumber}:${quoteColumns[to]}${rowNumber}`);
        }
        return `<row r="${rowNumber}" ht="${height}" customHeight="1">${cells.join("")}</row>`;
    }

    // Short facts about an evaporator line, shown in grey under its model number.
    function describeEvaporator(spec) {
        if (!spec) return "";
        const parts = [];
        const coil = spec.coil ?? {};
        if (coil.unitType) parts.push(unitTypeLabel(coil.unitType));
        if (coil.material) parts.push(coil.material);
        if (coil.fans && coil.fanHp !== undefined) parts.push(`${coil.fans} × ${coil.fanHp} HP fans`);
        if (spec.electrical?.voltage) parts.push(spec.electrical.voltage);
        const tons = spec.actual?.tonsTraditional;
        if (Number.isFinite(tons)) parts.push(`${tons.toFixed(2)} Tons per unit`);
        return parts.join("  ·  ");
    }

    function unitTypeLabel(value) {
        return ({
            PC: "PC – Product Cooler",
            PF: "PF – Down Blast (45°)",
            PH: "PH – Penthouse"
        })[value] ?? value;
    }

    function makeQuoteSheet(templateXml, project, units, exportDate, styles) {
        const S = styles;
        const date = new Date(`${exportDate}T00:00:00`);
        const validThrough = new Date(date.getTime() + 30 * 86400000);
        const merges = [];
        const rows = [];

        // Letterhead rows (logo and company details) are kept from the template.
        const letterhead = templateXml.match(/<row r="1"[\s\S]*?(?=<row r="6")/)?.[0];
        if (!letterhead) throw new Error("The quote template header rows could not be found.");
        rows.push(letterhead);
        const projectRows = [
            [6, ["Customer:", project.customer], ["Contact:", project.contact]],
            [7, ["Project Name:", project.projectName], ["Prepared by:", project.preparedBy]],
            [8, ["Quote #:", project.quoteNumber], ["Date:", formatQuoteDate(date)]]
        ];
        for (const [row, left, right] of projectRows) {
            rows.push(quoteRow(row, 15, [
                ["B", "B", S.headLabel, left[0]], ["C", "F", S.headValue, left[1]],
                ["H", "H", S.headLabel, right[0]], ["I", "L", S.headValue, right[1]]
            ], merges));
        }
        rows.push(quoteRow(10, 20, [
            ["A", "A", S.colHead, "QTY"], ["B", "H", S.colHead, "PART DESCRIPTION / NOTES"],
            ["I", "J", S.colHead, "NET EACH $"], ["K", "L", S.colHead, "EXTENDED $"]
        ], merges));

        // Build the line-item blocks.
        const blocks = [];
        for (const unit of units) {
            const basePrice = Math.ceil(Math.round((Number(unit.baseNetPrice) || 0) * 100) / 100);
            const cellCount = Number.isSafeInteger(Number(unit.cellCount)) && Number(unit.cellCount) >= 1 ? Number(unit.cellCount) : 1;
            const model = unit.airUnitModelNumber ?? unit.model;
            const location = String(unit.location ?? "").trim();
            const title = [[`Line Item #${unit.unitNumber}`, true]];
            if (location) title.push([`  ·  ${location}`, false]);
            title.push(["  ·  ", false], [String(model), true]);
            if (!unit.evaporatorSpec) title.push([`  ·  Cells: ${cellCount}`, false]);
            const unitRows = [{ type: "unit", height: quoteRowHeights.unit, amount: basePrice * cellCount, keepWithNext: true,
                quantity: cellCount, netEach: basePrice, text: title }];
            const sub = describeEvaporator(unit.evaporatorSpec);
            if (sub) unitRows.push({ type: "sub", height: quoteRowHeights.sub, text: sub });
            const options = (unit.options ?? []).filter(item => item.optionId);
            let lineTotal = basePrice * cellCount;
            for (const option of options) {
                const quantity = Number(option.quantity) || 1;
                const netEach = Math.ceil(Math.round((Number(option.netEachPrice) || 0) * 100) / 100);
                lineTotal += quantity * netEach;
                const name = option.optionId === "hdg-internal-service-platform" ? "HDG Internal Service Platform" : option.optionId;
                unitRows.push({ type: "option", height: quoteRowHeights.option, amount: quantity * netEach, quantity, netEach, text: name });
            }
            if (options.length) {
                unitRows.push({ type: "lineTotal", height: quoteRowHeights.lineTotal, label: `Line Item #${unit.unitNumber} total`, total: lineTotal });
            }
            // A page never ends on a line item's heading alone, or on an option just above its line total.
            unitRows.forEach((row, index) => { row.keepWithNext = index === 0 ? unitRows.length > 1 : false; });
            if (sub && unitRows.length > 2) unitRows[1].keepWithNext = true;
            if (options.length) unitRows[unitRows.length - 2].keepWithNext = true;
            // A line item that fits comfortably on one page is kept whole; only very long option lists may split.
            if (unitRows.reduce((sum, row) => sum + row.height, 0) <= 260) {
                unitRows.forEach((row, index) => { row.keepWithNext = index < unitRows.length - 1; });
            }
            blocks.push({ rows: unitRows });
        }

        const { pages, grandTotal } = window.selectSgsQuoteLayout.paginate(blocks, quotePageBudgets);

        let rowNumber = 11;
        const breaks = [];
        for (const page of pages) {
            for (const item of page.rows) {
                const r = rowNumber++;
                if (item.type === "carryIn") {
                    rows.push(quoteRow(r, item.height, [
                        ["A", "J", S.carryText, `Brought forward from page ${item.from}`], ["K", "L", S.carryMoney, item.total]
                    ], merges));
                } else if (item.type === "carryOut") {
                    rows.push(quoteRow(r, item.height, [
                        ["A", "J", S.carryText, `Continued on page ${item.to} – subtotal carried forward`], ["K", "L", S.carryMoney, item.total]
                    ], merges));
                } else if (item.type === "unit") {
                    rows.push(quoteRow(r, item.height, [
                        ["A", "A", S.unitQty, item.quantity], ["B", "H", S.unitText, item.text],
                        ["I", "J", S.unitMoney, item.netEach], ["K", "L", S.unitMoney, item.netEach * item.quantity]
                    ], merges));
                } else if (item.type === "sub") {
                    rows.push(quoteRow(r, item.height, [["A", "A", 0], ["B", "L", S.subText, item.text]], merges));
                } else if (item.type === "option") {
                    rows.push(quoteRow(r, item.height, [
                        ["A", "A", S.optQty, item.quantity], ["B", "H", S.optText, item.text],
                        ["I", "J", S.optMoney, item.netEach], ["K", "L", S.optMoney, item.netEach * item.quantity]
                    ], merges));
                } else {
                    rows.push(quoteRow(r, item.height, [
                        ["A", "J", S.totalLabel, item.label], ["K", "L", S.totalMoney, item.total]
                    ], merges));
                }
            }
            if (page.number < pages.length) breaks.push(rowNumber - 1);
        }

        // Closing block on the last page.
        rowNumber += 1;
        rows.push(quoteRow(rowNumber, 6, [["A", "L", S.bar]], merges));
        rowNumber += 1;
        const leadRow = rowNumber;
        rows.push(quoteRow(rowNumber++, 26, [
            ["A", "C", S.leadLabel, "Estimated Lead Time:"], ["D", "F", S.leadValue, "14-16 weeks"],
            ["G", "J", S.grandLabel, "Grand Total:"], ["K", "L", S.grandMoney, grandTotal]
        ], merges));
        rows.push(quoteRow(rowNumber++, 8, [["A", "L", 0]], merges));
        paperTerms.forEach((line, index) => {
            rows.push(quoteRow(rowNumber++, 13, [["A", "L", S.term, index === 0
                ? `${line} Valid through ${formatQuoteDate(validThrough)}.` : line]], merges));
        });
        rows.push(quoteRow(rowNumber++, 20, [["A", "L", 0]], merges));
        rows.push(quoteRow(rowNumber, 22, [
            ["A", "B", S.signLabel, "Accepted by:"], ["C", "F", S.signLine],
            ["H", "H", S.signLabel, "Date:"], ["I", "K", S.signLine]
        ], merges));
        const lastRow = rowNumber;

        const root = templateXml.match(/<worksheet[^>]*>/)[0];
        const cols = [[1, 8, 9.7109375], [9, 9, 15], [10, 10, 9.7109375], [11, 11, 15], [12, 12, 9.7109375]]
            .map(([min, max, width]) => `<col min="${min}" max="${max}" width="${width}" customWidth="1"/>`).join("");
        const footerCodes = (left, centre, right) => escapeFooter(`&L&"Arial,Regular"&8${left}&C&"Arial,Regular"&8${centre}&R&"Arial,Regular"&8${right}`);
        const pageText = "Page &P of &N";
        const footerTerms = "All prices FOB Dixon, IL. Freight and taxes not included.";
        const quoteLabel = `Quote # ${String(project.quoteNumber ?? "").replace(/&/g, "&&")}`;
        const headerCodes = escapeFooter(`&L&"Arial,Bold"&9SPX Cooling Tech, LLC&R&"Arial,Regular"&9${quoteLabel}  ·  ${String(project.projectName ?? "").replace(/&/g, "&&")}`);
        const sheetViews = '<sheetViews><sheetView showGridLines="0" tabSelected="1" workbookViewId="0"><selection activeCell="A1" sqref="A1"/></sheetView></sheetViews>';
        const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n${root}<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>` +
            `<dimension ref="A1:L${lastRow}"/>${sheetViews}<sheetFormatPr defaultRowHeight="12.75"/><cols>${cols}</cols>` +
            `<sheetData>${rows.join("")}</sheetData>` +
            `<mergeCells count="${merges.length}">${merges.map(ref => `<mergeCell ref="${ref}"/>`).join("")}</mergeCells>` +
            `<dataValidations count="1"><dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="1" sqref="D${leadRow}"><formula1>"${leadTimes}"</formula1></dataValidation></dataValidations>` +
            `<pageMargins left="0.25" right="0.25" top="0.7" bottom="0.7" header="0.3" footer="0.3"/>` +
            `<pageSetup paperSize="1" fitToWidth="1" fitToHeight="0" orientation="portrait"/>` +
            `<headerFooter differentFirst="1"><oddHeader>${headerCodes}</oddHeader>` +
            `<oddFooter>${footerCodes(footerTerms, pageText, quoteLabel)}</oddFooter>` +
            `<firstFooter>${footerCodes(footerTerms, pageText, quoteLabel)}</firstFooter></headerFooter>` +
            (breaks.length ? `<rowBreaks count="${breaks.length}" manualBreakCount="${breaks.length}">${breaks.map(id => `<brk id="${id}" max="16383" man="1"/>`).join("")}</rowBreaks>` : "") +
            `<drawing r:id="rId1"/></worksheet>`;
        return { xml, lastRow, pages: pages.length };
    }

    // Header/footer codes use & as an escape character; the finished string is written as XML text.
    function escapeFooter(value) {
        return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    // Evaporator Specification Sheet: every evaporator line item uses this layout. A header strip, filled section bands, bold
    // labels with left-aligned values (units set lighter), and the long motor description on a row of its own.
    function escapeXml(value) {
        return String(value).replace(/[<>&"']/g, character => ({
            "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;"
        })[character]);
    }

    // Numbers read with thousands separators and a fixed number of decimals; anything else is shown as given.
    function formatSpecNumber(value, digits = 0) {
        return typeof value === "number" && Number.isFinite(value)
            ? value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })
            : value;
    }

    // Words from the selection programs ("NONE", "FROSTED") read as ordinary text on the sheet.
    function tidySpecText(value) {
        if (typeof value !== "string") return value;
        if (value === "NONE") return "None";
        if (value === "FROSTED") return "Frosted";
        if (value === "WET") return "Wet";
        return value;
    }

    const specColumnWidths = [13.5, 16.5, 12, 12, 12, 4, 18, 14, 12.5, 12.5];

    // Both specification sheets (evaporator and condenser) share this layout; addSections supplies their sections.
    function buildSpecSheet(templateXml, project, unit, exportDate, S, title, addSections) {
        const rows = [];
        const merges = [];
        const grey = "5A6B7B";
        const text = value => `<t xml:space="preserve">${escapeXml(value)}</t>`;
        const run = (value, bold, color, italic) =>
            `<r><rPr>${bold ? "<b/>" : ""}${italic ? "<i/>" : ""}<sz val="${color ? 9 : 10}"/>${color ? `<color rgb="FF${color}"/>` : ""}<rFont val="Arial"/></rPr>${text(value)}</r>`;
        // A value with a unit is one cell: the value in regular type, the unit lighter, and an optional italic note after it
        // (such as "(75% RH)" next to the moisture removal rate).
        const cell = (column, row, value, style, unitText, note) => {
            if (value === undefined || value === null || value === "") {
                return `<c r="${column}${row}" s="${style}"/>`;
            }
            if (unitText || note) {
                const unitRun = unitText ? run(` ${unitText}`, false, grey) : "";
                const noteRun = note ? run(` ${note}`, false, grey, true) : "";
                return `<c r="${column}${row}" s="${style}" t="inlineStr"><is>${run(String(value), false)}${unitRun}${noteRun}</is></c>`;
            }
            if (typeof value === "number" && Number.isFinite(value)) {
                return `<c r="${column}${row}" s="${style}"><v>${value}</v></c>`;
            }
            return `<c r="${column}${row}" s="${style}" t="inlineStr"><is>${text(value)}</is></c>`;
        };
        const addRow = (row, cells, height) => rows.push(
            `<row r="${row}"${height ? ` ht="${height}" customHeight="1"` : ""}>${cells.join("")}</row>`
        );
        const columns = "ABCDEFGHIJ".split("");
        const fullRow = (row, textValue, firstStyle, otherStyle, height) => addRow(row, columns.map((column, index) =>
            cell(column, row, index === 0 ? textValue : "", index === 0 ? firstStyle : otherStyle)
        ), height);

        fullRow(6, `${title}  –  Item #${unit.unitNumber}`, 16, 17, 21);

        // Header strip: three rows of label/value pairs.
        const date = new Date(`${exportDate}T00:00:00`);
        const strip = [
            [["Customer:", project.customer], ["Quote #:", project.quoteNumber]],
            [["Project Name:", project.projectName], ["Date:", formatQuoteDate(date)]],
            [["Unit Location:", unit.location], ["Unit Tag:", unit.tag]]
        ];
        strip.forEach(([left, right], index) => {
            const row = 8 + index;
            addRow(row, [
                cell("A", row, left[0], S.specHeadLabel), cell("B", row, "", S.specHeadLabel),
                cell("C", row, left[1], S.specHeadValue), cell("D", row, "", S.specHeadValue), cell("E", row, "", S.specHeadValue),
                cell("G", row, right[0], S.specHeadLabel), cell("H", row, "", S.specHeadLabel),
                cell("I", row, right[1], S.specHeadValue), cell("J", row, "", S.specHeadValue)
            ]);
            merges.push(`A${row}:B${row}`, `C${row}:E${row}`, `G${row}:H${row}`, `I${row}:J${row}`);
        });

        let row = 12;
        // Two-column section: [leftLabel, leftValue, leftUnit, rightLabel, rightValue, rightUnit, leftNote, rightNote]
        // A row with no right-hand label gives its value the full width.
        const section = (title, lines) => {
            fullRow(row, title, S.specBand, S.specBand, 16);
            merges.push(`A${row}:J${row}`);
            row += 2;
            for (const [leftLabel, leftValue, leftUnit, rightLabel, rightValue, rightUnit, leftNote, rightNote] of lines) {
                const cells = [];
                if (leftLabel) {
                    const wide = !rightLabel;
                    cells.push(cell("A", row, leftLabel, S.specLabel), cell("B", row, "", S.specLabel),
                        cell("C", row, leftValue, S.specValue, leftValue === "N/A" ? "" : leftUnit, leftNote));
                    for (const column of wide ? "DEFGHIJ" : "DE") cells.push(cell(column, row, "", S.specValue));
                    merges.push(`A${row}:B${row}`, wide ? `C${row}:J${row}` : `C${row}:E${row}`);
                }
                if (rightLabel) {
                    cells.push(cell("G", row, rightLabel, S.specLabel), cell("H", row, "", S.specLabel),
                        cell("I", row, rightValue, S.specValue, rightValue === "N/A" ? "" : rightUnit, rightNote), cell("J", row, "", S.specValue));
                    merges.push(`G${row}:H${row}`, `I${row}:J${row}`);
                }
                addRow(row++, cells, 15);
            }
            row += 1;
        };
        // A label with a long value that wraps across the whole width.
        const wideRow = (label, value) => {
            if (value === undefined || value === null || value === "") return;
            addRow(row, [cell("A", row, label, S.specWrapLabel), cell("B", row, "", S.specWrapLabel),
                cell("C", row, value, S.specWrap), ...[..."DEFGHIJ"].map(column => cell(column, row, "", S.specWrap))], String(value).length > 70 ? 28 : 15);
            merges.push(`A${row}:B${row}`, `C${row}:J${row}`);
            row++;
        };

        addSections({
            section,
            // A long value on a row of its own, directly under the section above.
            wideRowAfterSection: (label, value) => { row -= 1; wideRow(label, value); row += 1; },
            n: formatSpecNumber
        });

        const headerRows = templateXml.match(/<row r="1"[\s\S]*?(?=<row r="6")/)?.[0];
        if (!headerRows) throw new Error("The quote template header rows could not be found.");
        const mergeXml = `<mergeCells count="${merges.length}">${merges.map(ref => `<mergeCell ref="${ref}"/>`).join("")}</mergeCells>`;
        const cols = specColumnWidths
            .map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join("");
        const quoteLabel = `Quote # ${String(project.quoteNumber ?? "").replace(/&/g, "&&")}`;
        const footer = escapeFooter(`&L&"Arial,Regular"&8${quoteLabel}  ·  Item #${unit.unitNumber}&C&"Arial,Regular"&8Page &P of &N&R&"Arial,Regular"&8SPX Cooling Tech, LLC`);
        return templateXml
            .replace(/<dimension ref="[^"]*"\/>/, `<dimension ref="A1:J${row}"/>`)
            .replace(/<cols>[\s\S]*?<\/cols>/, `<cols>${cols}</cols>`)
            .replace(/<mergeCells[\s\S]*?<\/mergeCells>/, "")
            .replace(/<sheetData>[\s\S]*<\/sheetData>/, () => `<sheetData>${headerRows}${rows.join("")}</sheetData>${mergeXml}`)
            .replace(/<pageMargins[^>]*\/>/, '<pageMargins left="0.25" right="0.25" top="0.5" bottom="0.7" header="0.3" footer="0.3"/>')
            .replace(/(<pageSetup[^>]*\/>)/, `$1<headerFooter><oddFooter>${footer}</oddFooter></headerFooter>`);
    }

    function makeEvaporatorSheet(templateXml, project, unit, exportDate, S) {
        return buildSpecSheet(templateXml, project, unit, exportDate, S, "Evaporator Specification Sheet",
            ({ section, wideRowAfterSection, n }) => {
            const spec = unit.evaporatorSpec;
            const design = spec.designConditions;
            section("DESIGN CONDITIONS", [
                ["Room Load", n(design.roomLoad, 1), "Tons", "Tons per Air Unit", n(design.tonsPerUnit, 2), "Tons"],
                ["Number of Units", n(design.numberOfUnits), "", "BTUH per Air Unit", n(design.btuhPerUnit), "BTUH"],
                ["Room Temperature", n(design.roomTemperature, 0), "°F", "Target Coil Capacity", n(design.targetCoilCapacity), "BTUH/TD"],
                ["Target Air to Coil DT", n(design.targetTd, 0), "°F", "Coil Rating Condition", tidySpecText(design.ratingCondition), ""],
                ["Coil Temperature", n(design.coilTemperature, 0), "°F", "Max Coil Face Velocity",
                    design.maxFaceVelocity === "NONE" ? "N/A" : n(design.maxFaceVelocity), "ft/min"],
                ["Refrigerant", design.refrigerant]
            ]);

            const actual = spec.actual;
            section("ACTUAL CAPACITY", [
                ["Rated Coil Capacity", n(actual.ratedCapacity), "BTUH/TD", "External Static Pressure", n(actual.esp, 2), '" W.C.'],
                ["BTUH per Air Unit", n(actual.btuhPerUnit), "BTUH", "Air Flow Rate", n(actual.airFlow), "cfm"],
                ["Tons / Air Unit (Traditional)", n(actual.tonsTraditional, 2), "Tons", "Face Velocity", n(actual.faceVelocity), "fpm"],
                ["Tons / Air Unit (DTM)", n(actual.tonsDtm, 2), "Tons",
                    ...(actual.moistureRemoval === undefined ? [] : ["Moisture Removal", n(actual.moistureRemoval, 1), "lb/hr", undefined, actual.moistureRemovalHumidity])],
                // CF and FL: fan speed and bhp required at the external static pressure above.
                ...(actual.totalStaticPressure === undefined ? [] : [
                    ["Internal Pressure Drop", n(actual.internalDrop, 2), '" W.C.', "Total Static Pressure", n(actual.totalStaticPressure, 2), '" W.C.'],
                    ["Required Fan Speed", n(actual.fanRpm), "rpm", "Required BHP per Fan", n(actual.bhpPerFan, 2), "bhp"]
                ])
            ]);

            const coil = spec.coil;
            const coilLeft = [
                ["Model", coil.model],
                ...(coil.handArrangement ? [["Hand Arrangement", coil.handArrangement]] : []),
                ["Unit Type", unitTypeLabel(coil.unitType)],
                ["Tube Diameter", coil.tubeDiameter, coil.tubeDiameter ? "in" : ""],
                ["Cooling Material", coil.material],
                ["Cooling Rows Deep", coil.rows],
                ["Fins Per Inch", coil.fpi],
                ["Variable FPI", tidySpecText(coil.variableFpi)],
                ["Coil Face Area", n(coil.faceArea, 1), "ft²"],
                ["Coil Surface Area", n(coil.surfaceArea), "ft²"],
                ["Coil Volume", n(coil.volume, 1), "ft³"],
                ...(coil.charge === undefined ? [] : [["R717 Refrigerant Wt", n(coil.charge), "lb"]])
            ];
            const coilRight = [
                ["Est. Shipping Weight", n(coil.weight), "lb"],
                ["Fan Diameter", n(coil.fanDiameter), coil.fanDiameter === undefined ? "" : "in"],
                ["Fan Type", coil.fanType],
                ["Number of Fans", coil.fans],
                ["Fan HP", coil.fanHp],
                ["Motor HP", coil.motorHp],
                ["Motor Speed", n(coil.motorRpm), "rpm"],
                ["Unit Width", n(coil.width, 1), "in"],
                ["Unit Length", n(coil.length, 1), "in"],
                ["Unit Height", n(coil.height, 1), "in"]
            ];
            const specRows = coilLeft.length > coilRight.length ? coilLeft : coilRight;
            section("COIL DESCRIPTION", specRows.map((_, index) => {
                const left = coilLeft[index] ?? [];
                const right = coilRight[index] ?? [];
                return [left[0], left[1], left[2], right[0], right[1], right[2]];
            }));
            // The section's trailing blank row is replaced by the motor description, on a row of its own.
            wideRowAfterSection("Motor Description", coil.motorDescription);

            const defrost = spec.defrost;
            section("COIL CIRCUITING AND DEFROST", [
                ["Defrost Type", defrost.defrostType],
                ["Refrigerant Feed", defrost.feed],
                ["Coil Connection Hand", defrost.hand]
            ]);

            const electrical = spec.electrical;
            section("ELECTRICAL DATA", [
                ["Motor Voltage", electrical.voltage],
                ["Motor(s) FLA per Fan", n(electrical.flaPerFan, 2), "A"],
                ["Motor(s) FLA Total", n(electrical.flaTotal, 2), "A"],
                ["Motor Wiring", electrical.wiring]
            ]);
            });
    }

    // Evaporative condenser (IEC) and dry condenser (DTC) specification sheet.
    function makeCondenserSheet(templateXml, project, unit, exportDate, S) {
        const isDtc = unit.productLine === "DTC";
        const fanMotor = isDtc
            ? null
            : String(unit.fanMotor ?? "").match(/^\s*(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)/i);
        const fansPerCell = fanMotor ? Number(fanMotor[1]) : "N/A";
        const fanHp = fanMotor ? Number(fanMotor[2]) : "N/A";
        const airflow = Number.isFinite(unit.airFlowCfm) ? unit.airFlowCfm : "N/A";
        const airflowPerCell = Number.isFinite(unit.airFlowCfm) && unit.cellCount > 0 ? Math.round(unit.airFlowCfm / unit.cellCount) : "N/A";
        const evaporation = unit.evaporationRate;
        const cells = unit.cellCount > 0 ? unit.cellCount : "N/A";
        const heatRejectionPerCell = cells === "N/A" || !Number.isFinite(unit.correctedHor) ? "N/A" : unit.correctedHor / cells;
        // Dimensions and weights are known for dry condensers only.
        const dtc = value => isDtc ? value : "N/A";
        return buildSpecSheet(templateXml, project, unit, exportDate, S,
            "Evaporative Condenser Specification Sheet",
            ({ section, n }) => {
                section("DESIGN CONDITIONS", [
                    ["Total Heat Rejection Required", n(unit.requiredCapacity), "MBH", "Wet Bulb Temperature", n(unit.wetBulbTemperature, 0), "°F"],
                    ["Condensing Temperature", n(unit.condensingTemperature, 0), "°F", "Refrigerant", unit.refrigerant]
                ]);
                section("ACTUAL CAPACITY", [
                    ["Total Heat Rejection", n(unit.correctedHor), "MBH", "Heat Rejection / Cell", n(heatRejectionPerCell), "MBH"],
                    ["Number of Cells", n(cells)]
                ]);
                section("EVAPORATIVE CONDENSER DESCRIPTION", [
                    ["Product", isDtc ? "DTC" : "IEC", "", "Number of Fans / Cell", n(fansPerCell)],
                    ["Model Number", unit.airUnitModelNumber ?? unit.model, "", "Fan Motor HP / Fan", n(fanHp, 1), "HP"],
                    ["Number of Cells", n(cells), "", "Fan Motor HP / Cell", fanMotor ? n(fansPerCell * fanHp, 1) : "N/A", "HP"],
                    ["Number of Circuits / Cell", "N/A", "", "Fan Motor HP Total", isDtc ? n(Number(unit.fanMotor), 1) : "N/A", "HP"],
                    ["Motor Voltage", unit.motorVoltage, "", "Pump HP / Cell", "N/A", "HP"],
                    ["R717 Charge", n(unit.r717ChargeLb ?? "N/A"), "lb", "Pump GPM / Cell", "N/A", "GPM"],
                    ["Air Flow Rate", n(airflow), "cfm", "Evaporation Rate", evaporation ? n(evaporation.gallonsPerMinute, 1) : "N/A", "GPM"],
                    ["Air Flow Rate / Cell", n(airflowPerCell), "cfm", "Evaporation Rate", evaporation ? n(evaporation.gallonsPerHour) : "N/A", "gal/hr"]
                ]);
                section("DIMENSIONS AND WEIGHT", [
                    ["Shipping Weight / Cell", n(dtc(unit.shippingWeightLb)), "lb", "Shipping Weight Total", n(dtc(unit.shippingWeightLb)), "lb"],
                    ["Heaviest Section Weight", n(dtc(unit.heaviestSectionWeightLb)), "lb"],
                    ["Max Operating Weight / Cell", n(dtc(unit.operatingWeightLb)), "lb", "Max Operating Weight Total", n(dtc(unit.operatingWeightLb)), "lb"],
                    ["Width / Cell", n(dtc(unit.widthFt), 2), "ft", "Width Total", n(dtc(unit.widthFt), 2), "ft"],
                    ["Length / Cell", n(dtc(unit.lengthFt), 2), "ft", "Length Total", n(dtc(unit.lengthFt), 2), "ft"],
                    ["Height", "N/A", "ft"]
                ]);
            });
    }

    async function makeItemSheets(files, project, units, itemSheet, { exportDate, styles, quoteLastRow }) {
        const workbook = files.find(file => file.name === "xl/workbook.xml");
        const workbookRelationships = files.find(file => file.name === "xl/_rels/workbook.xml.rels");
        const contentTypes = files.find(file => file.name === "[Content_Types].xml");
        if (!workbook || !workbookRelationships || !contentTypes) {
            throw new Error("The quote template is missing workbook sheet metadata.");
        }

        const workbookDocument = parseXml(
            await readZipEntryText(workbook),
            "The quote template contains invalid workbook XML."
        );
        const relationshipsDocument = parseXml(
            await readZipEntryText(workbookRelationships),
            "The quote template contains invalid workbook relationship XML."
        );
        const contentTypesDocument = parseXml(
            await readZipEntryText(contentTypes),
            "The quote template contains invalid content type XML."
        );
        const mainNamespace = spreadsheetNamespace;
        const officeRelationshipNamespace = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
        const packageRelationshipNamespace = "http://schemas.openxmlformats.org/package/2006/relationships";
        const contentTypeNamespace = "http://schemas.openxmlformats.org/package/2006/content-types";
        const sheets = workbookDocument.getElementsByTagNameNS(mainNamespace, "sheets")[0];
        if (!sheets) throw new Error("The quote template is missing its worksheet list.");

        const existingSheets = Array.from(sheets.getElementsByTagNameNS(mainNamespace, "sheet"));
        const itemSheetNode = existingSheets.find(sheet => sheet.getAttribute("name") === "Item EC");
        if (!itemSheetNode) throw new Error("The quote template is missing the Item EC worksheet.");
        const originalRelationshipId = itemSheetNode.getAttributeNS(officeRelationshipNamespace, "id");
        const originalRelationship = findRelationship(
            relationshipsDocument,
            originalRelationshipId,
            packageRelationshipNamespace
        );
        if (!originalRelationship || !originalRelationship.getAttribute("Type").endsWith("/worksheet")) {
            throw new Error("The quote template Item EC worksheet relationship is invalid.");
        }
        const originalSheetPath = resolvePartPath("xl/workbook.xml", originalRelationship.getAttribute("Target"));
        const originalSheetEntry = files.find(file => file.name === originalSheetPath);
        if (!originalSheetEntry || originalSheetEntry !== itemSheet) {
            throw new Error("The quote template Item EC worksheet file could not be found.");
        }
        const worksheetContentType = Array.from(contentTypesDocument.getElementsByTagNameNS(
            contentTypeNamespace, "Override"
        )).find(override => override.getAttribute("PartName") === `/${originalSheetPath}`);
        if (!worksheetContentType) throw new Error("The quote template Item EC content type is missing.");

        let nextSheetNumber = getNextPartNumber(files, "xl/worksheets", "sheet", "xml");
        let nextSheetId = existingSheets.reduce((max, sheet) =>
            Math.max(max, Number(sheet.getAttribute("sheetId")) || 0), 0
        ) + 1;
        let nextRelationshipNumber = Array.from(relationshipsDocument.getElementsByTagNameNS(
            packageRelationshipNamespace, "Relationship"
        )).reduce((max, relationship) => {
            const match = relationship.getAttribute("Id").match(/^rId(\d+)$/);
            return match ? Math.max(max, Number(match[1])) : max;
        }, 0) + 1;
        const templateXml = await readZipEntryText(originalSheetEntry);

        for (const [index, unit] of units.entries()) {
            const sheetName = `Item #${unit.unitNumber}`;
            let sheetNode;
            let sheetPath;
            let sheetEntry;
            if (index === 0) {
                sheetNode = itemSheetNode;
                sheetPath = originalSheetPath;
                sheetEntry = originalSheetEntry;
            } else {
                sheetPath = `xl/worksheets/sheet${nextSheetNumber++}.xml`;
                const relationshipId = `rId${nextRelationshipNumber++}`;
                sheetNode = itemSheetNode.cloneNode(true);
                sheetNode.setAttribute("sheetId", String(nextSheetId++));
                sheetNode.setAttributeNS(officeRelationshipNamespace, "r:id", relationshipId);
                const relationship = workbookDocument.createElementNS(packageRelationshipNamespace, "Relationship");
                relationship.setAttribute("Id", relationshipId);
                relationship.setAttribute("Type", originalRelationship.getAttribute("Type"));
                relationship.setAttribute("Target", makeRelativePartPath("xl/workbook.xml", sheetPath));
                relationshipsDocument.documentElement.appendChild(relationship);
                sheets.appendChild(sheetNode);

                sheetEntry = cloneZipEntry(originalSheetEntry, sheetPath);
                files.push(sheetEntry);
                await cloneWorksheetRelationships(files, originalSheetPath, sheetPath, contentTypesDocument);
                addContentTypeOverride(
                    contentTypesDocument,
                    `/${sheetPath}`,
                    worksheetContentType.getAttribute("ContentType")
                );
            }
            sheetNode.setAttribute("name", sheetName);
            replaceZipEntryText(sheetEntry, unit.evaporatorSpec
                ? makeEvaporatorSheet(templateXml, project, unit, exportDate, styles)
                : makeCondenserSheet(templateXml, project, unit, exportDate, styles));
        }

        await updateWorkbookProperties(
            files,
            Array.from(sheets.getElementsByTagNameNS(mainNamespace, "sheet"))
                .map(sheet => sheet.getAttribute("name"))
        );
        // Print setup for the quote page: its column headings repeat on every printed page, and only the table is printed.
        const definedNames = workbookDocument.createElementNS(mainNamespace, "definedNames");
        for (const [name, reference] of [
            ["_xlnm.Print_Area", `'Quote Page 0'!$A$1:$L$${quoteLastRow}`],
            ["_xlnm.Print_Titles", "'Quote Page 0'!$10:$10"]
        ]) {
            const definedName = workbookDocument.createElementNS(mainNamespace, "definedName");
            definedName.setAttribute("name", name);
            definedName.setAttribute("localSheetId", "0");
            definedName.textContent = reference;
            definedNames.appendChild(definedName);
        }
        sheets.parentNode.insertBefore(definedNames, sheets.nextSibling);
        replaceZipEntryText(workbook, serializeXml(workbookDocument));
        replaceZipEntryText(workbookRelationships, serializeXml(relationshipsDocument));
        replaceZipEntryText(contentTypes, serializeXml(contentTypesDocument));
    }

    function crc32(bytes) {
        let crc = 0xffffffff;
        for (const byte of bytes) {
            crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
        }
        return (crc ^ 0xffffffff) >>> 0;
    }

    function write16(view, offset, value) {
        view.setUint16(offset, value, true);
    }

    function write32(view, offset, value) {
        view.setUint32(offset, value >>> 0, true);
    }

    function readZipEntries(buffer) {
        const bytes = new Uint8Array(buffer);
        const view = new DataView(buffer);
        const minimumEocdOffset = Math.max(0, bytes.length - 65557);
        let eocdOffset = -1;
        for (let offset = bytes.length - 22; offset >= minimumEocdOffset; offset--) {
            if (view.getUint32(offset, true) === 0x06054b50) {
                eocdOffset = offset;
                break;
            }
        }
        if (eocdOffset < 0) throw new Error("The quote template is not a valid Excel workbook.");
        if (view.getUint16(eocdOffset + 4, true) !== 0 ||
            view.getUint16(eocdOffset + 6, true) !== 0) {
            throw new Error("Multi-disk Excel workbooks are not supported.");
        }

        const entryCount = view.getUint16(eocdOffset + 10, true);
        let offset = view.getUint32(eocdOffset + 16, true);
        const decoder = new TextDecoder();
        const entries = [];
        for (let index = 0; index < entryCount; index++) {
            if (view.getUint32(offset, true) !== 0x02014b50) {
                throw new Error("The quote template contains an invalid file entry.");
            }
            const flags = view.getUint16(offset + 8, true);
            const method = view.getUint16(offset + 10, true);
            const crc = view.getUint32(offset + 16, true);
            const compressedSize = view.getUint32(offset + 20, true);
            const uncompressedSize = view.getUint32(offset + 24, true);
            const filenameLength = view.getUint16(offset + 28, true);
            const extraLength = view.getUint16(offset + 30, true);
            const commentLength = view.getUint16(offset + 32, true);
            const localOffset = view.getUint32(offset + 42, true);
            const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + filenameLength));
            if (flags & 1) throw new Error("Encrypted quote templates are not supported.");

            const localFilenameLength = view.getUint16(localOffset + 26, true);
            const localExtraLength = view.getUint16(localOffset + 28, true);
            const dataOffset = localOffset + 30 + localFilenameLength + localExtraLength;
            entries.push({
                name,
                method,
                flags,
                modTime: view.getUint16(offset + 12, true),
                modDate: view.getUint16(offset + 14, true),
                crc,
                compressed: bytes.slice(dataOffset, dataOffset + compressedSize),
                uncompressedSize,
                externalAttributes: view.getUint32(offset + 38, true)
            });
            offset += 46 + filenameLength + extraLength + commentLength;
        }
        return entries;
    }

    async function readZipEntryText(entry) {
        let bytes = entry.compressed;
        if (entry.method === 8) {
            if (typeof DecompressionStream !== "function") {
                throw new Error("This browser cannot read the compressed quote template.");
            }
            const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
            bytes = new Uint8Array(await new Response(stream).arrayBuffer());
        } else if (entry.method !== 0) {
            throw new Error(`The quote template uses unsupported compression method ${entry.method}.`);
        }
        if (bytes.length !== entry.uncompressedSize || crc32(bytes) !== entry.crc) {
            throw new Error(`The quote template entry ${entry.name} is incomplete or corrupted.`);
        }
        return new TextDecoder().decode(bytes);
    }

    function replaceZipEntryText(entry, content) {
        const bytes = encoder.encode(content);
        entry.method = 0;
        entry.flags = 0;
        entry.crc = crc32(bytes);
        entry.compressed = bytes;
        entry.uncompressedSize = bytes.length;
    }

    async function removeCalcChain(files) {
        const chainIndex = files.findIndex(file => file.name === "xl/calcChain.xml");
        if (chainIndex < 0) return;

        const relationships = files.find(file => file.name === "xl/_rels/workbook.xml.rels");
        const contentTypes = files.find(file => file.name === "[Content_Types].xml");
        if (!relationships || !contentTypes) {
            throw new Error("The quote template calculation chain references are missing.");
        }

        const relationshipNamespace = "http://schemas.openxmlformats.org/package/2006/relationships";
        const relationshipDocument = parseXml(
            await readZipEntryText(relationships),
            "The quote template contains invalid workbook relationship XML."
        );
        for (const relationship of Array.from(relationshipDocument.getElementsByTagNameNS(relationshipNamespace, "Relationship"))) {
            if (relationship.getAttribute("Type").endsWith("/calcChain")) {
                relationship.parentNode.removeChild(relationship);
            }
        }

        const contentTypeNamespace = "http://schemas.openxmlformats.org/package/2006/content-types";
        const contentTypeDocument = parseXml(
            await readZipEntryText(contentTypes),
            "The quote template contains invalid content type XML."
        );
        for (const override of Array.from(contentTypeDocument.getElementsByTagNameNS(contentTypeNamespace, "Override"))) {
            if (override.getAttribute("PartName") === "/xl/calcChain.xml") {
                override.parentNode.removeChild(override);
            }
        }

        files.splice(chainIndex, 1);
        replaceZipEntryText(relationships, serializeXml(relationshipDocument));
        replaceZipEntryText(contentTypes, serializeXml(contentTypeDocument));
    }

    function zipFiles(files) {
        const localParts = [];
        const centralParts = [];
        let localOffset = 0;
        for (const file of files) {
            const filename = encoder.encode(file.name);
            const compressed = file.compressed;
            const flags = 0x0800;
            const localHeader = new Uint8Array(30 + filename.length);
            const localView = new DataView(localHeader.buffer);
            write32(localView, 0, 0x04034b50);
            write16(localView, 4, 20);
            write16(localView, 6, flags);
            write16(localView, 8, file.method);
            write16(localView, 10, file.modTime);
            write16(localView, 12, file.modDate);
            write32(localView, 14, file.crc);
            write32(localView, 18, compressed.length);
            write32(localView, 22, file.uncompressedSize);
            write16(localView, 26, filename.length);
            write16(localView, 28, 0);
            localHeader.set(filename, 30);
            localParts.push(localHeader, compressed);

            const centralHeader = new Uint8Array(46 + filename.length);
            const centralView = new DataView(centralHeader.buffer);
            write32(centralView, 0, 0x02014b50);
            write16(centralView, 4, 20);
            write16(centralView, 6, 20);
            write16(centralView, 8, flags);
            write16(centralView, 10, file.method);
            write16(centralView, 12, file.modTime);
            write16(centralView, 14, file.modDate);
            write32(centralView, 16, file.crc);
            write32(centralView, 20, compressed.length);
            write32(centralView, 24, file.uncompressedSize);
            write16(centralView, 28, filename.length);
            write16(centralView, 30, 0);
            write16(centralView, 32, 0);
            write16(centralView, 34, 0);
            write16(centralView, 36, 0);
            write32(centralView, 38, file.externalAttributes);
            write32(centralView, 42, localOffset);
            centralHeader.set(filename, 46);
            centralParts.push(centralHeader);
            localOffset += localHeader.length + compressed.length;
        }

        const centralSize = centralParts.reduce((size, part) => size + part.length, 0);
        const end = new Uint8Array(22);
        const endView = new DataView(end.buffer);
        write32(endView, 0, 0x06054b50);
        write16(endView, 4, 0);
        write16(endView, 6, 0);
        write16(endView, 8, files.length);
        write16(endView, 10, files.length);
        write32(endView, 12, centralSize);
        write32(endView, 16, localOffset);
        write16(endView, 20, 0);
        return new Blob([...localParts, ...centralParts, end], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        });
    }

    async function exportQuoteWorkbook({ project, units }) {
        if (!Array.isArray(units) || units.length === 0) {
            throw new Error("Add at least one unit before exporting the quote.");
        }

        const exportDate = new Date().toISOString().slice(0, 10);
        const templateUrl = new URL("quote-template.xlsx", document.baseURI);
        templateUrl.searchParams.set("v", "2f194c6b6d");
        const templateResponse = await fetch(templateUrl, { cache: "no-store" });
        if (!templateResponse.ok) {
            throw new Error(`The quote template could not be loaded (HTTP ${templateResponse.status}).`);
        }
        const files = readZipEntries(await templateResponse.arrayBuffer());
        await removeCalcChain(files);
        const quoteSheet = files.find(file => file.name === "xl/worksheets/sheet1.xml");
        const itemSheet = files.find(file => file.name === "xl/worksheets/sheet2.xml");
        if (!quoteSheet || !itemSheet) {
            throw new Error("The quote template is missing a required worksheet.");
        }
        const stylesEntry = files.find(file => file.name === "xl/styles.xml");
        if (!stylesEntry) throw new Error("The quote template is missing its styles.");
        const styles = buildQuoteStyles(await readZipEntryText(stylesEntry));
        replaceZipEntryText(stylesEntry, styles.xml);
        const quote = makeQuoteSheet(await readZipEntryText(quoteSheet), project, units, exportDate, styles.ids);
        replaceZipEntryText(quoteSheet, quote.xml);
        await makeItemSheets(files, project, units, itemSheet, { exportDate, styles: styles.ids, quoteLastRow: quote.lastRow });
        const blob = zipFiles(files);
        const anchor = document.createElement("a");
        const quoteName = String(project.quoteNumber || project.projectName || "SelectSGS-Quote")
            .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
            .trim() || "SelectSGS-Quote";
        const objectUrl = URL.createObjectURL(blob);
        anchor.href = objectUrl;
        anchor.download = `SelectSGS-${quoteName}.xlsx`;
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    }

    window.exportQuoteWorkbook = exportQuoteWorkbook;
})();
