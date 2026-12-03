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

    function setQuoteMerge(sheet, reference, rowNumber) {
        const mergeCells = sheet.getElementsByTagNameNS(spreadsheetNamespace, "mergeCells")[0];
        if (!mergeCells) throw new Error("The quote template is missing its merged-cell definitions.");

        for (const merge of Array.from(mergeCells.getElementsByTagNameNS(spreadsheetNamespace, "mergeCell"))) {
            const existing = merge.getAttribute("ref");
            if (/^[BCD]\d+:H\d+$/.test(existing) &&
                Number(existing.match(/\d+/)?.[0]) === rowNumber && existing !== reference) {
                mergeCells.removeChild(merge);
            }
        }
        if (!Array.from(mergeCells.getElementsByTagNameNS(spreadsheetNamespace, "mergeCell"))
            .some(merge => merge.getAttribute("ref") === reference)) {
            const merge = sheet.createElementNS(spreadsheetNamespace, "mergeCell");
            merge.setAttribute("ref", reference);
            mergeCells.appendChild(merge);
        }
        mergeCells.setAttribute("count", String(mergeCells.getElementsByTagNameNS(spreadsheetNamespace, "mergeCell").length));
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

    function applyRowStyle(sheetData, rowNumber, templateRowNumber) {
        const row = getRow(sheetData, rowNumber);
        const templateRow = getRow(sheetData, templateRowNumber);
        if (!row || !templateRow) throw new Error("The quote template is missing a formatted line-item row.");

        for (const cell of templateRow.getElementsByTagNameNS(spreadsheetNamespace, "c")) {
            const reference = cell.getAttribute("r");
            const column = reference.match(/^[A-Z]+/)[0];
            const target = ensureCell(sheetData, rowNumber, `${column}${rowNumber}`);
            if (cell.hasAttribute("s")) target.setAttribute("s", cell.getAttribute("s"));
            else target.removeAttribute("s");
        }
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

    function shiftReference(reference, startRow, offset) {
        return reference.replace(/(\$?[A-Z]+\$?)(\d+)/g, (match, column, row) =>
            Number(row) >= startRow ? `${column}${Number(row) + offset}` : match
        );
    }

    function shiftRows(sheet, startRow, offset) {
        if (!offset) return;
        const sheetData = getSheetData(sheet);
        for (const row of sheetData.getElementsByTagNameNS(spreadsheetNamespace, "row")) {
            const rowNumber = Number(row.getAttribute("r"));
            if (rowNumber < startRow) continue;
            row.setAttribute("r", String(rowNumber + offset));
            for (const cell of row.getElementsByTagNameNS(spreadsheetNamespace, "c")) {
                cell.setAttribute("r", shiftReference(cell.getAttribute("r"), startRow, offset));
            }
        }

        const merges = sheet.getElementsByTagNameNS(spreadsheetNamespace, "mergeCell");
        for (const merge of merges) {
            const reference = merge.getAttribute("ref");
            const firstRow = Number(reference.match(/\d+/)?.[0]);
            if (firstRow >= startRow) {
                merge.setAttribute("ref", shiftReference(reference, startRow, offset));
            }
        }

        const dimension = sheet.getElementsByTagNameNS(spreadsheetNamespace, "dimension")[0];
        if (dimension) {
            dimension.setAttribute("ref", shiftReference(dimension.getAttribute("ref"), startRow, offset));
        }
    }

    // Pricing-table banding: white row, then blue row, alternating by line position.
    // Style ids are fixed (not copied from template rows, which get overwritten as lines are added):
    // blue 8/9/20/21/22/23, white 4/19/25/28/29/32/39.
    function applyQuoteBanding(sheetData, rowNumber, line) {
        const blue = (rowNumber - 12) % 2 === 1;
        const columns = "ABCDEFGHIJKL".split("");
        const stylesFor = column => {
            const money = column === "I" || column === "K";
            if (blue) {
                if (line.type === "unit") return money ? 20 : column === "A" ? 8 : column === "B" ? 22 : column === "L" || column === "J" ? 21 : 23;
                if (line.type === "option") return money ? 20 : column === "A" || column === "L" || column === "J" ? 8 : 9;
                return 9;
            }
            if (line.type === "unit") return money ? 28 : column === "A" || column === "J" || column === "L" ? 29 : column === "B" ? 39 : 32;
            if (line.type === "option") return money ? 28 : column === "A" || column === "J" || column === "L" ? 29 : column === "B" || column === "C" || column === "D" || column === "E" || column === "F" || column === "G" || column === "H" ? 19 : 25;
            return 25;
        };
        for (const column of columns) {
            ensureCell(sheetData, rowNumber, `${column}${rowNumber}`).setAttribute("s", String(stylesFor(column)));
        }
    }

    function addQuoteLine(sheet, rowNumber, line) {
        const sheetData = getSheetData(sheet);
        let row = getRow(sheetData, rowNumber);
        if (!row) {
            const templateRowNumber = line.type === "unit"
                ? 12
                : line.type === "option"
                    ? (line.styleRow ?? 13)
                    : 16;
            const templateRow = getRow(sheetData, templateRowNumber);
            if (!templateRow) throw new Error("The quote template is missing its formatted line-item row.");
            row = templateRow.cloneNode(true);
            const oldRowNumber = Number(row.getAttribute("r"));
            const rowOffset = rowNumber - oldRowNumber;
            row.setAttribute("r", String(rowNumber));
            for (const cell of row.getElementsByTagNameNS(spreadsheetNamespace, "c")) {
                cell.setAttribute("r", shiftReference(cell.getAttribute("r"), oldRowNumber, rowOffset));
            }
            insertRow(sheetData, row);

            const mergeCells = sheet.getElementsByTagNameNS(spreadsheetNamespace, "mergeCells")[0];
            for (const original of Array.from(mergeCells.getElementsByTagNameNS(spreadsheetNamespace, "mergeCell"))) {
                const reference = original.getAttribute("ref");
                if (Number(reference.match(/\d+/)?.[0]) !== oldRowNumber) continue;
                const merge = original.cloneNode(true);
                merge.setAttribute("ref", shiftReference(reference, oldRowNumber, rowOffset));
                mergeCells.appendChild(merge);
            }
            mergeCells.setAttribute("count", String(mergeCells.getElementsByTagNameNS(spreadsheetNamespace, "mergeCell").length));
        }

        applyQuoteBanding(sheetData, rowNumber, line);
        for (const [column, value] of [["A", line.quantity], ["I", line.netEach], ["K", line.extended]]) {
            setCellValue(sheetData, rowNumber, `${column}${rowNumber}`, value);
        }
        for (const column of ["B", "C", "D"]) {
            const cell = findCell(row, `${column}${rowNumber}`);
            if (cell) writeCell(cell, "");
        }
        setQuoteMerge(sheet, `I${rowNumber}:J${rowNumber}`, rowNumber);
        setQuoteMerge(sheet, `K${rowNumber}:L${rowNumber}`, rowNumber);
        if (line.type === "unit") {
            writeCell(ensureCell(sheetData, rowNumber, `B${rowNumber}`), line.description);
            setQuoteMerge(sheet, `B${rowNumber}:H${rowNumber}`, rowNumber);
        } else if (line.description) {
            writeCell(ensureCell(sheetData, rowNumber, `C${rowNumber}`), line.description);
            setQuoteMerge(sheet, `C${rowNumber}:H${rowNumber}`, rowNumber);
        } else {
            setQuoteMerge(sheet, `B${rowNumber}:H${rowNumber}`, rowNumber);
        }
    }

    function makeQuoteSheet(templateXml, project, units, exportDate) {
        const sheet = parseWorksheet(templateXml);
        const sheetData = getSheetData(sheet);
        const projectCells = [
            [6, "C6", project.customer], [6, "I6", project.contact],
            [7, "C7", project.projectName], [7, "I7", project.preparedBy],
            [8, "C8", project.quoteNumber], [8, "I8", exportDate]
        ];
        for (const [row, cell, value] of projectCells) setCellValue(sheetData, row, cell, value);

        const lines = [];
        for (const [index, unit] of units.entries()) {
            const basePrice = Math.ceil(Math.round((Number(unit.baseNetPrice) || 0) * 100) / 100);
            const cellCount = Number.isSafeInteger(Number(unit.cellCount)) && Number(unit.cellCount) >= 1
                ? Number(unit.cellCount)
                : 1;
            const unitLines = [{ quantity: cellCount, model: unit.airUnitModelNumber ?? unit.model, cells: unit.evaporatorSpec ? null : cellCount }];
            for (const unitLine of unitLines) {
                lines.push({
                    type: "unit",
                    quantity: unitLine.quantity,
                    description: `Line Item #${unit.unitNumber}: Location: ${unit.location} | Model #: ${unitLine.model}${unitLine.cells === null ? "" : ` | Cells: ${unitLine.cells}`}`,
                    netEach: basePrice,
                    extended: basePrice * unitLine.quantity
                });
            }

            const options = (unit.options ?? []).filter(item => item.optionId);
            for (const [optionIndex, option] of options.entries()) {
                const name = option.optionId === "hdg-internal-service-platform"
                    ? "HDG Internal Service Platform"
                    : option.optionId;
                const quantity = Number(option.quantity) || 1;
                const netEach = Math.ceil(Math.round((Number(option.netEachPrice) || 0) * 100) / 100);
                lines.push({
                    type: "option",
                    styleRow: 13 + (optionIndex % 2),
                    quantity,
                    description: name,
                    netEach,
                    extended: quantity * netEach
                });
            }
            if (index < units.length - 1) {
                lines.push(
                    { type: "blank", quantity: "", netEach: "", extended: "" },
                    { type: "blank", quantity: "", netEach: "", extended: "" }
                );
            }
        }

        // Six-figure prices do not fit the template's 9.7-wide NET EACH / EXTENDED columns.
        const colsElement = sheet.getElementsByTagNameNS(spreadsheetNamespace, "cols")[0];
        if (colsElement) {
            while (colsElement.firstChild) colsElement.removeChild(colsElement.firstChild);
            for (const [min, max, width] of [[1, 8, 9.7109375], [9, 9, 15], [10, 10, 9.7109375], [11, 11, 15], [12, 12, 9.7109375]]) {
                const col = sheet.createElementNS(spreadsheetNamespace, "col");
                col.setAttribute("min", String(min));
                col.setAttribute("max", String(max));
                col.setAttribute("width", String(width));
                col.setAttribute("customWidth", "1");
                colsElement.appendChild(col);
            }
        }

        const totalRow = Math.max(61, 14 + lines.length);
        shiftRows(sheet, 61, totalRow - 61);
        for (let index = 0; index < totalRow - 14; index++) {
            const rowNumber = 12 + index;
            addQuoteLine(sheet, rowNumber, lines[index] ?? {
                type: "blank", quantity: "", netEach: "", extended: ""
            });
        }

        let total = 0;
        for (const line of lines) total += Number(line.extended) || 0;
        const finalSheetData = getSheetData(sheet);
        setCellValue(finalSheetData, totalRow, `K${totalRow}`, total);
        return serializeXml(sheet);
    }

    function populateItemPage(sheet, project, unit) {
        const sheetData = getSheetData(sheet);
        const set = (row, cell, value) => setCellValue(sheetData, row, `${cell}${row}`, value);
        set(8, "C", project.customer);
        set(9, "C", project.projectName);
        set(10, "C", project.quoteNumber);
        set(11, "C", unit.location);
        set(12, "C", unit.tag);
        set(16, "D", unit.requiredCapacity);
        set(17, "D", unit.condensingTemperature);
        set(18, "D", unit.wetBulbTemperature);
        set(19, "D", unit.refrigerant);
        set(23, "D", unit.correctedHor);
        set(24, "D", "N/A");
        set(25, "D", "N/A");

        const isDtc = unit.productLine === "DTC";
        const fanMotor = isDtc
            ? null
            : String(unit.fanMotor ?? "").match(/^\s*(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)/i);
        const fansPerCell = fanMotor ? Number(fanMotor[1]) : "N/A";
        const fanHp = fanMotor ? Number(fanMotor[2]) : "N/A";
        const descriptionValues = [
            [30, "C", isDtc ? "DTC" : "IEC"], [30, "I", fansPerCell],
            [31, "C", unit.airUnitModelNumber ?? unit.model], [31, "I", fanHp],
            [32, "C", "N/A"], [32, "I", fanMotor ? fansPerCell * fanHp : "N/A"],
            [33, "C", "N/A"], [33, "I", isDtc ? Number(unit.fanMotor) : "N/A"],
            [34, "C", unit.motorVoltage], [34, "I", "N/A"],
            [35, "C", unit.r717ChargeLb ?? "N/A"], [35, "I", "N/A"],
            [36, "C", Number.isFinite(unit.airFlowCfm) ? unit.airFlowCfm : "N/A"],
            [37, "C", Number.isFinite(unit.airFlowCfm) && unit.cellCount > 0 ? Math.round(unit.airFlowCfm / unit.cellCount) : "N/A"]
        ];
        if (isDtc) {
            descriptionValues.push(
                [40, "C", unit.shippingWeightLb], [40, "I", unit.shippingWeightLb],
                [41, "C", unit.heaviestSectionWeightLb],
                [42, "C", unit.operatingWeightLb], [42, "I", unit.operatingWeightLb],
                [43, "C", unit.widthFt], [43, "I", unit.widthFt],
                [44, "C", unit.lengthFt], [44, "I", unit.lengthFt],
                [45, "C", "N/A"]
            );
        }
        for (const [row, column, value] of descriptionValues) set(row, column, value);

        // Evaporation rate goes beside the airflow rows, in cells copied from the Pump GPM/cell row so the formatting matches.
        const evaporation = unit.evaporationRate;
        const evaporationLines = [
            [36, "Evaporation Rate (GPM)", evaporation ? Math.round(evaporation.gallonsPerMinute * 10) / 10 : "N/A"],
            [37, "Evaporation Rate (gal/hr)", evaporation ? Math.round(evaporation.gallonsPerHour) : "N/A"]
        ];
        const styleRow = getRow(sheetData, 35);
        for (const [row, label, value] of evaporationLines) {
            for (const column of ["G", "H", "I", "J"]) {
                const source = findCell(styleRow, `${column}35`);
                const target = source.cloneNode(false);
                target.setAttribute("r", `${column}${row}`);
                getRow(sheetData, row).appendChild(target);
            }
            set(row, "G", label);
            set(row, "I", value);
            for (const reference of [`G${row}:H${row}`, `I${row}:J${row}`]) {
                const merge = sheet.createElementNS(spreadsheetNamespace, "mergeCell");
                merge.setAttribute("ref", reference);
                const mergeCells = sheet.getElementsByTagNameNS(spreadsheetNamespace, "mergeCells")[0];
                mergeCells.appendChild(merge);
                mergeCells.setAttribute("count", String(mergeCells.getElementsByTagNameNS(spreadsheetNamespace, "mergeCell").length));
            }
        }
    }

    function makeItemEcSheet(templateXml, project, unit) {
        const sheet = parseWorksheet(templateXml);
        populateItemPage(sheet, project, unit);
        return serializeXml(sheet);
    }

    // Evaporator Specification Sheet: every evaporator line item uses this layout, which copies the theme of the
    // Item EC (evaporative condenser) sheet: 16 title with rules, 11 rule row, 31 section bar, 32 bold label,
    // 29 centered value, 15 / 19 header block, 41 centered shrink-to-fit value (added to quote-template.xlsx).
    function escapeXml(value) {
        return String(value).replace(/[<>&"']/g, character => ({
            "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;"
        })[character]);
    }

    function makeEvaporatorSheet(templateXml, project, unit) {
        const spec = unit.evaporatorSpec;
        const rows = [];
        const merges = [];
        const text = value => `<t xml:space="preserve">${escapeXml(value)}</t>`;
        const run = (value, bold) =>
            `<r><rPr>${bold ? "<b/>" : ""}<sz val="10"/><rFont val="Arial"/></rPr>${text(value)}</r>`;
        // A value with a unit is one cell with a regular value run and a bold unit run, as on the Item EC sheet.
        const cell = (column, row, value, style, unit, note) => {
            if (value === undefined || value === null || value === "") {
                return `<c r="${column}${row}" s="${style}"/>`;
            }
            if (unit) {
                // An optional italic note follows the unit, e.g. "(75% RH)" next to the moisture removal rate.
                const noteRun = note ? `<r><rPr><i/><sz val="10"/><rFont val="Arial"/></rPr>${text(` ${note}`)}</r>` : "";
                return `<c r="${column}${row}" s="${style}" t="inlineStr"><is>${run(`${value} `, false)}${run(unit, true)}${noteRun}</is></c>`;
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

        fullRow(6, "Evaporator Specification Sheet", 16, 17, 21);
        const header = [
            ["Customer:", project.customer], ["Project Name:", project.projectName],
            ["Quote #:", project.quoteNumber], ["Unit Location:", unit.location], ["Unit Tag:", unit.tag]
        ];
        header.forEach(([label, value], index) => {
            const row = 8 + index;
            addRow(row, [cell("B", row, label, 15), cell("C", row, value, 19), cell("D", row, "", 25), cell("E", row, "", 25)]);
            merges.push(`C${row}:E${row}`);
        });

        let row = 14;
        // Two-column section: [leftLabel, leftValue, leftUnit, rightLabel, rightValue, rightUnit]
        const section = (title, lines) => {
            fullRow(row, title, 31, 31, 13.5);
            merges.push(`A${row}:J${row}`);
            row += 2;
            for (const [leftLabel, leftValue, leftUnit, rightLabel, rightValue, rightUnit, leftNote, rightNote] of lines) {
                const cells = [];
                if (leftLabel) {
                    cells.push(cell("A", row, leftLabel, 32), cell("B", row, "", 32),
                        cell("C", row, leftValue, 41, leftValue === "N/A" ? "" : leftUnit, leftNote),
                        cell("D", row, "", 41), cell("E", row, "", 41));
                    merges.push(`A${row}:B${row}`, `C${row}:E${row}`);
                }
                if (rightLabel) {
                    cells.push(cell("G", row, rightLabel, 32), cell("H", row, "", 32),
                        cell("I", row, rightValue, 41, rightValue === "N/A" ? "" : rightUnit, rightNote), cell("J", row, "", 41));
                    merges.push(`G${row}:H${row}`, `I${row}:J${row}`);
                }
                addRow(row++, cells);
            }
            row += 1;
        };

        const design = spec.designConditions;
        section("DESIGN CONDITIONS", [
            ["Room Load", design.roomLoad, "Tons", "Tons per Air Unit", design.tonsPerUnit, "Tons"],
            ["Number of Units", design.numberOfUnits, "", "BTUH per Air Unit", design.btuhPerUnit, "BTUH"],
            ["Room Temperature", design.roomTemperature, "°F", "Target Coil Capacity", design.targetCoilCapacity, "BTUH/TD"],
            ["Target Air to Coil DT", design.targetTd, "°F", "Coil Rating Condition", design.ratingCondition, ""],
            ["Coil Temperature", design.coilTemperature, "°F", "Max Coil Face Velocity", design.maxFaceVelocity, "ft/min"],
            ["Refrigerant", design.refrigerant]
        ]);

        const actual = spec.actual;
        section("ACTUAL CAPACITY", [
            ["Rated Coil Capacity", actual.ratedCapacity, "BTUH/TD", "External Static Pressure", actual.esp, '" W.C.'],
            ["BTUH per Air Unit", actual.btuhPerUnit, "BTUH", "Air Flow Rate", actual.airFlow, "cfm"],
            ["Tons / Air Unit (Traditional)", actual.tonsTraditional, "Tons", "Face Velocity", actual.faceVelocity, "fpm"],
            ["Tons / Air Unit (DTM)", actual.tonsDtm, "Tons",
                ...(actual.moistureRemoval === undefined ? [] : ["Moisture Removal", actual.moistureRemoval, "lb/hr", undefined, actual.moistureRemovalHumidity])],
            // CF and FL: fan speed and bhp required at the external static pressure above.
            ...(actual.totalStaticPressure === undefined ? [] : [
                ["Internal Pressure Drop", actual.internalDrop, '" W.C.', "Total Static Pressure", actual.totalStaticPressure, '" W.C.'],
                ["Required Fan Speed", actual.fanRpm, "rpm", "Required BHP per Fan", actual.bhpPerFan, "bhp"]
            ])
        ]);

        const coil = spec.coil;
        const coilLeft = [
            ["Model", coil.model],
            ...(coil.handArrangement ? [["Hand Arrangement", coil.handArrangement]] : []),
            ["Unit Type", coil.unitType],
            ["Tube Diameter", coil.tubeDiameter],
            ["Cooling Material", coil.material],
            ["Cooling Rows Deep", coil.rows],
            ["Fins Per Inch", coil.fpi],
            ["Variable FPI", coil.variableFpi],
            ["Coil Face Area ft²", coil.faceArea],
            ["Coil Surface Area ft²", coil.surfaceArea],
            ["Coil Volume ft³", coil.volume],
            ...(coil.charge === undefined ? [] : [["R717 Refrigerant Wt (lb)", coil.charge]])
        ];
        const coilRight = [
            ["Est. Shipping Weight Lbs", coil.weight],
            ["Fan Diameter", coil.fanDiameter],
            ["Fan Type", coil.fanType],
            ["Number of Fans", coil.fans],
            ["Fan HP", coil.fanHp],
            ["Motor HP", coil.motorHp],
            ["Motor Speed rpm", coil.motorRpm],
            ["Motor Description", coil.motorDescription],
            ["Unit Width (in)", coil.width],
            ["Unit Length (in)", coil.length],
            ["Unit Height (in)", coil.height]
        ];
        section("COIL DESCRIPTION", coilLeft.map((left, index) =>
            coilRight[index] ? [left[0], left[1], "", coilRight[index][0], coilRight[index][1]] : [left[0], left[1]]
        ));

        const defrost = spec.defrost;
        section("COIL CIRCUITING AND DEFROST", [
            ["Defrost Type", defrost.defrostType],
            ["Refrigerant Feed", defrost.feed],
            ["Coil Connection Hand", defrost.hand]
        ]);

        const electrical = spec.electrical;
        section("ELECTRICAL DATA", [
            ["Motor Voltage", electrical.voltage],
            ["Motor(s) FLA per Fan", electrical.flaPerFan],
            ["Motor(s) FLA Total", electrical.flaTotal],
            ["Motor Wiring", electrical.wiring]
        ]);

        const headerRows = templateXml.match(/<row r="1"[\s\S]*?(?=<row r="6")/)?.[0];
        if (!headerRows) throw new Error("The quote template header rows could not be found.");
        const mergeXml = `<mergeCells count="${merges.length}">${merges.map(ref => `<mergeCell ref="${ref}"/>`).join("")}</mergeCells>`;
        // Column widths stay as in the Item EC sheet so the sheet is the same size and the logo is not stretched.
        return templateXml
            .replace(/<dimension ref="[^"]*"\/>/, `<dimension ref="A1:J${row}"/>`)
            .replace(/<mergeCells[\s\S]*?<\/mergeCells>/, "")
            .replace(/<sheetData>[\s\S]*<\/sheetData>/, () => `<sheetData>${headerRows}${rows.join("")}</sheetData>${mergeXml}`);
    }

    async function makeItemSheets(files, project, units, itemSheet) {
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
                ? makeEvaporatorSheet(templateXml, project, unit)
                : makeItemEcSheet(templateXml, project, unit));
        }

        await updateWorkbookProperties(
            files,
            Array.from(sheets.getElementsByTagNameNS(mainNamespace, "sheet"))
                .map(sheet => sheet.getAttribute("name"))
        );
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
        templateUrl.searchParams.set("v", "c691819964");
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
        replaceZipEntryText(
            quoteSheet,
            makeQuoteSheet(await readZipEntryText(quoteSheet), project, units, exportDate)
        );
        await makeItemSheets(files, project, units, itemSheet);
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
