import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { AiServiceError, requestAiInvoice, type AiErrorCode } from '../../services/ai/invoiceAiService';
import type { AIInvoiceDraft, Invoice, InvoiceStatus } from '../../types';
import { calculateInvoiceTotals, createId } from '../../utils/invoiceCalculations';
import { SEED_INVOICES } from '../seedData';

export type InvoiceSortField = 'issueDate' | 'dueDate' | 'total' | 'createdAt';
export type SortDirection = 'asc' | 'desc';

export interface AiGenerationState {
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  draft: AIInvoiceDraft | null;
  source: 'gemini' | 'local-demo' | null;
  error: string | null;
  errorCode: AiErrorCode | null;
  lastPrompt: string;
}

export interface InvoicesState {
  items: Invoice[];
  searchQuery: string;
  statusFilter: 'All' | InvoiceStatus;
  sortBy: InvoiceSortField;
  sortOrder: SortDirection;
  aiGeneration: AiGenerationState;
}

export const initialAiGenerationState: AiGenerationState = {
  status: 'idle',
  draft: null,
  source: null,
  error: null,
  errorCode: null,
  lastPrompt: '',
};

export const initialInvoicesState: InvoicesState = {
  items: SEED_INVOICES,
  searchQuery: '',
  statusFilter: 'All',
  sortBy: 'issueDate',
  sortOrder: 'desc',
  aiGeneration: initialAiGenerationState,
};

export const generateInvoiceFromPrompt = createAsyncThunk<
  { data: AIInvoiceDraft; source: 'gemini'; prompt: string },
  string,
  { rejectValue: { message: string; code: AiErrorCode } }
>('invoices/generateFromPrompt', async (prompt, thunkAPI) => {
  try {
    const result = await requestAiInvoice(prompt, thunkAPI.signal);
    return {
      data: result.data,
      source: result.source,
      prompt,
    };
  } catch (err) {
    if (err instanceof AiServiceError) {
      return thunkAPI.rejectWithValue({
        message: err.message,
        code: err.code,
      });
    }
    return thunkAPI.rejectWithValue({
      message: err instanceof Error ? err.message : 'Unable to generate invoice.',
      code: 'API_ERROR',
    });
  }
});

const invoicesSlice = createSlice({
  name: 'invoices',
  initialState: initialInvoicesState,
  reducers: {
    addInvoice(state, action: PayloadAction<Invoice>) {
      const totals = calculateInvoiceTotals(action.payload.items, action.payload.taxRate);
      state.items.unshift({
        ...action.payload,
        ...totals,
      });
    },
    updateInvoice(state, action: PayloadAction<Invoice>) {
      const index = state.items.findIndex((inv) => inv.id === action.payload.id);
      if (index !== -1) {
        const totals = calculateInvoiceTotals(action.payload.items, action.payload.taxRate);
        state.items[index] = {
          ...action.payload,
          ...totals,
        };
      }
    },
    deleteInvoice(state, action: PayloadAction<string>) {
      state.items = state.items.filter((inv) => inv.id !== action.payload);
    },
    duplicateInvoice(
      state,
      action: PayloadAction<{
        sourceId: string;
        newId: string;
        newInvoiceNumber: string;
        issueDate: string;
        dueDate: string;
        createdAt: string;
      }>
    ) {
      const source = state.items.find((inv) => inv.id === action.payload.sourceId);
      if (!source) return;
      const duplicatedItems = source.items.map((item) => ({
        ...item,
        id: createId('li'),
      }));
      const totals = calculateInvoiceTotals(duplicatedItems, source.taxRate);
      state.items.unshift({
        ...source,
        id: action.payload.newId,
        invoiceNumber: action.payload.newInvoiceNumber,
        issueDate: action.payload.issueDate,
        dueDate: action.payload.dueDate,
        status: 'Draft',
        createdAt: action.payload.createdAt,
        ...totals,
      });
    },
    updateInvoiceStatus(state, action: PayloadAction<{ id: string; status: InvoiceStatus }>) {
      const target = state.items.find((inv) => inv.id === action.payload.id);
      if (target) {
        target.status = action.payload.status;
      }
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    setStatusFilter(state, action: PayloadAction<'All' | InvoiceStatus>) {
      state.statusFilter = action.payload;
    },
    setSort(state, action: PayloadAction<{ sortBy: InvoiceSortField; sortOrder: SortDirection }>) {
      state.sortBy = action.payload.sortBy;
      state.sortOrder = action.payload.sortOrder;
    },
    applyLocalDemoDraft(state, action: PayloadAction<{ draft: AIInvoiceDraft; prompt: string }>) {
      state.aiGeneration = {
        status: 'succeeded',
        draft: action.payload.draft,
        source: 'local-demo',
        error: null,
        errorCode: null,
        lastPrompt: action.payload.prompt,
      };
    },
    clearAiGeneration(state) {
      state.aiGeneration = initialAiGenerationState;
    },
    resetInvoices(state) {
      state.items = SEED_INVOICES;
      state.searchQuery = '';
      state.statusFilter = 'All';
      state.sortBy = 'issueDate';
      state.sortOrder = 'desc';
      state.aiGeneration = initialAiGenerationState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(generateInvoiceFromPrompt.pending, (state, action) => {
        state.aiGeneration.status = 'loading';
        state.aiGeneration.error = null;
        state.aiGeneration.errorCode = null;
        state.aiGeneration.lastPrompt = action.meta.arg;
      })
      .addCase(generateInvoiceFromPrompt.fulfilled, (state, action) => {
        state.aiGeneration = {
          status: 'succeeded',
          draft: action.payload.data,
          source: action.payload.source,
          error: null,
          errorCode: null,
          lastPrompt: action.payload.prompt,
        };
      })
      .addCase(generateInvoiceFromPrompt.rejected, (state, action) => {
        if (action.meta.aborted || action.payload?.code === 'ABORTED') {
          state.aiGeneration.status = 'idle';
          state.aiGeneration.error = null;
          state.aiGeneration.errorCode = null;
          return;
        }
        state.aiGeneration.status = 'failed';
        state.aiGeneration.error =
          action.payload?.message ?? action.error.message ?? 'Failed to generate invoice.';
        state.aiGeneration.errorCode = action.payload?.code ?? 'API_ERROR';
      });
  },
});

export const {
  addInvoice,
  updateInvoice,
  deleteInvoice,
  duplicateInvoice,
  updateInvoiceStatus,
  setSearchQuery,
  setStatusFilter,
  setSort,
  applyLocalDemoDraft,
  clearAiGeneration,
  resetInvoices,
} = invoicesSlice.actions;

export default invoicesSlice.reducer;
