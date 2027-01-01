const encoder = new TextEncoder();

const CRC32_TABLE = (() => {
	const table = new Uint32Array(256);
	for (let i = 0; i < 256; i += 1) {
		let c = i;
		for (let j = 0; j < 8; j += 1) {
			c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
		}
		table[i] = c >>> 0;
	}
	return table;
})();

function crc32(bytes) {
	let crc = 0xffffffff;
	for (let i = 0; i < bytes.length; i += 1) {
		crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
	}
	return (crc ^ 0xffffffff) >>> 0;
}

function escapeXml(value) {
	return String(value ?? "")
		.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&apos;");
}

function columnLetter(indexZeroBased) {
	let n = indexZeroBased + 1;
	let result = "";
	while (n > 0) {
		const remainder = (n - 1) % 26;
		result = String.fromCharCode(65 + remainder) + result;
		n = Math.floor((n - 1) / 26);
	}
	return result;
}

function stringCell(colIndex, rowNumber, value, styleIndex) {
	const ref = `${columnLetter(colIndex)}${rowNumber}`;
	const safe = escapeXml(value);
	return `<c r="${ref}" t="inlineStr" s="${styleIndex}"><is><t xml:space="preserve">${safe}</t></is></c>`;
}

function numberCell(colIndex, rowNumber, value, styleIndex) {
	const ref = `${columnLetter(colIndex)}${rowNumber}`;
	const numeric = Number(value) || 0;
	return `<c r="${ref}" s="${styleIndex}"><v>${numeric}</v></c>`;
}

function createZip(entries) {
	const localChunks = [];
	const centralChunks = [];
	let offset = 0;

	for (const entry of entries) {
		const nameBytes = encoder.encode(entry.name);
		const dataBytes =
			entry.data instanceof Uint8Array ? entry.data : encoder.encode(entry.data);
		const checksum = crc32(dataBytes);
		const size = dataBytes.length;

		// Local file header (30 bytes + filename)
		const localHeader = new Uint8Array(30 + nameBytes.length);
		const lv = new DataView(localHeader.buffer);
		lv.setUint32(0, 0x04034b50, true); // signature
		lv.setUint16(4, 20, true); // version needed (2.0)
		lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
		lv.setUint16(8, 0, true); // compression: store
		lv.setUint16(10, 0, true); // mod time
		lv.setUint16(12, 0x5621, true); // mod date
		lv.setUint32(14, checksum, true);
		lv.setUint32(18, size, true);
		lv.setUint32(22, size, true);
		lv.setUint16(26, nameBytes.length, true);
		lv.setUint16(28, 0, true); // extra length
		localHeader.set(nameBytes, 30);

		localChunks.push(localHeader, dataBytes);

		// Central directory header (46 bytes + filename)
		const centralHeader = new Uint8Array(46 + nameBytes.length);
		const cv = new DataView(centralHeader.buffer);
		cv.setUint32(0, 0x02014b50, true); // signature
		cv.setUint16(4, 20, true); // version made by
		cv.setUint16(6, 20, true); // version needed
		cv.setUint16(8, 0x0800, true); // UTF-8 filename flag
		cv.setUint16(10, 0, true); // compression: store
		cv.setUint16(12, 0, true); // mod time
		cv.setUint16(14, 0x5621, true); // mod date
		cv.setUint32(16, checksum, true);
		cv.setUint32(20, size, true);
		cv.setUint32(24, size, true);
		cv.setUint16(28, nameBytes.length, true);
		cv.setUint16(30, 0, true); // extra length
		cv.setUint16(32, 0, true); // comment length
		cv.setUint16(34, 0, true); // disk number
		cv.setUint16(36, 0, true); // internal attrs
		cv.setUint32(38, 0, true); // external attrs
		cv.setUint32(42, offset, true); // relative offset of local header
		centralHeader.set(nameBytes, 46);

		centralChunks.push(centralHeader);
		offset += localHeader.length + dataBytes.length;
	}

	const centralSize = centralChunks.reduce((sum, chunk) => sum + chunk.length, 0);
	const eocd = new Uint8Array(22);
	const ev = new DataView(eocd.buffer);
	ev.setUint32(0, 0x06054b50, true); // signature
	ev.setUint16(4, 0, true); // disk number
	ev.setUint16(6, 0, true); // start disk
	ev.setUint16(8, entries.length, true); // entries on this disk
	ev.setUint16(10, entries.length, true); // total entries
	ev.setUint32(12, centralSize, true);
	ev.setUint32(16, offset, true);
	ev.setUint16(20, 0, true); // comment length

	const totalSize = offset + centralSize + eocd.length;
	const output = new Uint8Array(totalSize);
	let cursor = 0;
	for (const chunk of localChunks) {
		output.set(chunk, cursor);
		cursor += chunk.length;
	}
	for (const chunk of centralChunks) {
		output.set(chunk, cursor);
		cursor += chunk.length;
	}
	output.set(eocd, cursor);
	return output;
}

const HEADERS = [
	"#",
	"Attendee Name",
	"Student ID",
	"Department",
	"Program / Major",
	"Year Level",
	"Time In",
	"Time Out",
	"Status",
];

const MIN_COL_WIDTHS = [6, 28, 15, 14, 28, 13, 13, 13, 14];
const MAX_COL_WIDTHS = [8, 48, 24, 20, 48, 18, 16, 16, 18];

/** Build a spec-compliant formatted OOXML (.xlsx) attendance report workbook. */
export function buildAttendanceXlsx(report, attendees = [], filterLabel = "All Departments") {
	const safeAttendees = Array.isArray(attendees) ? attendees : [];
	const completedCount = safeAttendees.filter(
		(row) => row.status === "Completed" || (row.timeIn && row.timeOut)
	).length;

	const colWidths = HEADERS.map((header, idx) =>
		Math.max(MIN_COL_WIDTHS[idx], header.length + 4)
	);
	const trackWidth = (idx, text) => {
		const len = String(text ?? "").length + 4;
		colWidths[idx] = Math.min(MAX_COL_WIDTHS[idx], Math.max(colWidths[idx], len));
	};

	const metadataRows = [
		{ labelA: "Event", valueA: report?.eventName || "—", labelB: "Date", valueB: report?.date || "—" },
		{ labelA: "Schedule", valueA: report?.time || "—", labelB: "Filter", valueB: filterLabel || "All Departments" },
		{ labelA: "Total Attendees", valueA: safeAttendees.length, labelB: "Completed (IN & OUT)", valueB: completedCount },
	];

	safeAttendees.forEach((row, idx) => {
		trackWidth(0, idx + 1);
		trackWidth(1, row.fullName || "");
		trackWidth(2, row.studentId || "");
		trackWidth(3, row.department || "");
		trackWidth(4, row.programMajor || "");
		trackWidth(5, row.yearLevel || "");
		trackWidth(6, row.timeIn || "—");
		trackWidth(7, row.timeOut || "—");
		trackWidth(8, row.status || (row.timeIn && row.timeOut ? "Completed" : "Checked In"));
	});

	const colsXml = colWidths
		.map(
			(width, idx) =>
				`<col min="${idx + 1}" max="${idx + 1}" width="${width}" customWidth="1"/>`
		)
		.join("");

	const rowsXml = [];

	// Row 1: Report title
	rowsXml.push(
		`<row r="1" ht="26" customHeight="1">${stringCell(
			0,
			1,
			"WESTMEAD INTERNATIONAL SCHOOL — EVENT ATTENDANCE REPORT",
			1
		)}</row>`
	);

	// Rows 2-4: Metadata summary (labels merged A:B and F:G; values merged C:E and H:I)
	metadataRows.forEach((meta, i) => {
		const r = i + 2;
		const cells = [
			stringCell(0, r, meta.labelA, 2),
			stringCell(1, r, "", 2),
			typeof meta.valueA === "number"
				? numberCell(2, r, meta.valueA, 3)
				: stringCell(2, r, meta.valueA, 3),
			stringCell(3, r, "", 3),
			stringCell(4, r, "", 3),
			stringCell(5, r, meta.labelB, 2),
			stringCell(6, r, "", 2),
			typeof meta.valueB === "number"
				? numberCell(7, r, meta.valueB, 3)
				: stringCell(7, r, meta.valueB, 3),
			stringCell(8, r, "", 3),
		];
		rowsXml.push(`<row r="${r}" ht="20" customHeight="1">${cells.join("")}</row>`);
	});

	// Row 5: Blank spacer
	rowsXml.push(`<row r="5" ht="10" customHeight="1"/>`);

	// Row 6: Table headers
	const headerCells = HEADERS.map((title, idx) => stringCell(idx, 6, title, 4));
	rowsXml.push(`<row r="6" ht="24" customHeight="1">${headerCells.join("")}</row>`);

	// Rows 7+: Individual attendees in alphabetical order
	safeAttendees.forEach((row, idx) => {
		const r = idx + 7;
		const shaded = idx % 2 === 1;
		const leftStyle = shaded ? 6 : 5;
		const centerStyle = shaded ? 8 : 7;
		const statusText = row.status || (row.timeIn && row.timeOut ? "Completed" : "Checked In");

		const cells = [
			numberCell(0, r, idx + 1, centerStyle),
			stringCell(1, r, row.fullName || "—", leftStyle),
			stringCell(2, r, row.studentId || "—", centerStyle),
			stringCell(3, r, row.department || "—", centerStyle),
			stringCell(4, r, row.programMajor || "—", leftStyle),
			stringCell(5, r, row.yearLevel || "—", centerStyle),
			stringCell(6, r, row.timeIn || "—", centerStyle),
			stringCell(7, r, row.timeOut || "—", centerStyle),
			stringCell(8, r, statusText, centerStyle),
		];
		rowsXml.push(`<row r="${r}" ht="20" customHeight="1">${cells.join("")}</row>`);
	});

	const lastRow = Math.max(6, safeAttendees.length + 6);

	const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

	const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

	const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Attendance Report" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

	const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

	// Fills 0 (none) and 1 (gray125) are required by Excel/WPS; custom fills start at index 2.
	const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="4">
    <font><sz val="10"/><color rgb="FF2D1B20"/><name val="Calibri"/></font>
    <font><b/><sz val="13"/><color rgb="FF67132C"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF67132C"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="5">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF67132C"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFCF8F9"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF6E5E9"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD8CBD0"/></left>
      <right style="thin"><color rgb="FFD8CBD0"/></right>
      <top style="thin"><color rgb="FFD8CBD0"/></top>
      <bottom style="thin"><color rgb="FFD8CBD0"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="9">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
  </cellXfs>
  <cellStyles count="1">
    <cellStyle name="Normal" xfId="0" builtinId="0"/>
  </cellStyles>
</styleSheet>`;

	const sheet1Xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <dimension ref="A1:I${lastRow}"/>
  <sheetViews>
    <sheetView workbookViewId="0">
      <pane ySplit="6" topLeftCell="A7" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>${colsXml}</cols>
  <sheetData>${rowsXml.join("")}</sheetData>
  <mergeCells count="13">
    <mergeCell ref="A1:I1"/>
    <mergeCell ref="A2:B2"/>
    <mergeCell ref="C2:E2"/>
    <mergeCell ref="F2:G2"/>
    <mergeCell ref="H2:I2"/>
    <mergeCell ref="A3:B3"/>
    <mergeCell ref="C3:E3"/>
    <mergeCell ref="F3:G3"/>
    <mergeCell ref="H3:I3"/>
    <mergeCell ref="A4:B4"/>
    <mergeCell ref="C4:E4"/>
    <mergeCell ref="F4:G4"/>
    <mergeCell ref="H4:I4"/>
  </mergeCells>
  <pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>
  <pageSetup orientation="landscape" paperSize="9" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;

	return createZip([
		{ name: "[Content_Types].xml", data: contentTypesXml },
		{ name: "_rels/.rels", data: relsXml },
		{ name: "xl/workbook.xml", data: workbookXml },
		{ name: "xl/_rels/workbook.xml.rels", data: workbookRelsXml },
		{ name: "xl/styles.xml", data: stylesXml },
		{ name: "xl/worksheets/sheet1.xml", data: sheet1Xml },
	]);
}
