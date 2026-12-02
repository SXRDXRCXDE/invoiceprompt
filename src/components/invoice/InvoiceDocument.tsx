import type { BusinessProfile, Client, Invoice } from '../../types';
import { formatCurrency, formatDate } from '../../utils/invoiceCalculations';
import { StatusBadge } from './StatusBadge';

export interface InvoiceDocumentProps {
  invoice: Invoice;
  business: BusinessProfile;
  client?: Client | null;
}

export function InvoiceDocument({ invoice, business, client }: InvoiceDocumentProps) {
  const clientCompany = invoice.clientCompany || client?.company;
  const clientEmail = invoice.clientEmail || client?.email;
  const clientAddress = invoice.clientAddress || client?.address;

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-lg shadow-xs overflow-hidden">
      <div className="p-6 sm:p-10 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6">
          <div className="space-y-2">
            {business.logo && (
              <img
                src={business.logo}
                alt={business.name}
                className="h-12 w-auto max-w-[160px] object-contain mb-3"
              />
            )}
            <h2 className="text-lg font-semibold text-[#111827]">
              {business.name || 'Your Business Name'}
            </h2>
            <div className="text-xs text-[#6B7280] space-y-0.5 leading-relaxed">
              {business.address && <p className="whitespace-pre-line">{business.address}</p>}
              {business.email && <p>{business.email}</p>}
              {business.phone && <p>{business.phone}</p>}
              {business.taxId && <p>Tax ID: {business.taxId}</p>}
            </div>
          </div>

          <div className="sm:text-right space-y-2">
            <div className="flex sm:justify-end items-center gap-2.5">
              <span className="text-2xl font-bold tracking-tight text-[#4F46E5]">INVOICE</span>
            </div>
            <p className="text-sm font-semibold text-[#111827] tabular-nums">
              {invoice.invoiceNumber || 'INV-DRAFT'}
            </p>
            <div className="sm:flex sm:justify-end">
              <StatusBadge status={invoice.status} />
            </div>
            <div className="pt-2 text-xs text-[#6B7280] space-y-1 tabular-nums">
              <p>
                <span className="text-[#9CA3AF]">Issue Date:</span>{' '}
                <span className="font-medium text-[#111827]">{formatDate(invoice.issueDate)}</span>
              </p>
              <p>
                <span className="text-[#9CA3AF]">Due Date:</span>{' '}
                <span className="font-medium text-[#111827]">{formatDate(invoice.dueDate)}</span>
              </p>
            </div>
          </div>
        </div>

        <hr className="border-[#E5E7EB]" />

        {/* Bill To & Terms */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] mb-2">
              Bill To
            </p>
            <p className="text-sm font-semibold text-[#111827]">
              {invoice.clientName || 'Client name'}
            </p>
            <div className="mt-1 text-xs text-[#6B7280] space-y-0.5 leading-relaxed">
              {clientCompany && clientCompany !== invoice.clientName && <p>{clientCompany}</p>}
              {clientAddress && <p className="whitespace-pre-line">{clientAddress}</p>}
              {client?.country && <p>{client.country}</p>}
              {clientEmail && <p>{clientEmail}</p>}
            </div>
          </div>

          <div className="sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] mb-2">
              Payment Terms
            </p>
            <p className="text-sm font-medium text-[#111827]">
              {invoice.paymentTerms || 'Due on receipt'}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">Currency: {invoice.currency}</p>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full min-w-[480px] border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-y border-[#E5E7EB]">
                <th className="py-2.5 px-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  Description
                </th>
                <th className="py-2.5 px-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] w-20">
                  Qty
                </th>
                <th className="py-2.5 px-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] w-28">
                  Unit Price
                </th>
                <th className="py-2.5 px-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] w-28">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {invoice.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 px-3 text-sm text-[#111827]">
                    {item.description || 'Service description'}
                  </td>
                  <td className="py-3 px-3 text-sm text-[#6B7280] text-right tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="py-3 px-3 text-sm text-[#6B7280] text-right tabular-nums">
                    {formatCurrency(item.unitPrice, invoice.currency)}
                  </td>
                  <td className="py-3 px-3 text-sm font-medium text-[#111827] text-right tabular-nums">
                    {formatCurrency(item.total, invoice.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-full sm:w-72 space-y-2.5 text-sm">
            <div className="flex items-center justify-between text-[#6B7280]">
              <span>Subtotal</span>
              <span className="font-medium text-[#111827] tabular-nums">
                {formatCurrency(invoice.subtotal, invoice.currency)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#6B7280]">
              <span>
                {invoice.taxRate !== null && invoice.taxRate > 0
                  ? `Tax (${invoice.taxRate}%)`
                  : 'Tax'}
              </span>
              <span className="font-medium text-[#111827] tabular-nums">
                {formatCurrency(invoice.tax, invoice.currency)}
              </span>
            </div>
            <div className="pt-2.5 border-t border-[#E5E7EB] flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#EEF2FF]">
              <span className="font-semibold text-[#4F46E5]">Total</span>
              <span className="text-base font-bold text-[#4F46E5] tabular-nums">
                {formatCurrency(invoice.total, invoice.currency)}
              </span>
            </div>
          </div>
        </div>

        {/* Notes */}
        {invoice.notes && invoice.notes.trim().length > 0 && (
          <div className="pt-4 border-t border-[#E5E7EB]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] mb-1.5">
              Notes
            </p>
            <p className="text-xs text-[#6B7280] whitespace-pre-line leading-relaxed">
              {invoice.notes}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
