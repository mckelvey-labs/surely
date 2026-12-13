export function toWinAnsi(value: string): string {
  return value
    .replaceAll("\u2014", "-")
    .replaceAll("\u2013", "-")
    .replaceAll("\u2018", "'")
    .replaceAll("\u2019", "'")
    .replaceAll("\u201C", '"')
    .replaceAll("\u201D", '"')
    .replaceAll("\u2022", "-")
    .replaceAll("\u00A0", " ")
    .replace(/[^\n\r\t\x20-\x7E]/g, "?");
}

export function wrapLines(text: string, maxChars: number): string[] {
  const width = Math.max(20, maxChars);
  const lines: string[] = [];
  for (const paragraph of text.replaceAll("\r\n", "\n").split("\n")) {
    if (paragraph.length === 0) {
      lines.push("");
      continue;
    }
    let current = "";
    for (const word of paragraph.split(/\s+/)) {
      if (!word) continue;
      const pieces = word.length > width ? word.match(new RegExp(`.{1,${width}}`, "g")) ?? [word] : [word];
      for (const piece of pieces) {
        if (!current) current = piece;
        else if (current.length + 1 + piece.length <= width) current = `${current} ${piece}`;
        else {
          lines.push(current);
          current = piece;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function escapePdfText(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)");
}

function contentStream(lines: string[], pageIndex: number, pageCount: number): string {
  const commands = ["BT", "/F1 11 Tf", "14 TL", "54 730 Td"];
  lines.forEach((line, index) => {
    if (index > 0) commands.push("T*");
    commands.push(`(${escapePdfText(line)}) Tj`);
  });
  commands.push("ET");
  commands.push(
    "BT",
    "/F1 9 Tf",
    "54 40 Td",
    `(Authly workflow aid. Page ${pageIndex + 1} of ${pageCount}. Review before sending.) Tj`,
    "ET",
  );
  return commands.join("\n");
}

export function buildPdf(text: string): Uint8Array {
  const lines = wrapLines(toWinAnsi(text), 88);
  const chunks: string[][] = [];
  for (let index = 0; index < Math.max(lines.length, 1); index += 44) {
    chunks.push(lines.slice(index, index + 44));
  }
  if (chunks.length === 0) chunks.push([""]);

  const pageIds = chunks.map((_, index) => 5 + index * 2);
  const contentIds = chunks.map((_, index) => 6 + index * 2);
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    `2 0 obj\n<< /Type /Pages /Count ${chunks.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] >>\nendobj\n`,
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
  ];

  chunks.forEach((chunk, index) => {
    const stream = contentStream(chunk, index, chunks.length);
    const pageId = pageIds[index] ?? 0;
    const contentId = contentIds[index] ?? 0;
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`,
    );
    objects.push(`${contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`);
  });

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const object of objects) {
    offsets.push(pdf.length);
    pdf += object;
  }
  const xrefStart = pdf.length;
  const size = objects.length + 1;
  let xref = `xref\n0 ${size}\n0000000000 65535 f \n`;
  for (let index = 1; index < size; index += 1) {
    xref += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return new TextEncoder().encode(pdf + xref);
}
