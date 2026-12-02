import { describe, expect, it, vi } from 'vitest';
import { handleGenerateInvoiceRequest } from '../api/generate-invoice';

describe('handleGenerateInvoiceRequest', () => {
  it('returns 400 for empty or invalid prompts', async () => {
    const res = await handleGenerateInvoiceRequest({ prompt: '' }, 'fake-key');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_REQUEST');
  });

  it('returns 503 MISSING_API_KEY when GEMINI_API_KEY is not set', async () => {
    const res = await handleGenerateInvoiceRequest(
      { prompt: '10 hours of consulting for Acme Corp at $120/hr' },
      undefined
    );
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('MISSING_API_KEY');
  });

  it('returns validated structured invoice data when Gemini responds with valid JSON', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    clientName: 'Acme Corp',
                    clientEmail: null,
                    clientCompany: 'Acme Corp',
                    clientAddress: null,
                    issueDate: '2026-12-02',
                    dueDate: '2027-01-01',
                    currency: 'USD',
                    items: [
                      {
                        description: 'Consulting services',
                        quantity: 10,
                        unitPrice: 120,
                        total: 1200,
                      },
                    ],
                    subtotal: 1200,
                    taxRate: null,
                    tax: null,
                    total: 1200,
                    paymentTerms: 'Net 30',
                    notes: null,
                  }),
                },
              ],
            },
          },
        ],
      }),
    }) as unknown as typeof fetch;

    const res = await handleGenerateInvoiceRequest(
      { prompt: '10 hours of consulting for Acme Corp at $120/hour, payment due in 30 days.' },
      'server-secret-key'
    );

    expect(res.status).toBe(200);
    expect(res.body.source).toBe('gemini');
    const data = res.body.data as Record<string, unknown>;
    expect(data.clientName).toBe('Acme Corp');
    expect(data.total).toBe(1200);
    expect(data.taxRate).toBeNull();

    globalThis.fetch = originalFetch;
  });
});
