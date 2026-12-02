import type { AIInvoiceDraft, Currency } from '../../types';
import { addDaysToIsoDate, getTodayIsoDate } from '../../utils/invoiceCalculations';
import { validateAndNormalizeAiResponse } from './invoiceSchema';

function detectCurrency(prompt: string): Currency | null {
  if (/€|\bEUR\b/i.test(prompt)) return 'EUR';
  if (/\$|\bUSD\b/i.test(prompt)) return 'USD';
  return null;
}

function detectTaxRate(prompt: string): number | null {
  const taxMatch = /(?:tax|vat|gst)\s*(?:of|at|:)?\s*(\d+(?:\.\d+)?)\s*%|(\d+(?:\.\d+)?)\s*%\s*(?:tax|vat|gst)/i.exec(
    prompt
  );
  if (!taxMatch) return null;
  const rate = Number(taxMatch[1] ?? taxMatch[2]);
  return Number.isFinite(rate) && rate > 0 && rate <= 100 ? rate : null;
}

function detectPaymentTermsAndDueDate(prompt: string, issueDate: string): {
  paymentTerms: string | null;
  dueDate: string | null;
} {
  const dueInMatch = /due\s+(?:in\s+)?(\d+)\s+days?/i.exec(prompt);
  if (dueInMatch) {
    const days = Number(dueInMatch[1]);
    if (Number.isFinite(days) && days >= 0 && days <= 365) {
      return {
        paymentTerms: `Net ${days}`,
        dueDate: addDaysToIsoDate(issueDate, days),
      };
    }
  }

  const netMatch = /\bnet\s*(\d+)\b/i.exec(prompt);
  if (netMatch) {
    const days = Number(netMatch[1]);
    if (Number.isFinite(days) && days >= 0 && days <= 365) {
      return {
        paymentTerms: `Net ${days}`,
        dueDate: addDaysToIsoDate(issueDate, days),
      };
    }
  }

  if (/due\s+on\s+receipt/i.test(prompt)) {
    return {
      paymentTerms: 'Due on receipt',
      dueDate: issueDate,
    };
  }

  return { paymentTerms: null, dueDate: null };
}

function detectClientName(prompt: string): string | null {
  const match = /\b(?:for|to)\s+([A-Z][A-Za-z0-9&.'-]*(?:\s+[A-Z][A-Za-z0-9&.'-]*){0,3})/.exec(prompt);
  if (!match) return null;
  const candidate = match[1]
    .replace(/\b(?:at|due|with|on|in|for|net)\b.*$/i, '')
    .trim();
  return candidate.length > 0 ? candidate : null;
}

function capitalizeService(raw: string): string {
  const cleaned = raw
    .replace(/\b(?:for|to)\s+[A-Z][A-Za-z0-9&.'-]*(?:\s+[A-Z][A-Za-z0-9&.'-]*){0,3}/gi, '')
    .replace(/,\s*$/g, '')
    .trim();
  if (!cleaned) return 'Professional Services';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/**
 * Deterministic local parser used ONLY when the user explicitly opts into
 * local demo mode after receiving a missing Gemini API key error.
 */
export function parsePromptLocally(prompt: string): AIInvoiceDraft {
  const cleanPrompt = prompt.trim();
  const issueDate = getTodayIsoDate();
  const currency = detectCurrency(cleanPrompt);
  const taxRate = detectTaxRate(cleanPrompt);
  const { paymentTerms, dueDate } = detectPaymentTermsAndDueDate(cleanPrompt, issueDate);
  const clientName = detectClientName(cleanPrompt);

  // Strip client/due/tax clauses to isolate service segments
  const serviceBody = cleanPrompt
    .replace(/\b(?:due\s+(?:in\s+)?\d+\s+days?|net\s*\d+|due\s+on\s+receipt)\b/gi, '')
    .replace(/(?:plus\s+|with\s+)?(?:\d+(?:\.\d+)?%\s*(?:tax|vat|gst)|(?:tax|vat|gst)\s*(?:of|at|:)?\s*\d+(?:\.\d+)?%)/gi, '');

  const segments = serviceBody
    .split(/\s*(?:;|,(?=\s*\d)|\band\b(?=\s*\d))\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const items: Array<{ description: string; quantity: number; unitPrice: number }> = [];

  for (const segment of segments) {
    // Pattern 1: "<qty> hours/units of <desc> [for <client>] at <currency><rate>[/hr]"
    const hourlyMatch = /(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|units?|days?|items?)\s+(?:of\s+)?(.+?)\s+at\s+(?:[$€]|USD|EUR)?\s*(\d+(?:,\d{3})*(?:\.\d+)?)/i.exec(
      segment
    );
    if (hourlyMatch) {
      const qty = Number(hourlyMatch[1]);
      const rate = Number(hourlyMatch[3].replace(/,/g, ''));
      items.push({
        description: capitalizeService(hourlyMatch[2]),
        quantity: qty > 0 ? qty : 1,
        unitPrice: rate >= 0 ? rate : 0,
      });
      continue;
    }

    // Pattern 2: "<desc> [for <client>], <currency><amount>"
    const flatMatch = /(.+?)[,\s-]+(?:[$€]|USD|EUR)\s*(\d+(?:,\d{3})*(?:\.\d+)?)/i.exec(segment);
    if (flatMatch) {
      const amount = Number(flatMatch[2].replace(/,/g, ''));
      items.push({
        description: capitalizeService(flatMatch[1]),
        quantity: 1,
        unitPrice: amount >= 0 ? amount : 0,
      });
      continue;
    }
  }

  if (items.length === 0) {
    const anyPriceMatch = /(?:[$€]|USD|EUR)\s*(\d+(?:,\d{3})*(?:\.\d+)?)/i.exec(cleanPrompt);
    const amount = anyPriceMatch ? Number(anyPriceMatch[1].replace(/,/g, '')) : 0;
    items.push({
      description: capitalizeService(serviceBody.slice(0, 80)),
      quantity: 1,
      unitPrice: Number.isFinite(amount) ? amount : 0,
    });
  }

  return validateAndNormalizeAiResponse({
    clientName,
    clientEmail: null,
    clientCompany: clientName,
    clientAddress: null,
    issueDate,
    dueDate,
    currency,
    items,
    taxRate,
    paymentTerms,
    notes: null,
  });
}
