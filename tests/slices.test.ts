import { describe, expect, it, vi } from 'vitest';
import { extractPersistedState } from '../src/app/persistence';
import {
  loginDemoUser,
  loginWithCredentials,
  logout,
  registerDemoAccount,
} from '../src/app/slices/authSlice';
import { setBusinessLogo, updateBusinessProfile } from '../src/app/slices/businessSlice';
import { addClient, deleteClient, updateClient } from '../src/app/slices/clientsSlice';
import {
  addInvoice,
  deleteInvoice,
  duplicateInvoice,
  generateInvoiceFromPrompt,
  setSearchQuery,
  setStatusFilter,
  updateInvoice,
  updateInvoiceStatus,
} from '../src/app/slices/invoicesSlice';
import {
  incrementInvoiceNumber,
  showToast,
  toggleSidebar,
  updatePreferences,
} from '../src/app/slices/settingsSlice';
import { createAppStore } from '../src/app/store';
import type { Invoice } from '../src/types';

describe('Redux store & all 5 slices', () => {
  it('supports invoice CRUD, duplication, status updates, and filters', () => {
    const store = createAppStore();
    const initialCount = store.getState().invoices.items.length;

    const newInvoice: Invoice = {
      id: 'inv_test_1',
      invoiceNumber: 'INV-9001',
      clientId: 'cli_acme',
      clientName: 'Acme Corp',
      issueDate: '2026-12-01',
      dueDate: '2026-12-31',
      currency: 'USD',
      items: [{ id: 'li_1', description: 'Advisory', quantity: 5, unitPrice: 200, total: 0 }],
      subtotal: 0,
      taxRate: 10,
      tax: 0,
      total: 0,
      status: 'Pending',
      paymentTerms: 'Net 30',
      notes: 'Test note',
      createdAt: '2026-12-01T10:00:00.000Z',
    };

    store.dispatch(addInvoice(newInvoice));
    expect(store.getState().invoices.items).toHaveLength(initialCount + 1);
    expect(store.getState().invoices.items[0].subtotal).toBe(1000);
    expect(store.getState().invoices.items[0].tax).toBe(100);
    expect(store.getState().invoices.items[0].total).toBe(1100);

    store.dispatch(updateInvoice({ ...newInvoice, taxRate: null }));
    expect(store.getState().invoices.items[0].tax).toBe(0);
    expect(store.getState().invoices.items[0].total).toBe(1000);

    store.dispatch(updateInvoiceStatus({ id: 'inv_test_1', status: 'Paid' }));
    expect(store.getState().invoices.items[0].status).toBe('Paid');

    store.dispatch(
      duplicateInvoice({
        sourceId: 'inv_test_1',
        newId: 'inv_test_2',
        newInvoiceNumber: 'INV-9002',
        issueDate: '2026-12-02',
        dueDate: '2027-01-01',
        createdAt: '2026-12-02T10:00:00.000Z',
      })
    );
    expect(store.getState().invoices.items[0].id).toBe('inv_test_2');
    expect(store.getState().invoices.items[0].status).toBe('Draft');

    store.dispatch(deleteInvoice('inv_test_2'));
    store.dispatch(deleteInvoice('inv_test_1'));
    expect(store.getState().invoices.items).toHaveLength(initialCount);

    store.dispatch(setSearchQuery('Acme'));
    store.dispatch(setStatusFilter('Paid'));
    expect(store.getState().invoices.searchQuery).toBe('Acme');
    expect(store.getState().invoices.statusFilter).toBe('Paid');
  });

  it('handles generateInvoiceFromPrompt fulfilled, rejected, and aborted states', async () => {
    const store = createAppStore();

    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          clientName: 'Acme Corp',
          currency: 'USD',
          items: [{ description: 'Consulting', quantity: 10, unitPrice: 120, total: 1200 }],
          taxRate: null,
          paymentTerms: 'Net 30',
        },
        source: 'gemini',
      }),
    }) as unknown as typeof fetch;

    await store.dispatch(generateInvoiceFromPrompt('10 hours consulting for Acme Corp at $120/hr'));
    expect(store.getState().invoices.aiGeneration.status).toBe('succeeded');
    expect(store.getState().invoices.aiGeneration.draft?.total).toBe(1200);

    // Rejected error case
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({
        error: 'GEMINI_API_KEY is missing',
        code: 'MISSING_API_KEY',
      }),
    }) as unknown as typeof fetch;

    await store.dispatch(generateInvoiceFromPrompt('test error prompt'));
    expect(store.getState().invoices.aiGeneration.status).toBe('failed');
    expect(store.getState().invoices.aiGeneration.errorCode).toBe('MISSING_API_KEY');

    // Aborted case resets cleanly to idle
    globalThis.fetch = vi.fn((_url, init?: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    }) as unknown as typeof fetch;

    const pendingPromise = store.dispatch(generateInvoiceFromPrompt('abort me'));
    pendingPromise.abort();
    await pendingPromise;
    expect(store.getState().invoices.aiGeneration.status).toBe('idle');

    globalThis.fetch = originalFetch;
  });

  it('supports clients, business, settings, and auth slices and excludes transient state from persistence', () => {
    const store = createAppStore();

    store.dispatch(
      addClient({
        id: 'cli_new',
        name: 'Jane Doe',
        email: 'jane@example.com',
        company: 'Example LLC',
        address: '100 Main St',
        country: 'USA',
        phone: '555-0100',
        notes: '',
        createdAt: '2026-12-02T00:00:00.000Z',
      })
    );
    expect(store.getState().clients.items[0].id).toBe('cli_new');
    store.dispatch(updateClient({ ...store.getState().clients.items[0], phone: '555-0199' }));
    expect(store.getState().clients.items[0].phone).toBe('555-0199');
    store.dispatch(deleteClient('cli_new'));

    store.dispatch(updateBusinessProfile({ name: 'Studio Alpha' }));
    store.dispatch(setBusinessLogo('data:image/png;base64,abc'));
    expect(store.getState().business.profile.name).toBe('Studio Alpha');

    store.dispatch(updatePreferences({ defaultCurrency: 'EUR' }));
    store.dispatch(incrementInvoiceNumber());
    store.dispatch(toggleSidebar());
    store.dispatch(showToast({ id: 't1', type: 'info', message: 'Saved' }));
    expect(store.getState().settings.preferences.defaultCurrency).toBe('EUR');
    expect(store.getState().settings.toast?.message).toBe('Saved');

    store.dispatch(loginDemoUser());
    expect(store.getState().auth.isAuthenticated).toBe(true);
    expect(store.getState().auth.isDemoSession).toBe(true);
    store.dispatch(logout());
    expect(store.getState().auth.isAuthenticated).toBe(false);

    store.dispatch(
      registerDemoAccount({
        id: 'usr_2',
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
      })
    );
    expect(store.getState().auth.isAuthenticated).toBe(true);
    store.dispatch(logout());
    store.dispatch(loginWithCredentials({ email: 'test@example.com', password: 'password123' }));
    expect(store.getState().auth.isAuthenticated).toBe(true);

    const persisted = extractPersistedState(store.getState()) as unknown as Record<
      string,
      Record<string, unknown>
    >;
    expect(persisted.invoices.searchQuery).toBeUndefined();
    expect(persisted.invoices.aiGeneration).toBeUndefined();
    expect(persisted.settings.toast).toBeUndefined();
    expect(persisted.auth.authError).toBeUndefined();
  });
});
