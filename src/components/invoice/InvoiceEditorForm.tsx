import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Client, Currency, Invoice, InvoiceLineItem, InvoiceStatus } from '../../types';
import {
  calculateInvoiceTotals,
  computeDueDate,
  createId,
  formatCurrency,
} from '../../utils/invoiceCalculations';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Textarea } from '../ui/Textarea';

export interface InvoiceEditorFormProps {
  value: Invoice;
  clients: Client[];
  onChange: (nextInvoice: Invoice) => void;
  onSubmit: (options: { saveNewClient: boolean; statusOverride?: InvoiceStatus }) => void;
  submitLabel?: string;
  showSaveAsDraft?: boolean;
  showSaveNewClientOption?: boolean;
  onCancel?: () => void;
}

const currencyOptions = [
  { label: 'USD ($)', value: 'USD' },
  { label: 'EUR (€)', value: 'EUR' },
];

const statusOptions = [
  { label: 'Draft', value: 'Draft' },
  { label: 'Pending', value: 'Pending' },
  { label: 'Paid', value: 'Paid' },
  { label: 'Overdue', value: 'Overdue' },
];

export function InvoiceEditorForm({
  value,
  clients,
  onChange,
  onSubmit,
  submitLabel = 'Save Invoice',
  showSaveAsDraft = false,
  showSaveNewClientOption = false,
  onCancel,
}: InvoiceEditorFormProps) {
  const [saveNewClient, setSaveNewClient] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const updateWithTotals = (partial: Partial<Invoice>, nextItems?: InvoiceLineItem[], nextTaxRate?: number | null) => {
    const itemsToUse = nextItems ?? partial.items ?? value.items;
    const taxRateToUse = nextTaxRate !== undefined ? nextTaxRate : partial.taxRate !== undefined ? partial.taxRate : value.taxRate;
    const totals = calculateInvoiceTotals(itemsToUse, taxRateToUse);

    onChange({
      ...value,
      ...partial,
      taxRate: taxRateToUse,
      ...totals,
    });
  };

  const handleSelectClient = (clientId: string) => {
    if (!clientId) {
      onChange({
        ...value,
        clientId: null,
      });
      return;
    }
    const matched = clients.find((c) => c.id === clientId);
    if (!matched) return;
    setSaveNewClient(false);
    onChange({
      ...value,
      clientId: matched.id,
      clientName: matched.company || matched.name,
      clientEmail: matched.email,
      clientCompany: matched.company,
      clientAddress: matched.address,
    });
  };

  const handleItemChange = (
    itemId: string,
    field: 'description' | 'quantity' | 'unitPrice',
    rawValue: string
  ) => {
    const nextItems = value.items.map((item) => {
      if (item.id !== itemId) return item;
      if (field === 'description') {
        return { ...item, description: rawValue };
      }
      const parsed = rawValue === '' ? 0 : Number(rawValue);
      const safeNum = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
      return { ...item, [field]: safeNum };
    });
    updateWithTotals({}, nextItems);
  };

  const handleAddItem = () => {
    const nextItems: InvoiceLineItem[] = [
      ...value.items,
      {
        id: createId('li'),
        description: '',
        quantity: 1,
        unitPrice: 0,
        total: 0,
      },
    ];
    updateWithTotals({}, nextItems);
  };

  const handleRemoveItem = (itemId: string) => {
    if (value.items.length <= 1) return;
    const nextItems = value.items.filter((item) => item.id !== itemId);
    updateWithTotals({}, nextItems);
  };

  const validateAndSubmit = (statusOverride?: InvoiceStatus) => {
    if (!value.invoiceNumber.trim()) {
      setValidationError('Invoice number is required.');
      return;
    }
    if (!value.clientName.trim()) {
      setValidationError('Client name is required.');
      return;
    }
    if (!value.issueDate || !value.dueDate) {
      setValidationError('Both issue date and due date are required.');
      return;
    }
    const hasEmptyDescription = value.items.some((item) => !item.description.trim());
    if (value.items.length === 0 || hasEmptyDescription) {
      setValidationError('Every line item must have a description.');
      return;
    }

    setValidationError(null);
    onSubmit({ saveNewClient: !value.clientId && saveNewClient, statusOverride });
  };

  return (
    <Card padding="md" className="space-y-6">
      {validationError && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700"
        >
          {validationError}
        </div>
      )}

      {/* Invoice Metadata */}
      <div>
        <h3 className="text-sm font-semibold text-[#111827] mb-3">Invoice Details</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <Input
            label="Invoice Number"
            value={value.invoiceNumber}
            onChange={(e) => onChange({ ...value, invoiceNumber: e.target.value })}
            placeholder="INV-1009"
          />
          <Select
            label="Currency"
            value={value.currency}
            onChange={(e) => onChange({ ...value, currency: e.target.value as Currency })}
            options={currencyOptions}
          />
          <Select
            label="Status"
            value={value.status}
            onChange={(e) => onChange({ ...value, status: e.target.value as InvoiceStatus })}
            options={statusOptions}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-3.5">
          <Input
            label="Issue Date"
            type="date"
            value={value.issueDate}
            onChange={(e) => {
              const nextIssue = e.target.value;
              onChange({
                ...value,
                issueDate: nextIssue,
                dueDate: computeDueDate(nextIssue, value.paymentTerms),
              });
            }}
          />
          <Input
            label="Due Date"
            type="date"
            value={value.dueDate}
            onChange={(e) => onChange({ ...value, dueDate: e.target.value })}
          />
          <Input
            label="Payment Terms"
            value={value.paymentTerms}
            onChange={(e) => {
              const terms = e.target.value;
              onChange({
                ...value,
                paymentTerms: terms,
                dueDate: computeDueDate(value.issueDate, terms),
              });
            }}
            placeholder="Net 30"
          />
        </div>
      </div>

      {/* Client Information */}
      <div className="pt-4 border-t border-[#E5E7EB]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold text-[#111827]">Client Information</h3>
          <div className="w-full sm:w-64">
            <Select
              aria-label="Link existing client"
              value={value.clientId ?? ''}
              onChange={(e) => handleSelectClient(e.target.value)}
              options={[
                { label: 'Custom / One-off client', value: '' },
                ...clients.map((c) => ({
                  label: c.company ? `${c.company} (${c.name})` : c.name,
                  value: c.id,
                })),
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Client / Company Name *"
            value={value.clientName}
            onChange={(e) => onChange({ ...value, clientName: e.target.value })}
            placeholder="Acme Corp"
          />
          <Input
            label="Client Email"
            type="email"
            value={value.clientEmail ?? ''}
            onChange={(e) => onChange({ ...value, clientEmail: e.target.value })}
            placeholder="billing@client.com"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-3.5">
          <Input
            label="Company (optional)"
            value={value.clientCompany ?? ''}
            onChange={(e) => onChange({ ...value, clientCompany: e.target.value })}
            placeholder="Acme Corp"
          />
          <Input
            label="Billing Address (optional)"
            value={value.clientAddress ?? ''}
            onChange={(e) => onChange({ ...value, clientAddress: e.target.value })}
            placeholder="123 Main St, New York, NY"
          />
        </div>

        {showSaveNewClientOption && !value.clientId && value.clientName.trim().length > 0 && (
          <label className="mt-3 inline-flex items-center gap-2 text-xs text-[#374151] cursor-pointer">
            <input
              type="checkbox"
              checked={saveNewClient}
              onChange={(e) => setSaveNewClient(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-[#4F46E5] focus:ring-[#4F46E5]"
            />
            Also save &ldquo;{value.clientName}&rdquo; to Clients directory
          </label>
        )}
      </div>

      {/* Line Items */}
      <div className="pt-4 border-t border-[#E5E7EB]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-[#111827]">Line Items</h3>
          <Button variant="secondary" size="sm" onClick={handleAddItem}>
            <Plus className="h-3.5 w-3.5" />
            Add Item
          </Button>
        </div>

        <div className="space-y-3">
          {value.items.map((item, idx) => (
            <div
              key={item.id}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]"
            >
              <div className="sm:col-span-6">
                <Input
                  label={idx === 0 ? 'Description' : undefined}
                  aria-label={`Item ${idx + 1} description`}
                  value={item.description}
                  onChange={(e) => handleItemChange(item.id, 'description', e.target.value)}
                  placeholder="Service description"
                />
              </div>
              <div className="grid grid-cols-3 sm:contents gap-2">
                <div className="sm:col-span-2">
                  <Input
                    label={idx === 0 ? 'Qty' : undefined}
                    aria-label={`Item ${idx + 1} quantity`}
                    type="number"
                    min="0.01"
                    step="any"
                    value={item.quantity}
                    onChange={(e) => handleItemChange(item.id, 'quantity', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input
                    label={idx === 0 ? 'Unit Price' : undefined}
                    aria-label={`Item ${idx + 1} unit price`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.unitPrice}
                    onChange={(e) => handleItemChange(item.id, 'unitPrice', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2 flex items-center justify-between gap-2 h-9">
                  <span className="text-xs sm:text-sm font-medium text-[#111827] tabular-nums truncate">
                    {formatCurrency(item.total, value.currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(item.id)}
                    disabled={value.items.length <= 1}
                    aria-label={`Remove item ${idx + 1}`}
                    className="p-1.5 text-[#6B7280] hover:text-red-600 disabled:opacity-30 disabled:pointer-events-none rounded-md"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tax & Notes */}
      <div className="pt-4 border-t border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2">
          <Textarea
            label="Notes / Payment Instructions"
            rows={3}
            value={value.notes}
            onChange={(e) => onChange({ ...value, notes: e.target.value })}
            placeholder="Bank details, thank you message, or project reference..."
          />
        </div>
        <div className="space-y-3">
          <Input
            label="Tax Rate (% optional)"
            type="number"
            min="0"
            max="100"
            step="0.1"
            value={value.taxRate === null ? '' : String(value.taxRate)}
            onChange={(e) => {
              const raw = e.target.value.trim();
              if (raw === '') {
                updateWithTotals({}, undefined, null);
                return;
              }
              const num = Number(raw);
              if (Number.isFinite(num) && num >= 0 && num <= 100) {
                updateWithTotals({}, undefined, num);
              }
            }}
            placeholder="No tax"
          />
          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] space-y-1.5 text-xs">
            <div className="flex justify-between text-[#6B7280]">
              <span>Subtotal</span>
              <span className="tabular-nums font-medium text-[#111827]">
                {formatCurrency(value.subtotal, value.currency)}
              </span>
            </div>
            <div className="flex justify-between text-[#6B7280]">
              <span>Tax</span>
              <span className="tabular-nums font-medium text-[#111827]">
                {formatCurrency(value.tax, value.currency)}
              </span>
            </div>
            <div className="pt-1.5 border-t border-[#E5E7EB] flex justify-between text-sm font-semibold text-[#111827]">
              <span>Total</span>
              <span className="tabular-nums text-[#4F46E5]">
                {formatCurrency(value.total, value.currency)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center justify-end gap-2.5">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        {showSaveAsDraft && (
          <Button variant="secondary" onClick={() => validateAndSubmit('Draft')}>
            Save as Draft
          </Button>
        )}
        <Button onClick={() => validateAndSubmit()}>{submitLabel}</Button>
      </div>
    </Card>
  );
}
