export type Currency = 'USD' | 'EUR';

export type InvoiceStatus = 'Draft' | 'Pending' | 'Paid' | 'Overdue';

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  clientId: string | null;
  clientName: string;
  clientEmail?: string;
  clientCompany?: string;
  clientAddress?: string;
  issueDate: string;
  dueDate: string;
  currency: Currency;
  items: InvoiceLineItem[];
  subtotal: number;
  taxRate: number | null;
  tax: number;
  total: number;
  status: InvoiceStatus;
  paymentTerms: string;
  notes: string;
  createdAt: string;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  company: string;
  address: string;
  country: string;
  phone: string;
  notes: string;
  createdAt: string;
}

export interface BusinessProfile {
  name: string;
  logo: string | null;
  email: string;
  address: string;
  phone: string;
  taxId: string;
}

export interface AppPreferences {
  defaultCurrency: Currency;
  defaultPaymentTerms: string;
  invoicePrefix: string;
  nextInvoiceNumber: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
}

export interface DemoAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  avatar: string | null;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface AIInvoiceLineItemDraft {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface AIInvoiceDraft {
  clientName: string | null;
  clientEmail: string | null;
  clientCompany: string | null;
  clientAddress: string | null;
  issueDate: string | null;
  dueDate: string | null;
  currency: Currency | null;
  items: AIInvoiceLineItemDraft[];
  subtotal: number;
  taxRate: number | null;
  tax: number | null;
  total: number;
  paymentTerms: string | null;
  notes: string | null;
  missingFields: string[];
}
