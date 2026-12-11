import fs from 'fs';
import path from 'path';

const DATA_DIR = path.resolve(__dirname, '..', 'data');

/**
 * Expands deterministic boundary tokens like REPEAT:A:255 or SPACES:5
 * so external CSV/JSON test data remains clean and human-readable.
 */
export function expandDataToken(raw: string): string {
  if (typeof raw !== 'string') return raw;
  const repeatMatch = raw.match(/^REPEAT:(.):(\d+)$/);
  if (repeatMatch) {
    return repeatMatch[1].repeat(Number(repeatMatch[2]));
  }
  const spacesMatch = raw.match(/^SPACES:(\d+)$/);
  if (spacesMatch) {
    return ' '.repeat(Number(spacesMatch[1]));
  }
  return raw;
}

export function loadJsonDataset<T>(filename: string): T[] {
  const fullPath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`JSON test dataset not found: ${fullPath}`);
  }
  const content = fs.readFileSync(fullPath, 'utf8');
  const parsed = JSON.parse(content);
  if (!Array.isArray(parsed)) {
    throw new Error(`Expected JSON array in ${filename}`);
  }
  return parsed as T[];
}

/**
 * RFC-4180 compliant CSV parser supporting quoted fields, escaped quotes (""),
 * and commas inside quoted values.
 */
export function parseCsv(content: string): Record<string, string>[] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  const normalized = content.replace(/^\uFEFF/, '');
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (ch === '\n') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  const nonEmptyRows = rows.filter((r) => !(r.length === 1 && r[0].trim() === ''));
  if (nonEmptyRows.length < 2) {
    return [];
  }

  const headers = nonEmptyRows[0].map((h) => h.trim());
  return nonEmptyRows.slice(1).map((cols) => {
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = expandDataToken(cols[idx] ?? '');
    });
    return record;
  });
}

export function loadCsvDataset<T extends Record<string, string>>(filename: string): T[] {
  const fullPath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`CSV test dataset not found: ${fullPath}`);
  }
  const content = fs.readFileSync(fullPath, 'utf8');
  return parseCsv(content) as T[];
}
