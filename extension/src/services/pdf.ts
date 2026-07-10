import { jsPDF } from "jspdf";

export function exportSummaryAsPdf(summary: string) {
  const pdf = new jsPDF();

  const lines = pdf.splitTextToSize(summary, 180);

  pdf.text(lines, 15, 20);

  pdf.save("NoteBTK-Ozet.pdf");
}