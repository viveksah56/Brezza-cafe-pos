import { deflateRawSync } from "node:zlib";
import { EXCEL_COLORS } from "../branding/document-colors.js";
import { sanitizeSpreadsheetText } from "../security/spreadsheet-sanitizer.js";

export interface ExcelColumnDefinition<T> {
  header: string;
  key: string;
  width: number;
  value: (record: T, index: number) => unknown;
  numberFormat?: string;
  alignment?: "left" | "center" | "right";
  isNumeric?: boolean;
}

interface InternalCell {
  value: string | number;
  isNumeric: boolean;
  styleIndex: number;
}

interface InternalSheet {
  name: string;
  title: string;
  subtitle: string;
  columnWidths: number[];
  headers: string[];
  rows: InternalCell[][];
}

export interface BrezzaWorksheet {
  readonly name: string;
  readonly rowCount: number;
}

export interface BrezzaWorkbook {
  creator: string;
  created: Date;
  readonly worksheets: BrezzaWorksheet[];
  readonly xlsx: {
    writeBuffer(): Promise<Buffer>;
  };
  /** @internal */
  _addSheet(sheet: InternalSheet): BrezzaWorksheet;
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
    // Strip XML 1.0 invalid control characters
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

function colLetter(col1Based: number): string {
  let n = col1Based;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

// Precomputed CRC-32 table (IEEE 802.3) for standard ZIP framing
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries: ReadonlyArray<{ name: string; data: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const uncompressed = entry.data;
    const compressed = deflateRawSync(uncompressed, { level: 6 });
    const crc = crc32(uncompressed);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // Local file header signature
    localHeader.writeUInt16LE(20, 4); // Version needed (2.0)
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(8, 8); // Compression method: DEFLATE
    localHeader.writeUInt16LE(0, 10); // Mod time
    localHeader.writeUInt16LE(0, 12); // Mod date
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(uncompressed.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // Extra field length

    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // Central dir signature
    centralHeader.writeUInt16LE(20, 4); // Version made by
    centralHeader.writeUInt16LE(20, 6); // Version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(8, 10); // DEFLATE
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(uncompressed.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // End of central directory signature
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

/**
 * Style indices in xl/styles.xml:
 * 0: default
 * 1: Title (bold 14pt, primary color)
 * 2: Subtitle (10pt, muted color)
 * 3: Header (bold 10pt white on primary fill)
 * 4: Data left (even row)
 * 5: Data right (even row)
 * 6: Data left (odd / striped row)
 * 7: Data right (odd / striped row)
 */
function buildStylesXml(): string {
  const primary = EXCEL_COLORS.primary;
  const muted = EXCEL_COLORS.mutedText;
  const white = EXCEL_COLORS.white;
  const alt = EXCEL_COLORS.alternateRow;
  const border = EXCEL_COLORS.border;

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="4">
    <font><sz val="10"/><name val="Calibri"/></font>
    <font><b/><sz val="14"/><color rgb="${primary}"/><name val="Calibri"/></font>
    <font><sz val="10"/><color rgb="${muted}"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="${white}"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="${primary}"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="${alt}"/></patternFill></fill>
  </fills>
  <borders count="3">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border><left/><right/><top/><bottom style="thin"><color rgb="${border}"/></bottom><diagonal/></border>
    <border><left/><right/><top/><bottom style="hair"><color rgb="${border}"/></bottom><diagonal/></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="8">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="2" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="2" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="2" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="2" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;
}

function buildWorksheetXml(sheet: InternalSheet): string {
  const colsXml =
    sheet.columnWidths.length > 0
      ? `<cols>${sheet.columnWidths
          .map(
            (w, idx) =>
              `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`,
          )
          .join("")}</cols>`
      : "";

  const rowsXml: string[] = [];
  // Row 1: Title
  rowsXml.push(
    `<row r="1"><c r="A1" t="inlineStr" s="1"><is><t>${xmlEscape(sheet.title)}</t></is></c></row>`,
  );
  // Row 2: Subtitle
  rowsXml.push(
    `<row r="2"><c r="A2" t="inlineStr" s="2"><is><t>${xmlEscape(sheet.subtitle)}</t></is></c></row>`,
  );
  // Row 4: Headers
  if (sheet.headers.length > 0) {
    const headerCells = sheet.headers
      .map(
        (h, idx) =>
          `<c r="${colLetter(idx + 1)}4" t="inlineStr" s="3"><is><t>${xmlEscape(h)}</t></is></c>`,
      )
      .join("");
    rowsXml.push(`<row r="4" ht="24" customHeight="1">${headerCells}</row>`);
  }

  // Row 5+: Data
  for (let r = 0; r < sheet.rows.length; r++) {
    const rowNum = 5 + r;
    const cells = sheet.rows[r]!;
    const cellXml = cells
      .map((cell, cIdx) => {
        const ref = `${colLetter(cIdx + 1)}${rowNum}`;
        if (cell.isNumeric && typeof cell.value === "number") {
          return `<c r="${ref}" s="${cell.styleIndex}"><v>${cell.value}</v></c>`;
        }
        return `<c r="${ref}" t="inlineStr" s="${cell.styleIndex}"><is><t>${xmlEscape(String(cell.value))}</t></is></c>`;
      })
      .join("");
    rowsXml.push(`<row r="${rowNum}">${cellXml}</row>`);
  }

  const autoFilterXml =
    sheet.headers.length > 0
      ? `<autoFilter ref="A4:${colLetter(sheet.headers.length)}${4 + sheet.rows.length}"/>`
      : "";

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews>
    <sheetView workbookViewId="0">
      <pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="18"/>
  ${colsXml}
  <sheetData>${rowsXml.join("")}</sheetData>
  ${autoFilterXml}
  <pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;
}

export function createWorkbook(creator = "Brezza Café POS"): BrezzaWorkbook {
  const internalSheets: InternalSheet[] = [];
  const publicSheets: BrezzaWorksheet[] = [];

  const workbook: BrezzaWorkbook = {
    creator,
    created: new Date(),
    worksheets: publicSheets,
    _addSheet(sheet: InternalSheet): BrezzaWorksheet {
      internalSheets.push(sheet);
      const handle: BrezzaWorksheet = {
        name: sheet.name,
        rowCount: sheet.rows.length,
      };
      publicSheets.push(handle);
      return handle;
    },
    xlsx: {
      async writeBuffer(): Promise<Buffer> {
        const sheets =
          internalSheets.length > 0
            ? internalSheets
            : [
                {
                  name: "Sheet1",
                  title: "Report",
                  subtitle: "",
                  columnWidths: [20],
                  headers: [],
                  rows: [],
                },
              ];

        const sheetOverrides = sheets
          .map(
            (_, idx) =>
              `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
          )
          .join("");

        const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheetOverrides}
</Types>`;

        const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

        const sheetRefsXml = sheets
          .map(
            (s, idx) =>
              `<sheet name="${xmlEscape(s.name)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`,
          )
          .join("");

        const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${sheetRefsXml}</sheets>
</workbook>`;

        const sheetRelsXml = sheets
          .map(
            (_, idx) =>
              `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`,
          )
          .join("");

        const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${sheetRelsXml}
  <Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

        const entries: Array<{ name: string; data: Buffer }> = [
          { name: "[Content_Types].xml", data: Buffer.from(contentTypesXml, "utf8") },
          { name: "_rels/.rels", data: Buffer.from(rootRelsXml, "utf8") },
          { name: "xl/workbook.xml", data: Buffer.from(workbookXml, "utf8") },
          { name: "xl/_rels/workbook.xml.rels", data: Buffer.from(workbookRelsXml, "utf8") },
          { name: "xl/styles.xml", data: Buffer.from(buildStylesXml(), "utf8") },
        ];

        sheets.forEach((sheet, idx) => {
          entries.push({
            name: `xl/worksheets/sheet${idx + 1}.xml`,
            data: Buffer.from(buildWorksheetXml(sheet), "utf8"),
          });
        });

        return buildZipBuffer(entries);
      },
    },
  };

  return workbook;
}

export function addStyledSheet<T>(
  workbook: BrezzaWorkbook,
  options: {
    name: string;
    title: string;
    subtitle?: string;
    columns: readonly ExcelColumnDefinition<T>[];
    rows: readonly T[];
  },
): BrezzaWorksheet {
  const safeName = options.name.replace(/[\\/*?:[\]]/g, "-").slice(0, 31);
  const title = sanitizeSpreadsheetText(options.title);
  const subtitle = sanitizeSpreadsheetText(
    options.subtitle ?? `Generated ${new Date().toISOString()} · Currency: NPR`,
  );

  const builtRows: InternalCell[][] = options.rows.map((record, rowIndex) => {
    const isOdd = rowIndex % 2 === 1;
    return options.columns.map((col) => {
      const raw = col.value(record, rowIndex);
      const isNum = Boolean(col.isNumeric && typeof raw === "number" && Number.isFinite(raw));
      const isRight = (col.alignment ?? (col.isNumeric ? "right" : "left")) === "right";
      const styleIndex = isOdd ? (isRight ? 7 : 6) : isRight ? 5 : 4;
      return {
        value: isNum ? (raw as number) : sanitizeSpreadsheetText(raw),
        isNumeric: isNum,
        styleIndex,
      };
    });
  });

  return workbook._addSheet({
    name: safeName,
    title,
    subtitle,
    columnWidths: options.columns.map((c) => c.width),
    headers: options.columns.map((c) => sanitizeSpreadsheetText(c.header)),
    rows: builtRows,
  });
}

export function addMetadataSheet(
  workbook: BrezzaWorkbook,
  metadata: Record<string, string | number>,
): BrezzaWorksheet {
  const rows = Object.entries(metadata).map(([field, value]) => ({
    field,
    value,
  }));
  return addStyledSheet(workbook, {
    name: "Metadata",
    title: "Report Metadata & Export Audit",
    columns: [
      { header: "Property", key: "field", width: 28, value: (r) => r.field },
      { header: "Value", key: "value", width: 48, value: (r) => r.value },
    ],
    rows,
  });
}
