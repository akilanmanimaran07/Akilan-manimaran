import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { DiagnosisResult } from "./gemini";

export const generateDiagnosisPDF = (data: DiagnosisResult, imageUrl: string) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const reportId = `AD-${Math.floor(100000 + Math.random() * 900000)}`;

  // --- HEADER SECTION (Invoice Style) ---
  doc.setFillColor(34, 197, 94); // Green-500
  doc.rect(0, 0, pageWidth, 40, "F");

  doc.setFontSize(24);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.text("CROP DOCTOR +", 14, 25);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Official Diagnosis Report & Treatment Catalog", 14, 32);

  // Report Info (Right Aligned)
  doc.setFontSize(10);
  doc.text(`REPORT ID: ${reportId}`, pageWidth - 14, 20, { align: "right" });
  doc.text(`DATE: ${new Date().toLocaleDateString()}`, pageWidth - 14, 26, { align: "right" });
  doc.text(`TIME: ${new Date().toLocaleTimeString()}`, pageWidth - 14, 32, { align: "right" });

  // --- PLANT IDENTIFICATION (Catalog Style) ---
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("1. PLANT IDENTIFICATION", 14, 55);

  autoTable(doc, {
    startY: 60,
    head: [["Attribute", "Scientific & Common Nomenclature"]],
    body: [
      ["Common Name", data.leafName],
      ["Biological Name", data.biologicalName],
      ["Condition", data.diseaseName],
      ["Recovery Period", data.recoveryTime],
    ],
    theme: "grid",
    headStyles: { fillColor: [34, 197, 94], textColor: [255, 255, 255] },
    styles: { cellPadding: 5, fontSize: 10 },
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 50 } },
  });

  // --- IMAGE PREVIEW ---
  let currentY = (doc as any).lastAutoTable.finalY + 10;
  if (imageUrl) {
    try {
      // Add a placeholder for the image if it's too large or handle it
      // For simplicity in this environment, we'll try to add it
      doc.addImage(imageUrl, "JPEG", 14, currentY, 60, 60);
      doc.setDrawColor(34, 197, 94);
      doc.rect(14, currentY, 60, 60); // Border around image
      
      autoTable(doc, {
        startY: currentY,
        margin: { left: 80 },
        head: [["2. DIAGNOSIS DETAILS"]],
        body: [[data.details]],
        theme: "plain",
        headStyles: { fontSize: 12, fontStyle: "bold", textColor: [0, 0, 0], cellPadding: { bottom: 2 } },
        styles: { fontSize: 10, cellPadding: { top: 2 } },
      });
      
      currentY = Math.max(currentY + 65, (doc as any).lastAutoTable.finalY + 5);
    } catch (e) {
      console.error("Could not add image to PDF", e);
      currentY += 10;
    }
  }

  // --- CAUSES & ANALYSIS ---
  autoTable(doc, {
    startY: currentY + 10,
    head: [["3. ETIOLOGY & CAUSES"]],
    body: [[data.causes]],
    theme: "plain",
    headStyles: { fontSize: 12, fontStyle: "bold", textColor: [0, 0, 0], cellPadding: { bottom: 2 } },
    styles: { fontSize: 10, cellPadding: { top: 2 } },
    margin: { left: 14, right: 14 },
  });
  
  currentY = (doc as any).lastAutoTable.finalY + 10;

  // --- TREATMENT CATALOG (Invoice/Table Style) ---
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("4. TREATMENT & SOLUTION CATALOG", 14, currentY);

  const treatmentBody = [];
  const maxLen = Math.max(data.solutions.length, data.chemicalSolutions.length);
  for (let i = 0; i < maxLen; i++) {
    treatmentBody.push([
      i + 1,
      data.solutions[i] || "N/A",
      data.chemicalSolutions[i] || "N/A"
    ]);
  }

  autoTable(doc, {
    startY: currentY + 5,
    head: [["#", "Organic/Cultural Treatment", "Chemical/Pharmaceutical Solution"]],
    body: treatmentBody,
    theme: "striped",
    headStyles: { fillColor: [34, 197, 94] },
    styles: { fontSize: 9, cellPadding: 4 },
    columnStyles: { 0: { cellWidth: 10 } },
    margin: { bottom: 30 }, // Ensure space for footer
  });

  // --- FOOTER & DISCLAIMER ---
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const footerY = doc.internal.pageSize.getHeight() - 20;
    
    doc.setDrawColor(200);
    doc.line(14, footerY, pageWidth - 14, footerY);
    
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text("Crop Doctor + - Precision Agriculture Solutions", 14, footerY + 5);
    doc.text(`Report ID: ${reportId} | Page ${i} of ${pageCount}`, pageWidth - 14, footerY + 5, { align: "right" });
    
    doc.setFontSize(7);
    const disclaimer = "Consult with local agricultural experts for critical crop decisions.";
    const disclaimerLines = doc.splitTextToSize(disclaimer, pageWidth - 28);
    doc.text(disclaimerLines, 14, footerY + 10);
  }

  doc.save(`Crop_Doctor_Report_${reportId}.pdf`);
};
