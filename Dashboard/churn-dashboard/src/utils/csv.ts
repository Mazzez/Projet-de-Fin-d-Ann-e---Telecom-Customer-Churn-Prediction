// =====================================================================
// CSV export — utilitaire pour télécharger une liste typée en CSV
// =====================================================================

const escapeCell = (v: unknown): string => {
  if (v === null || v === undefined) return "";
  const s = String(v);
  if (/[",\n;]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
};

export interface CsvColumn<T> {
  key: keyof T | string;
  header: string;
  /** Optionnel : transformer la valeur avant l'export */
  format?: (row: T) => unknown;
}

export const exportCsv = <T extends object>(
  filename: string,
  columns: CsvColumn<T>[],
  rows: T[],
): void => {
  const sep = ";"; // Excel-FR friendly
  const header = columns.map((c) => escapeCell(c.header)).join(sep);
  const body = rows
    .map((row) =>
      columns
        .map((c) => escapeCell(c.format ? c.format(row) : row[c.key as keyof T]))
        .join(sep),
    )
    .join("\n");
  const csv = `﻿${header}\n${body}`; // BOM pour Excel

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
