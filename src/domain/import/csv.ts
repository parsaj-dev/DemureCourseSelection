// Minimal RFC-4180-ish CSV tokenizer: splits text into rows of fields while respecting
// double-quoted fields (so a quoted course name can contain commas) and escaped quotes ("").
// Field trimming is left to callers so quoted whitespace is preserved.

export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch !== '\r') {
      field += ch;
    }
  }

  row.push(field);
  rows.push(row);

  // Drop blank trailing rows produced by a final newline or empty lines.
  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ''));
}
