'use client';

function escapePdfText(input: string): string {
  return input
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Generates and downloads a single- or multi-page valid PDF file from structured lines
 * without using window.open(), ensuring safe iframe compatibility.
 */
export function downloadLinesAsPdf({
  filename,
  title,
  subtitle,
  lines,
}: {
  filename: string;
  title: string;
  subtitle: string;
  lines: string[];
}) {
  const safeLines = [
    title,
    subtitle,
    `Generated: ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`,
    '------------------------------------------------------------------------------------------------',
    ...lines,
  ];

  const linesPerPage = 44;
  const pages: string[][] = [];
  for (let i = 0; i < safeLines.length; i += linesPerPage) {
    pages.push(safeLines.slice(i, i + linesPerPage));
  }
  if (pages.length === 0) pages.push(['Empty report']);

  const objects: string[] = [];
  // 1: Catalog, 2: Pages, 3: Font (Courier for crisp tabular columns)
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  const pageObjectIds: number[] = [];
  const nextObjStart = 4;
  pages.forEach((_, idx) => {
    pageObjectIds.push(nextObjStart + idx * 2);
  });

  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`
  );
  objects.push(
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n'
  );

  pages.forEach((pageLines, idx) => {
    const pageId = nextObjStart + idx * 2;
    const contentId = pageId + 1;

    const streamOps: string[] = ['BT', '/F1 9 Tf', '36 760 Td', '15 TL'];
    pageLines.forEach((line, lineIdx) => {
      const escaped = escapePdfText(line);
      if (lineIdx === 0) {
        streamOps.push(`(${escaped}) Tj`);
      } else {
        streamOps.push(`T* (${escaped}) Tj`);
      }
    });
    streamOps.push('ET');
    const streamStr = streamOps.join('\n');

    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${streamStr.length} >>\nstream\n${streamStr}\nendstream\nendobj\n`
    );
  });

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
