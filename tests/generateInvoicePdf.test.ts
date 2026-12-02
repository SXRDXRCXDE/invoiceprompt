import { describe, expect, it } from 'vitest';
import { SEED_BUSINESS_PROFILE, SEED_CLIENTS, SEED_INVOICES } from '../src/app/seedData';
import { buildInvoicePdfDocument } from '../src/services/pdf/generateInvoicePdf';

describe('generateInvoicePdf', () => {
  it('builds a valid PDF document for USD and EUR invoices', () => {
    const usdInvoice = SEED_INVOICES[0];
    const eurInvoice = SEED_INVOICES[2];
    const client = SEED_CLIENTS.find((c) => c.id === usdInvoice.clientId);

    const docUsd = buildInvoicePdfDocument(usdInvoice, SEED_BUSINESS_PROFILE, client);
    const usdOutput = docUsd.output('datauristring');
    expect(usdOutput.startsWith('data:application/pdf')).toBe(true);
    expect(docUsd.getNumberOfPages()).toBeGreaterThanOrEqual(1);

    const docEur = buildInvoicePdfDocument(
      { ...eurInvoice, taxRate: 21, tax: 531.3, total: 3061.3 },
      SEED_BUSINESS_PROFILE
    );
    const eurArrayBuffer = docEur.output('arraybuffer');
    expect(eurArrayBuffer.byteLength).toBeGreaterThan(1000);
  });
});
