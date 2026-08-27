import { jsPDF } from "jspdf";

function formatDate(date) {
  if (!date) return "no due date";
  return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function sanitizeFilename(title) {
  return (title || "action-plan").replace(/[^a-z0-9-_]+/gi, "-").toLowerCase();
}

/**
 * Generates a simple, readable PDF of a document's action plan (title, each
 * step with its due date and done status) and triggers a browser download.
 * Client-side only — there is no backend PDF generation.
 */
export function exportActionPlanPdf(doc, steps) {
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const marginX = 48;
  let y = 56;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.text("Action plan", marginX, y);
  y += 24;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(12);
  pdf.setTextColor(90, 90, 90);
  pdf.text(doc.type || "Document", marginX, y);
  y += 18;

  pdf.setFontSize(14);
  pdf.setTextColor(20, 20, 20);
  pdf.setFont("helvetica", "bold");
  const titleLines = pdf.splitTextToSize(doc.title || "Untitled document", 500);
  pdf.text(titleLines, marginX, y);
  y += titleLines.length * 18 + 10;

  const completedCount = steps.filter((s) => s.done).length;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(110, 110, 110);
  pdf.text(`${completedCount} of ${steps.length} steps completed`, marginX, y);
  y += 22;

  pdf.setDrawColor(220, 220, 220);
  pdf.line(marginX, y, 548, y);
  y += 20;

  const pageHeight = pdf.internal.pageSize.getHeight();

  steps.forEach((step, index) => {
    if (y > pageHeight - 80) {
      pdf.addPage();
      y = 56;
    }

    pdf.setFontSize(11);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(20, 20, 20);
    const statusMark = step.done ? "[Done]" : "[Not done]";
    const stepLines = pdf.splitTextToSize(`${index + 1}. ${step.step}`, 460);
    pdf.text(stepLines, marginX, y);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(step.done ? 24 : 180, step.done ? 122 : 60, step.done ? 113 : 60);
    pdf.text(statusMark, 500, y, { align: "right" });

    y += stepLines.length * 14;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(110, 110, 110);
    pdf.text(`Due ${formatDate(step.dueDate)}`, marginX + 14, y);
    y += 22;
  });

  pdf.save(`${sanitizeFilename(doc.title)}-action-plan.pdf`);
}
