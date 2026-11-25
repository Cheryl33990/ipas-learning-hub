import type { DocumentInfo, PageView } from "../../src/api/client";

// 全文由本原型撰寫，供 PDF 標亮與引用核對的介面演示。
export const fixture = [
  {
    page: 1, label: "S-01", id: "demo:1:filter",
    title: "Filter maintenance",
    chunk: "Replace the intake filter every 90 days.",
    notes: ["Open the service panel before removing the cartridge.", "Record the replacement date in the service log."],
    verdict: "直接支持", explanation: "原頁明載 90 天的更換週期。",
  },
  {
    page: 2, label: "S-02", id: "demo:2:indicator",
    title: "Indicator behavior",
    chunk: "The amber indicator signals restricted airflow.",
    notes: ["Inspect the intake path if the indicator stays on.", "A persistent signal requires a manual inspection."],
    verdict: "部分支持", explanation: "片段說明燈號的意義，持續亮燈時的檢查條件在同頁後續文字。",
  },
] as const;

export const demoDocument: DocumentInfo = {
  id: "mika-service", name: "Mika Lab 保養手冊", version: "1.2", sha256: "",
  parser: "pdf", pages: 2, chunks: 5, first_pdf_page: 1, last_pdf_page: 2,
  errata: "not_applied", errata_count: 0, errata_applied: 0, pdf_url: null, source_url: null,
  retrieved_at: null, embedding_model: null, embedding_revision: null, index_id: "synthetic-demo",
};

export function demoPage(page: number, url: string): PageView | null {
  const item = fixture.find(entry => entry.page === page);
  if (!item) return null;
  const overlapStart = item.chunk.length + 1;
  const overlapEnd = overlapStart + 12;
  const note = page === 2 ? item.notes[0].replace("if the indicator", "when the indicator") : item.notes[0];
  const pageText = [item.chunk, note, item.notes[1]].join(" ");
  const extra = " Only the parsed index carries this note.";
  const common = { doc: demoDocument.id, page_label: item.label, pdf_page: page };
  return {
    kb: "demo", index_id: demoDocument.index_id, doc: demoDocument.id, pdf_page: page, page_label: item.label,
    pdf_url: url || null,
    chunks: [
      { ...common, id: item.id, index: 0, text: pageText.slice(0, overlapEnd), range: { start: 0, end: overlapEnd }, overlap_prev: null },
      { ...common, id: item.id + ":notes", index: 1, text: pageText.slice(overlapStart), range: { start: overlapStart, end: pageText.length },
        overlap_prev: { start: overlapStart, end: overlapEnd } },
      ...(page === 2 ? [{ ...common, id: item.id + ":index-only", index: 2, text: extra,
        range: { start: pageText.length, end: pageText.length + extra.length }, overlap_prev: null }] : []),
    ],
  };
}

const escapePdf = (value: string) => value.replace(/[\\()]/g, "\\$&");

function pageContent(item: (typeof fixture)[number]) {
  const text = (size: number, x: number, y: number, value: string) =>
    `BT /F1 ${size} Tf ${x} ${y} Td (${escapePdf(value)}) Tj ET\n`;
  return "0.10 0.16 0.20 rg\n" +
    text(10, 42, 560, "MIKA LAB  /  SYNTHETIC TECHNICAL NOTE") +
    "0.72 0.77 0.78 RG 42 545 m 378 545 l S\n" +
    text(26, 42, 500, item.title) +
    text(11, 42, 472, "SERVICE GUIDE  /  VERSION 1.2") +
    text(14, 42, 420, item.chunk) +
    item.notes.map((note, index) => text(11, 42, 381 - index * 19, note)).join("") +
    "0.84 0.89 0.89 rg 42 196 336 112 re f\n0.10 0.16 0.20 rg\n" +
    text(11, 58, 279, "SERVICE ROUTINE") +
    text(12, 58, 245, "1. Inspect   /   2. Service   /   3. Log") +
    "0.72 0.77 0.78 RG 42 68 m 378 68 l S\n" +
    text(10, 42, 46, "Synthetic demonstration data") +
    text(10, 352, 46, item.label);
}

export function syntheticPdf() {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count 2 /Kids [4 0 R 6 0 R] >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ...fixture.flatMap((item, index) => {
      const content = pageContent(item);
      return [
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 594] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + index * 2} 0 R >>`,
        `<< /Length ${content.length} >>\nstream\n${content}endstream`,
      ];
    }),
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += "xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n";
  pdf += offsets.map(offset => String(offset).padStart(10, "0") + " 00000 n \n").join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Blob([pdf], { type: "application/pdf" });
}
