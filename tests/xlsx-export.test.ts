import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { buildXlsxWorkbook } from '../src/lib/export/xlsx-builder';
import { FULL_AUDIT_HEADERS, NINE_COL_HEADERS } from '../src/lib/export/tsv-builder';
import { WorkspaceRow } from '../src/lib/types';

describe('xlsx-export', () => {
  it('produces exact 9-column headers and live =LEN() formulas', async () => {
    const rows: WorkspaceRow[] = [
      {
        input: { id: '1', pageName: 'Home', url: 'https://example.com/' },
        crawl: {
          status: 'measured',
          httpStatus: 200,
          finalUrl: 'https://example.com/',
          oldTitle: 'Old Home Title',
          oldTitleLength: 14,
          oldMetaDescription: 'Old meta description here',
          oldMetaLength: 25,
          h1: 'Welcome',
          headings: [],
          breadcrumbs: [],
          schemaTypes: [],
          bodyExcerpt: '',
          detectedBrand: 'Grand',
          detectedLocation: 'Miami',
        },
        strategy: {
          section: 'Home',
          recommendation: 'Brand + location',
          userEdited: false,
        },
        generated: {
          keywordFocus: 'Grand Hotel Miami',
          newTitle: 'Discover The Grand Hotel in Miami | Official Site',
          newTitleLength: 49,
          newTitlePixels: 420,
          newMetaDescription:
            'Discover The Grand Hotel in Miami. Enjoy spacious suites, rooftop dining, and warm hospitality steps from the waterfront.',
          newMetaLength: 121,
          newMetaPixels: 740,
          ctaUsed: 'Discover',
          engine: 'deterministic',
          violations: [],
        },
      },
    ];

    const buffer = await buildXlsxWorkbook(rows, '9-col');
    const wb = new ExcelJS.Workbook();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await wb.xlsx.load(buffer as any);
    const sheet = wb.worksheets[0];

    const headerValues = (sheet.getRow(1).values as unknown[]).slice(1);
    expect(headerValues).toEqual([...NINE_COL_HEADERS]);

    const row2 = sheet.getRow(2);
    expect((row2.getCell(3).value as { formula?: string }).formula).toBe('LEN(B2)');
    expect((row2.getCell(5).value as { formula?: string }).formula).toBe('LEN(D2)');
    expect((row2.getCell(7).value as { formula?: string }).formula).toBe('LEN(F2)');
    expect((row2.getCell(9).value as { formula?: string }).formula).toBe('LEN(H2)');

    // Also verify 11-column Full Audit Sheet export
    const fullBuffer = await buildXlsxWorkbook(rows, 'full');
    const fullWb = new ExcelJS.Workbook();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await fullWb.xlsx.load(fullBuffer as any);
    const fullSheet = fullWb.worksheets[0];
    const fullHeaders = (fullSheet.getRow(1).values as unknown[]).slice(1);
    expect(fullHeaders).toEqual([...FULL_AUDIT_HEADERS]);
    expect(fullHeaders).toHaveLength(11);
    const fullRow2 = fullSheet.getRow(2);
    expect((fullRow2.getCell(5).value as { formula?: string }).formula).toBe('LEN(D2)');
    expect((fullRow2.getCell(7).value as { formula?: string }).formula).toBe('LEN(F2)');
    expect((fullRow2.getCell(9).value as { formula?: string }).formula).toBe('LEN(H2)');
    expect((fullRow2.getCell(11).value as { formula?: string }).formula).toBe('LEN(J2)');
  });
});
