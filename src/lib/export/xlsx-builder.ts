import ExcelJS from 'exceljs';
import { WorkspaceRow } from '../types';
import { ExportMode, FULL_AUDIT_HEADERS, NINE_COL_HEADERS } from './tsv-builder';

export async function buildXlsxWorkbook(
  rows: WorkspaceRow[],
  mode: ExportMode = '9-col'
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'MetaCraft Studio';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('MetaCraft Export', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  const headers = mode === '9-col' ? [...NINE_COL_HEADERS] : [...FULL_AUDIT_HEADERS];
  const headerRow = sheet.addRow(headers);

  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E293B' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FF475569' } },
    };
  });
  headerRow.height = 28;

  // Column letter offset: in 9-col mode, B=2, D=4, F=6, H=8.
  // In full mode, 2 prefix cols (Pages, Url) -> D=4, F=6, H=8, J=10.
  const colLetters =
    mode === '9-col'
      ? { oldTitle: 'B', newTitle: 'D', oldMeta: 'F', newMeta: 'H' }
      : { oldTitle: 'D', newTitle: 'F', oldMeta: 'H', newMeta: 'J' };

  rows.forEach((row, idx) => {
    const excelRowNum = idx + 2;
    const oldTitle = row.crawl?.oldTitle || '';
    const oldMeta = row.crawl?.oldMetaDescription || '';
    const kw = row.generated?.keywordFocus || '';
    const newTitle = row.generated?.newTitle || '';
    const newMeta = row.generated?.newMetaDescription || '';

    const nineValues = [
      kw,
      oldTitle,
      { formula: `LEN(${colLetters.oldTitle}${excelRowNum})`, result: oldTitle.length },
      newTitle,
      { formula: `LEN(${colLetters.newTitle}${excelRowNum})`, result: newTitle.length },
      oldMeta,
      { formula: `LEN(${colLetters.oldMeta}${excelRowNum})`, result: oldMeta.length },
      newMeta,
      { formula: `LEN(${colLetters.newMeta}${excelRowNum})`, result: newMeta.length },
    ];

    const rowValues =
      mode === '9-col'
        ? nineValues
        : [
            row.input.pageName,
            row.input.url,
            ...nineValues,
          ];

    const addedRow = sheet.addRow(rowValues);
    addedRow.alignment = { vertical: 'top', wrapText: true };

    const offset = mode === '9-col' ? 0 : 2;
    // Apply green/amber/red fills on Length cells
    applyLengthFill(addedRow.getCell(offset + 3), oldTitle.length, 50, 60);
    applyLengthFill(addedRow.getCell(offset + 5), newTitle.length, 56, 60);
    applyLengthFill(addedRow.getCell(offset + 7), oldMeta.length, 140, 160);
    applyLengthFill(addedRow.getCell(offset + 9), newMeta.length, 157, 160);
  });

  // Auto-fit column widths
  if (mode === '9-col') {
    const widths = [26, 38, 10, 42, 10, 52, 10, 55, 10];
    widths.forEach((w, i) => {
      sheet.getColumn(i + 1).width = w;
    });
  } else {
    const widths = [24, 40, 26, 38, 10, 42, 10, 52, 10, 55, 10];
    widths.forEach((w, i) => {
      sheet.getColumn(i + 1).width = w;
    });
  }

  const arrayBuf = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuf);
}

function applyLengthFill(cell: ExcelJS.Cell, len: number, min: number, max: number): void {
  let argb = 'FFFEE2E2'; // red-100
  if (len >= min && len <= max) {
    argb = 'FFDCFCE7'; // green-100
  } else if (len > 0 && ((len >= min - 10 && len < min) || (len > max && len <= max + 10))) {
    argb = 'FFFEF3C7'; // amber-100
  }
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb },
  };
  cell.alignment = { vertical: 'middle', horizontal: 'center' };
}
