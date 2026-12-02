import type { Currency, InvoiceLineItem } from '../types';

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateLineItemTotal(quantity: number, unitPrice: number): number {
  const safeQty = Number.isFinite(quantity) && quantity > 0 ? quantity : 0;
  const safePrice = Number.isFinite(unitPrice) && unitPrice >= 0 ? unitPrice : 0;
  return roundCurrency(safeQty * safePrice);
}

export function calculateSubtotal(items: Array<{ quantity: number; unitPrice: number }>): number {
  const sum = items.reduce((acc, item) => acc + calculateLineItemTotal(item.quantity, item.unitPrice), 0);
  return roundCurrency(sum);
}

/**
 * Computes tax strictly from an explicit tax rate.
 * When taxRate is null or <= 0, returns 0 (never assumes a default tax rate).
 */
export function calculateTaxAmount(subtotal: number, taxRate: number | null): number {
  if (taxRate === null || !Number.isFinite(taxRate) || taxRate <= 0) {
    return 0;
  }
  return roundCurrency(subtotal * (taxRate / 100));
}

export function calculateInvoiceTotals(
  items: InvoiceLineItem[],
  taxRate: number | null
): {
  items: InvoiceLineItem[];
  subtotal: number;
  tax: number;
  total: number;
} {
  const normalizedItems = items.map((item) => ({
    ...item,
    total: calculateLineItemTotal(item.quantity, item.unitPrice),
  }));
  const subtotal = calculateSubtotal(normalizedItems);
  const tax = calculateTaxAmount(subtotal, taxRate);
  const total = roundCurrency(subtotal + tax);

  return {
    items: normalizedItems,
    subtotal,
    tax,
    total,
  };
}

export function formatCurrency(amount: number, currency: Currency): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(roundCurrency(amount));
}

export function parseIsoDateParts(isoDate: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDate(isoDate: string): string {
  const parts = parseIsoDateParts(isoDate);
  if (!parts) return isoDate || '—';
  const monthLabel = MONTH_NAMES[parts.month - 1] ?? '';
  return `${monthLabel} ${parts.day}, ${parts.year}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToIsoDate(isoDate: string, days: number): string {
  const parts = parseIsoDateParts(isoDate);
  const base = parts
    ? new Date(Date.UTC(parts.year, parts.month - 1, parts.day))
    : new Date();
  base.setUTCDate(base.getUTCDate() + days);
  const y = base.getUTCFullYear();
  const m = String(base.getUTCMonth() + 1).padStart(2, '0');
  const d = String(base.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeDueDate(issueDate: string, paymentTerms: string): string {
  const normalized = paymentTerms.trim().toLowerCase();
  if (!normalized || normalized.includes('receipt') || normalized.includes('immediate')) {
    return issueDate;
  }
  const dayMatch = /(\d+)\s*(?:day|days|d\b)?/i.exec(normalized);
  if (dayMatch) {
    const days = Number(dayMatch[1]);
    if (Number.isFinite(days) && days >= 0 && days <= 365) {
      return addDaysToIsoDate(issueDate, days);
    }
  }
  return addDaysToIsoDate(issueDate, 30);
}

export function generateInvoiceNumber(prefix: string, sequence: number): string {
  const cleanPrefix = prefix.trim() || 'INV-';
  return `${cleanPrefix}${sequence}`;
}

export function createId(prefix = 'id'): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `${prefix}_${globalThis.crypto.randomUUID().slice(0, 8)}`;
  }
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${randomPart}`;
}
