// Clean Client-Side PDF Quote Generator (jsPDF + autoTable)

import { formatCurrency } from './pricing.js';

export function exportQuotePDF({ quote, shopSettings, pricing }) {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    throw new Error('jsPDF library failed to load. Please refresh and try again.');
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 42;

  // Header Slate-Indigo Banner
  doc.setFillColor(15, 23, 42); // #0F172A
  doc.rect(0, 0, pageWidth, 108, 'F');
  doc.setFillColor(37, 99, 235); // #2563EB accent strip
  doc.rect(0, 108, pageWidth, 4, 'F');

  // Shop Identity (Left)
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(shopSettings.shopName || 'Precision CNC Works LLC', margin, 42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  const shopSub = [shopSettings.contactName, shopSettings.shopLocation].filter(Boolean).join('  •  ');
  doc.text(shopSub, margin, 60);
  const shopContact = [shopSettings.shopEmail, shopSettings.shopPhone].filter(Boolean).join('  |  ');
  doc.text(shopContact, margin, 76);

  // Quote Badge (Right)
  doc.setTextColor(147, 197, 253);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('CNC MACHINING QUOTE', pageWidth - margin, 36, { align: 'right' });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  doc.text(quote.id || 'QT-DRAFT', pageWidth - margin, 57, { align: 'right' });

  const today = new Date();
  const validUntil = new Date(today.getTime() + (Number(quote.quoteValidDays) || 30) * 86400000);
  const fmtDate = (d) =>
    d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(`Issued: ${fmtDate(today)}  |  Valid Thru: ${fmtDate(validUntil)}`, pageWidth - margin, 76, {
    align: 'right',
  });

  // Customer & Part Spec Two-Column Summary Box
  let y = 134;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 118, 6, 6, 'FD');

  const col1X = margin + 14;
  const col2X = pageWidth / 2 + 12;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(37, 99, 235);
  doc.text('PREPARED FOR', col1X, y + 19);
  doc.text('PART & DRAWING SPECIFICATIONS', col2X, y + 19);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.text(quote.customerName || 'Valued Customer', col1X, y + 37);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Part Name: ${quote.partName || '—'}`, col1X, y + 56);
  doc.text(
    `Part Number: ${quote.partNumber || '—'}${quote.revision ? `  (Rev ${quote.revision})` : ''}`,
    col1X,
    y + 72
  );
  doc.text(`Lead Time: ${quote.leadTime || shopSettings.defaultLeadTime || '7–10 Business Days'}`, col1X, y + 88);
  doc.text(`FOB: ${shopSettings.shopLocation || 'Shop Dock'}`, col1X, y + 104);

  // Column 2 Specs
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`Material: `, col2X, y + 38);
  doc.setFont('helvetica', 'normal');
  doc.text(quote.material || '—', col2X + 48, y + 38);

  doc.setFont('helvetica', 'bold');
  doc.text(`Envelope: `, col2X, y + 56);
  doc.setFont('helvetica', 'normal');
  doc.text(quote.stockDimensions || 'Per Print', col2X + 52, y + 56);

  doc.setFont('helvetica', 'bold');
  doc.text(`Tolerance: `, col2X, y + 74);
  doc.setFont('helvetica', 'normal');
  doc.text((quote.tolerances || 'Per Print').slice(0, 40), col2X + 54, y + 74);

  doc.setFont('helvetica', 'bold');
  doc.text(`Finish: `, col2X, y + 92);
  doc.setFont('helvetica', 'normal');
  doc.text((quote.finish || 'As Machined').slice(0, 42), col2X + 40, y + 92);

  if (quote.surfaceFinish) {
    doc.setFont('helvetica', 'bold');
    doc.text(`Surface: `, col2X, y + 108);
    doc.setFont('helvetica', 'normal');
    doc.text(quote.surfaceFinish, col2X + 46, y + 108);
  }

  // Quantity-Break Pricing Table
  y += 144;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Quantity-Break Pricing', margin, y);

  const tableRows = pricing.rows.map((r) => [
    `${r.qty} pcs`,
    quote.leadTime || shopSettings.defaultLeadTime || '7–10 Bus. Days',
    formatCurrency(r.unitPrice),
    formatCurrency(r.extendedTotal),
    r.savingsPct > 0 ? `Save ${r.savingsPct}%` : 'Base Tier',
  ]);

  doc.autoTable({
    startY: y + 10,
    margin: { left: margin, right: margin },
    head: [['Quantity', 'Est. Lead Time', 'Unit Price', 'Extended Total', 'Volume Break']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 27, 75], // slate-indigo
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9.5,
      cellPadding: 9,
    },
    bodyStyles: {
      fontSize: 10,
      cellPadding: 9,
      textColor: [15, 23, 42],
    },
    columnStyles: {
      0: { fontStyle: 'bold', halign: 'left' },
      1: { halign: 'left', textColor: [71, 85, 105] },
      2: { fontStyle: 'bold', halign: 'right', textColor: [5, 150, 105] },
      3: { fontStyle: 'bold', halign: 'right' },
      4: { halign: 'center', textColor: [37, 99, 235] },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  // Drawing Notes Section
  let finalY = doc.lastAutoTable.finalY + 24;
  if (quote.notes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('Drawing Notes & Included Operations', margin, finalY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    const wrappedNotes = doc.splitTextToSize(quote.notes, pageWidth - margin * 2);
    doc.text(wrappedNotes, margin, finalY + 15);
    finalY += 15 + wrappedNotes.length * 13 + 14;
  }

  // Terms & Conditions
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Terms & Conditions', margin, finalY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(100, 116, 139);
  const termsText =
    shopSettings.termsNote ||
    'Net 30 upon approved credit. Quote valid for 30 days. Material & hardware certs provided upon request.';
  const wrappedTerms = doc.splitTextToSize(termsText, pageWidth - margin * 2);
  doc.text(wrappedTerms, margin, finalY + 14);

  // Acceptance / PO Sign-off Box
  const signY = Math.max(finalY + 62, 650);
  if (signY < 730) {
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, signY, margin + 230, signY);
    doc.line(pageWidth - margin - 210, signY, pageWidth - margin, signY);
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Authorized Customer Signature / PO #', margin, signY + 13);
    doc.text('Date & Selected Quantity', pageWidth - margin - 210, signY + 13);
  }

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Generated with Print-to-Quote  •  ${shopSettings.shopName || 'Precision CNC Works'}`,
    pageWidth / 2,
    766,
    { align: 'center' }
  );

  const safePart = (quote.partNumber || quote.partName || 'CNC_Quote')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 32);
  const fileName = `${quote.id || 'Quote'}_${safePart}.pdf`;
  doc.save(fileName);
  return fileName;
}
