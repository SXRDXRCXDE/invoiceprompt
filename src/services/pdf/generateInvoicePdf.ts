import { jsPDF } from 'jspdf';
import type { BusinessProfile, Client, Invoice } from '../../types';
import { formatCurrency, formatDate } from '../../utils/invoiceCalculations';

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN_X = 18;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const BOTTOM_MARGIN = 22;

function detectImageFormat(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' | null {
  if (/^data:image\/png/i.test(dataUrl)) return 'PNG';
  if (/^data:image\/jpe?g/i.test(dataUrl)) return 'JPEG';
  if (/^data:image\/webp/i.test(dataUrl)) return 'WEBP';
  return null;
}

export function buildInvoicePdfDocument(
  invoice: Invoice,
  business: BusinessProfile,
  client?: Client | null
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  let y = 20;

  // Left: Business Logo + Information
  let leftTextStartY = y;
  if (business.logo) {
    const format = detectImageFormat(business.logo);
    if (format) {
      try {
        doc.addImage(business.logo, format, MARGIN_X, y, 22, 22, undefined, 'FAST');
        leftTextStartY = y + 26;
      } catch {
        leftTextStartY = y;
      }
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(17, 24, 39);
  doc.text(business.name || 'Your Business', MARGIN_X, leftTextStartY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(107, 114, 128);
  let bizY = leftTextStartY + 5.5;

  const businessLines: string[] = [];
  if (business.address) {
    businessLines.push(...doc.splitTextToSize(business.address, 82));
  }
  if (business.email) businessLines.push(business.email);
  if (business.phone) businessLines.push(business.phone);
  if (business.taxId) businessLines.push(`Tax ID: ${business.taxId}`);

  for (const line of businessLines) {
    doc.text(line, MARGIN_X, bizY);
    bizY += 4.5;
  }

  // Right: INVOICE Title + Metadata
  const rightX = PAGE_WIDTH - MARGIN_X;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(79, 70, 229);
  doc.text('INVOICE', rightX, y + 4, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(17, 24, 39);
  doc.text(invoice.invoiceNumber, rightX, y + 12, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(107, 114, 128);
  doc.text(`Status: ${invoice.status}`, rightX, y + 18, { align: 'right' });
  doc.text(`Issue Date: ${formatDate(invoice.issueDate)}`, rightX, y + 23.5, { align: 'right' });
  doc.text(`Due Date: ${formatDate(invoice.dueDate)}`, rightX, y + 29, { align: 'right' });

  y = Math.max(bizY, y + 36) + 6;

  // Hairline divider
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.35);
  doc.line(MARGIN_X, y, rightX, y);
  y += 9;

  // Bill To & Payment Terms blocks
  const billToStartY = y;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  doc.text('BILL TO', MARGIN_X, y);

  y += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(17, 24, 39);
  doc.text(invoice.clientName || 'Client', MARGIN_X, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(75, 85, 99);

  const clientCompany = invoice.clientCompany || client?.company;
  const clientEmail = invoice.clientEmail || client?.email;
  const clientAddress = invoice.clientAddress || client?.address;
  const clientCountry = client?.country;

  if (clientCompany && clientCompany !== invoice.clientName) {
    doc.text(clientCompany, MARGIN_X, y);
    y += 4.5;
  }
  if (clientAddress) {
    const wrappedAddress = doc.splitTextToSize(clientAddress, 92) as string[];
    for (const line of wrappedAddress) {
      doc.text(line, MARGIN_X, y);
      y += 4.5;
    }
  }
  if (clientCountry) {
    doc.text(clientCountry, MARGIN_X, y);
    y += 4.5;
  }
  if (clientEmail) {
    doc.text(clientEmail, MARGIN_X, y);
    y += 4.5;
  }

  // Payment Terms on right
  let termsY = billToStartY;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  doc.text('PAYMENT TERMS', rightX, termsY, { align: 'right' });

  termsY += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(17, 24, 39);
  doc.text(invoice.paymentTerms || 'Due on receipt', rightX, termsY, { align: 'right' });

  termsY += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(107, 114, 128);
  doc.text(`Currency: ${invoice.currency}`, rightX, termsY, { align: 'right' });

  y = Math.max(y, termsY + 4) + 8;

  // Table Header
  const colDescX = MARGIN_X + 3;
  const colQtyX = MARGIN_X + 108;
  const colPriceX = MARGIN_X + 140;
  const colTotalX = rightX - 3;

  const drawTableHeader = (headerY: number): number => {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(229, 231, 235);
    doc.rect(MARGIN_X, headerY, CONTENT_WIDTH, 9, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(75, 85, 99);
    doc.text('DESCRIPTION', colDescX, headerY + 6);
    doc.text('QTY', colQtyX, headerY + 6, { align: 'right' });
    doc.text('UNIT PRICE', colPriceX, headerY + 6, { align: 'right' });
    doc.text('AMOUNT', colTotalX, headerY + 6, { align: 'right' });
    return headerY + 9;
  };

  y = drawTableHeader(y);

  // Line Items
  for (const item of invoice.items) {
    const descLines = doc.splitTextToSize(item.description || 'Service', 86) as string[];
    const rowHeight = Math.max(9.5, descLines.length * 4.8 + 4.5);

    if (y + rowHeight > PAGE_HEIGHT - BOTTOM_MARGIN - 36) {
      doc.addPage();
      y = 20;
      y = drawTableHeader(y);
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(17, 24, 39);

    let lineY = y + 5.8;
    for (const line of descLines) {
      doc.text(line, colDescX, lineY);
      lineY += 4.8;
    }

    doc.text(String(item.quantity), colQtyX, y + 5.8, { align: 'right' });
    doc.text(formatCurrency(item.unitPrice, invoice.currency), colPriceX, y + 5.8, {
      align: 'right',
    });
    doc.setFont('helvetica', 'bold');
    doc.text(formatCurrency(item.total, invoice.currency), colTotalX, y + 5.8, {
      align: 'right',
    });

    y += rowHeight;
    doc.setDrawColor(241, 245, 249);
    doc.line(MARGIN_X, y, rightX, y);
  }

  y += 8;
  if (y > PAGE_HEIGHT - BOTTOM_MARGIN - 45) {
    doc.addPage();
    y = 22;
  }

  // Totals Section
  const totalsLabelX = MARGIN_X + 116;
  const totalsValueX = rightX - 3;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(107, 114, 128);
  doc.text('Subtotal', totalsLabelX, y);
  doc.setTextColor(17, 24, 39);
  doc.text(formatCurrency(invoice.subtotal, invoice.currency), totalsValueX, y, {
    align: 'right',
  });
  y += 6.5;

  const taxLabel = invoice.taxRate !== null && invoice.taxRate > 0 ? `Tax (${invoice.taxRate}%)` : 'Tax';
  doc.setTextColor(107, 114, 128);
  doc.text(taxLabel, totalsLabelX, y);
  doc.setTextColor(17, 24, 39);
  doc.text(formatCurrency(invoice.tax, invoice.currency), totalsValueX, y, {
    align: 'right',
  });
  y += 5;

  doc.setDrawColor(229, 231, 235);
  doc.line(totalsLabelX - 4, y, rightX, y);
  y += 7;

  doc.setFillColor(238, 242, 255);
  doc.rect(totalsLabelX - 4, y - 5.5, rightX - (totalsLabelX - 4), 10, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(79, 70, 229);
  doc.text('Total Due', totalsLabelX, y + 1);
  doc.text(formatCurrency(invoice.total, invoice.currency), totalsValueX, y + 1, {
    align: 'right',
  });
  y += 14;

  // Notes
  if (invoice.notes && invoice.notes.trim().length > 0) {
    if (y > PAGE_HEIGHT - BOTTOM_MARGIN - 20) {
      doc.addPage();
      y = 22;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(107, 114, 128);
    doc.text('NOTES', MARGIN_X, y);
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(75, 85, 99);
    const wrappedNotes = doc.splitTextToSize(invoice.notes, CONTENT_WIDTH) as string[];
    for (const line of wrappedNotes) {
      if (y > PAGE_HEIGHT - BOTTOM_MARGIN) {
        doc.addPage();
        y = 22;
      }
      doc.text(line, MARGIN_X, y);
      y += 4.8;
    }
  }

  // Page Footers
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);
    doc.setDrawColor(229, 231, 235);
    doc.line(MARGIN_X, PAGE_HEIGHT - 16, rightX, PAGE_HEIGHT - 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(156, 163, 175);
    doc.text(
      `${business.name || 'PromptToInvoice'} • Thank you for your business`,
      MARGIN_X,
      PAGE_HEIGHT - 10
    );
    doc.text(`Page ${page} of ${pageCount}`, rightX, PAGE_HEIGHT - 10, { align: 'right' });
  }

  return doc;
}

export function downloadInvoicePdf(
  invoice: Invoice,
  business: BusinessProfile,
  client?: Client | null
): void {
  const doc = buildInvoicePdfDocument(invoice, business, client);
  const safeFilename = (invoice.invoiceNumber || 'invoice').replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`${safeFilename}.pdf`);
}
