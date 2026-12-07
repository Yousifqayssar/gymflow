// Plain academic look for the final graduation project report: black text, Times New Roman,
// 1.5 line spacing, simple bordered tables, page numbers at the bottom. (The weekly reports keep
// their own look in report-lib.js.)
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, ImageRun, Footer,
  AlignmentType, BorderStyle, WidthType, VerticalAlign, LevelFormat, HeadingLevel,
  TabStopType, PageNumber, PageBreak,
} = require('docx');

const FONT = 'Times New Roman';
const MARGIN = { top: 1417, right: 1417, bottom: 1417, left: 1701 }; // 2.5 cm, left 3 cm
const CONTENT_W = 11906 - MARGIN.left - MARGIN.right; // 8788
const IMG = process.env.GF_IMG || path.join(__dirname, 'img');

const run = (text, opts = {}) => new TextRun({ text, font: FONT, ...opts });

// Text with **bold** parts.
function rich(text, base = {}) {
  return String(text).split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((part) =>
    part.startsWith('**') ? run(part.slice(2, -2), { ...base, bold: true }) : run(part, base));
}

const body = { after: 160, line: 360 };
const p = (text) => new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: body, children: rich(text) });
const lead = (text) => new Paragraph({ keepNext: true, spacing: { before: 200, after: 80, line: 360 }, children: [run(text, { bold: true, italics: true })] });
const h1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [run(text)] });
const h2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [run(text)] });
const pageBreak = () => new Paragraph({ children: [new PageBreak()] });
const blank = (after = 0) => new Paragraph({ spacing: { after }, children: [] });

const numberingConfigs = [];
function list(items) {
  const reference = `numbers-${numberingConfigs.length + 1}`;
  numberingConfigs.push({
    reference,
    levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567, hanging: 397 } } } }],
  });
  return items.map((text) => new Paragraph({ numbering: { reference, level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { after: 80, line: 336 }, children: rich(text) }));
}
// Reference list: [1], [2], … with a hanging indent.
function refs(items) {
  const reference = `refs-${numberingConfigs.length + 1}`;
  numberingConfigs.push({
    reference,
    levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '[%1]', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567, hanging: 567 } } } }],
  });
  return items.map((text) => new Paragraph({ numbering: { reference, level: 0 }, spacing: { after: 100, line: 276 }, children: [run(text, { size: 22 })] }));
}
const bullets = (items) => items.map((text) =>
  new Paragraph({ numbering: { reference: 'bullets', level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { after: 80, line: 336 }, children: rich(text) }));

const thin = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const borders = { top: thin, bottom: thin, left: thin, right: thin };

function cell(text, width, { bold = false, size = 20, mono = false } = {}) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders,
    margins: { top: 50, bottom: 50, left: 90, right: 90 },
    verticalAlign: VerticalAlign.CENTER,
    children: [new Paragraph({ spacing: { line: 252 }, children: rich(text, { size, bold, font: mono ? 'Courier New' : FONT }) })],
  });
}

// Widths are given in any unit and scaled to the text width. rows[0] is the header (bold).
function table(widths, rows, { size = 20, boldFirst = false } = {}) {
  const total = widths.reduce((a, b) => a + b, 0);
  const scaled = widths.map((w) => Math.floor((w * CONTENT_W) / total));
  scaled[scaled.length - 1] += CONTENT_W - scaled.reduce((a, b) => a + b, 0);
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: scaled,
    rows: rows.map((cells, r) => new TableRow({
      tableHeader: r === 0,
      cantSplit: true,
      children: cells.map((text, c) => cell(text, scaled[c], { bold: r === 0 || (boldFirst && c === 0), size })),
    })),
  });
}

let tableNo = 0;
const tcap = (text) => {
  tableNo += 1;
  return new Paragraph({ keepNext: true, spacing: { before: 200, after: 80 }, children: [run(`Table ${tableNo}. `, { bold: true, size: 22 }), run(text, { size: 22 })] });
};
const afterTable = () => blank(200);

function code(lines) {
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [CONTENT_W],
    rows: [new TableRow({ children: [new TableCell({
      width: { size: CONTENT_W, type: WidthType.DXA },
      borders,
      margins: { top: 80, bottom: 80, left: 140, right: 140 },
      children: lines.map((l) => new Paragraph({ children: [new TextRun({ text: l, font: 'Courier New', size: 17 })] })),
    })] })],
  });
}

function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

let figure = 0;
function fig(file, widthIn, caption) {
  const full = path.join(IMG, file);
  const { w, h } = pngSize(full);
  const width = Math.round(widthIn * 96);
  const height = Math.round((width * h) / w);
  figure += 1;
  return [
    new Paragraph({ keepNext: true, alignment: AlignmentType.CENTER, spacing: { before: 160 }, children: [new ImageRun({ type: 'png', data: fs.readFileSync(full), transformation: { width, height } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 80, after: 240 }, children: [run(`Figure ${figure}. `, { bold: true, size: 22 }), run(caption, { size: 22 })] }),
  ];
}

function contents(entries) {
  return entries.map(({ text, level, page }) => new Paragraph({
    tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_W, leader: 'dot' }],
    spacing: { before: level === 1 ? 120 : 0, after: 40 },
    indent: { left: level === 1 ? 0 : 440 },
    children: [run(text, { bold: level === 1 }), run(`\t${page ?? ''}`)],
  }));
}

function buildDocument({ title, children }) {
  return new Document({
    creator: 'Yousif Al-Samrre',
    title,
    styles: {
      default: { document: { run: { font: FONT, size: 24 } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { font: FONT, size: 28, bold: true, color: '000000' },
          paragraph: { pageBreakBefore: true, spacing: { before: 0, after: 280 }, keepNext: true, keepLines: true, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { font: FONT, size: 24, bold: true, color: '000000' },
          paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, keepLines: true, outlineLevel: 1 } },
      ],
    },
    numbering: {
      config: [
        { reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567, hanging: 340 } } } }] },
        ...numberingConfigs,
      ],
    },
    sections: [{
      properties: {
        titlePage: true,
        page: { size: { width: 11906, height: 16838 }, margin: { ...MARGIN, header: 708, footer: 708 } },
      },
      footers: {
        first: new Footer({ children: [new Paragraph({ children: [] })] }),
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 22 })] })] }),
      },
      children,
    }],
  });
}

async function writeDocument(doc, out) {
  fs.writeFileSync(out, await Packer.toBuffer(doc));
  console.log(`written ${out} (${figure} figures, ${tableNo} tables)`);
}

module.exports = {
  run, rich, p, lead, h1, h2, pageBreak, blank, list, refs, bullets, table, tcap, afterTable, code, fig, contents, buildDocument, writeDocument, CONTENT_W,
};
