import { describe, expect, it } from 'vitest';
import { parsePromptLocally } from '../src/services/ai/fallbackParser';
import { validateAndNormalizeAiResponse } from '../src/services/ai/invoiceSchema';

describe('AI invoice Zod validation & local demo parser', () => {
  it('validates Gemini structured JSON and preserves null for unspecified fields', () => {
    const validated = validateAndNormalizeAiResponse({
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
          total: 9999, // Deliberately wrong in raw payload -> must be recalculated
        },
      ],
      taxRate: null,
      tax: null,
      paymentTerms: 'Net 30',
      notes: null,
    });

    expect(validated.items[0].total).toBe(1200);
    expect(validated.subtotal).toBe(1200);
    expect(validated.taxRate).toBeNull();
    expect(validated.tax).toBeNull();
    expect(validated.total).toBe(1200);
    expect(validated.clientEmail).toBeNull();
    expect(validated.missingFields).toContain('Client email');
  });

  it('computes tax when explicitly provided and rejects invalid payloads', () => {
    const withTax = validateAndNormalizeAiResponse({
      clientName: 'Nordik Labs',
      currency: 'EUR',
      items: [{ description: 'Design sprint', quantity: 10, unitPrice: 100 }],
      taxRate: 21,
    });

    expect(withTax.subtotal).toBe(1000);
    expect(withTax.tax).toBe(210);
    expect(withTax.total).toBe(1210);

    expect(() =>
      validateAndNormalizeAiResponse({
        clientName: 'Acme Corp',
        items: [],
      })
    ).toThrow();
  });

  it('parses all required example prompts accurately with local demo parser', () => {
    const p1 = parsePromptLocally('10 hours of web development for Acme Corp at $80/hour.');
    expect(p1.clientName).toBe('Acme Corp');
    expect(p1.currency).toBe('USD');
    expect(p1.items[0].quantity).toBe(10);
    expect(p1.items[0].unitPrice).toBe(80);
    expect(p1.subtotal).toBe(800);
    expect(p1.taxRate).toBeNull();
    expect(p1.dueDate).toBeNull();

    const p2 = parsePromptLocally('Logo design project for Bright Studio, $450, due in 14 days.');
    expect(p2.clientName).toBe('Bright Studio');
    expect(p2.currency).toBe('USD');
    expect(p2.subtotal).toBe(450);
    expect(p2.paymentTerms).toBe('Net 14');
    expect(p2.dueDate).not.toBeNull();

    const p3 = parsePromptLocally('Monthly consulting services for TechFlow, $1200.');
    expect(p3.clientName).toBe('TechFlow');
    expect(p3.subtotal).toBe(1200);
    expect(p3.taxRate).toBeNull();
  });
});
