import { z } from 'zod';
import type { AIInvoiceDraft } from '../../types';
import {
  calculateLineItemTotal,
  calculateSubtotal,
  calculateTaxAmount,
  roundCurrency,
} from '../../utils/invoiceCalculations';

export const aiLineItemSchema = z.object({
  description: z.string().trim().min(1, 'Line item description is required'),
  quantity: z.number().finite().positive('Quantity must be greater than 0'),
  unitPrice: z.number().finite().nonnegative('Unit price must be 0 or greater'),
  total: z.number().finite().nonnegative().optional(),
});

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const aiInvoiceResponseSchema = z.object({
  clientName: z.string().trim().min(1).nullable(),
  clientEmail: z.string().trim().min(1).nullable().optional().default(null),
  clientCompany: z.string().trim().min(1).nullable().optional().default(null),
  clientAddress: z.string().trim().min(1).nullable().optional().default(null),
  issueDate: z
    .string()
    .regex(isoDateRegex, 'issueDate must be YYYY-MM-DD')
    .nullable()
    .optional()
    .default(null),
  dueDate: z
    .string()
    .regex(isoDateRegex, 'dueDate must be YYYY-MM-DD')
    .nullable()
    .optional()
    .default(null),
  currency: z.enum(['USD', 'EUR']).nullable().optional().default(null),
  items: z.array(aiLineItemSchema).min(1, 'At least one line item is required'),
  subtotal: z.number().finite().nonnegative().optional(),
  taxRate: z.number().finite().min(0).max(100).nullable().optional().default(null),
  tax: z.number().finite().nonnegative().nullable().optional().default(null),
  total: z.number().finite().nonnegative().optional(),
  paymentTerms: z.string().trim().min(1).nullable().optional().default(null),
  notes: z.string().trim().min(1).nullable().optional().default(null),
});

export type RawAiInvoicePayload = z.infer<typeof aiInvoiceResponseSchema>;

export function validateAndNormalizeAiResponse(raw: unknown): AIInvoiceDraft {
  const parsed = aiInvoiceResponseSchema.parse(raw);

  const normalizedItems = parsed.items.map((item) => {
    const qty = roundCurrency(item.quantity);
    const price = roundCurrency(item.unitPrice);
    return {
      description: item.description,
      quantity: qty,
      unitPrice: price,
      total: calculateLineItemTotal(qty, price),
    };
  });

  const subtotal = calculateSubtotal(normalizedItems);
  const taxRate = parsed.taxRate !== null && parsed.taxRate > 0 ? roundCurrency(parsed.taxRate) : null;
  const computedTax = taxRate !== null ? calculateTaxAmount(subtotal, taxRate) : null;
  const total = roundCurrency(subtotal + (computedTax ?? 0));

  const missingFields: string[] = [];
  if (!parsed.clientName) missingFields.push('Client name');
  if (!parsed.clientEmail) missingFields.push('Client email');
  if (!parsed.dueDate) missingFields.push('Due date');
  if (!parsed.paymentTerms) missingFields.push('Payment terms');
  if (!parsed.currency) missingFields.push('Currency');

  return {
    clientName: parsed.clientName,
    clientEmail: parsed.clientEmail ?? null,
    clientCompany: parsed.clientCompany ?? null,
    clientAddress: parsed.clientAddress ?? null,
    issueDate: parsed.issueDate ?? null,
    dueDate: parsed.dueDate ?? null,
    currency: parsed.currency ?? null,
    items: normalizedItems,
    subtotal,
    taxRate,
    tax: computedTax,
    total,
    paymentTerms: parsed.paymentTerms ?? null,
    notes: parsed.notes ?? null,
    missingFields,
  };
}
