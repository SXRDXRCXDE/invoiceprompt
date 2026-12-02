import { describe, expect, it } from 'vitest';
import {
  calculateInvoiceTotals,
  calculateLineItemTotal,
  calculateSubtotal,
  calculateTaxAmount,
  computeDueDate,
  formatCurrency,
  formatDate,
  generateInvoiceNumber,
  roundCurrency,
} from '../src/utils/invoiceCalculations';

describe('invoiceCalculations', () => {
  it('rounds currency values accurately avoiding floating point drift', () => {
    expect(roundCurrency(10.005)).toBe(10.01);
    expect(roundCurrency(0.1 + 0.2)).toBe(0.3);
  });

  it('calculates line item totals, subtotal, tax, and grand total', () => {
    const items = [
      { id: '1', description: 'Consulting', quantity: 10, unitPrice: 120, total: 0 },
      { id: '2', description: 'Design Audit', quantity: 2.5, unitPrice: 95, total: 0 },
    ];
    expect(calculateLineItemTotal(10, 120)).toBe(1200);
    expect(calculateSubtotal(items)).toBe(1437.5);
    expect(calculateTaxAmount(1437.5, null)).toBe(0);
    expect(calculateTaxAmount(1437.5, 20)).toBe(287.5);

    const noTax = calculateInvoiceTotals(items, null);
    expect(noTax.subtotal).toBe(1437.5);
    expect(noTax.tax).toBe(0);
    expect(noTax.total).toBe(1437.5);
    expect(noTax.items[0].total).toBe(1200);
    expect(noTax.items[1].total).toBe(237.5);

    const withTax = calculateInvoiceTotals(items, 10);
    expect(withTax.subtotal).toBe(1437.5);
    expect(withTax.tax).toBe(143.75);
    expect(withTax.total).toBe(1581.25);
  });

  it('never assumes a tax rate when taxRate is null or <= 0', () => {
    expect(calculateTaxAmount(1000, null)).toBe(0);
    expect(calculateTaxAmount(1000, 0)).toBe(0);
    expect(calculateTaxAmount(1000, -5)).toBe(0);
  });

  it('formats USD and EUR currencies properly', () => {
    expect(formatCurrency(1200, 'USD')).toBe('$1,200.00');
    expect(formatCurrency(1650.5, 'EUR')).toBe('€1,650.50');
  });

  it('computes due dates without timezone drift', () => {
    expect(computeDueDate('2026-12-01', 'Net 30')).toBe('2026-12-31');
    expect(computeDueDate('2026-12-01', 'Due in 14 days')).toBe('2026-12-15');
    expect(computeDueDate('2026-12-01', 'Due on receipt')).toBe('2026-12-01');
    expect(formatDate('2026-12-02')).toBe('Dec 2, 2026');
  });

  it('generates formatted invoice numbers', () => {
    expect(generateInvoiceNumber('INV-', 1042)).toBe('INV-1042');
    expect(generateInvoiceNumber('', 100)).toBe('INV-100');
  });
});
