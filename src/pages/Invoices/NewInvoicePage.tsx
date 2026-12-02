import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Download,
  Eye,
  FileEdit,
  Loader2,
  Sparkles,
  Wand2,
  XCircle,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { addClient } from '../../app/slices/clientsSlice';
import {
  addInvoice,
  applyLocalDemoDraft,
  clearAiGeneration,
  generateInvoiceFromPrompt,
} from '../../app/slices/invoicesSlice';
import { incrementInvoiceNumber, showToast } from '../../app/slices/settingsSlice';
import { InvoiceDocument } from '../../components/invoice/InvoiceDocument';
import { InvoiceEditorForm } from '../../components/invoice/InvoiceEditorForm';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { parsePromptLocally } from '../../services/ai/fallbackParser';
import { downloadInvoicePdf } from '../../services/pdf/generateInvoicePdf';
import type { AIInvoiceDraft, Client, Invoice, InvoiceStatus } from '../../types';
import { cn } from '../../utils/cn';
import {
  calculateInvoiceTotals,
  computeDueDate,
  createId,
  generateInvoiceNumber,
  getTodayIsoDate,
} from '../../utils/invoiceCalculations';

const EXAMPLE_PROMPTS = [
  '10 hours of web development for Acme Corp at $80/hour.',
  'Logo design project for Bright Studio, $450, due in 14 days.',
  'Monthly consulting services for TechFlow, $1200.',
  '15 hours of UI/UX design at €110/hour and 1 design system audit at €600 for Nordik Labs, 21% VAT, Net 30.',
];

function buildInvoiceFromBlank(
  invoiceNumber: string,
  defaultCurrency: 'USD' | 'EUR',
  defaultTerms: string,
  preselectedClient?: Client | null
): Invoice {
  const today = getTodayIsoDate();
  const items = [
    {
      id: createId('li'),
      description: '',
      quantity: 1,
      unitPrice: 0,
      total: 0,
    },
  ];
  return {
    id: createId('inv'),
    invoiceNumber,
    clientId: preselectedClient?.id ?? null,
    clientName: preselectedClient ? preselectedClient.company || preselectedClient.name : '',
    clientEmail: preselectedClient?.email ?? '',
    clientCompany: preselectedClient?.company ?? '',
    clientAddress: preselectedClient?.address ?? '',
    issueDate: today,
    dueDate: computeDueDate(today, defaultTerms),
    currency: defaultCurrency,
    items,
    subtotal: 0,
    taxRate: null,
    tax: 0,
    total: 0,
    status: 'Pending',
    paymentTerms: defaultTerms,
    notes: '',
    createdAt: new Date().toISOString(),
  };
}

function hydrateInvoiceFromAiDraft(
  draft: AIInvoiceDraft,
  invoiceNumber: string,
  clients: Client[],
  defaultCurrency: 'USD' | 'EUR',
  defaultTerms: string
): Invoice {
  const issueDate = draft.issueDate ?? getTodayIsoDate();
  const paymentTerms = draft.paymentTerms ?? defaultTerms;
  const dueDate = draft.dueDate ?? computeDueDate(issueDate, paymentTerms);
  const currency = draft.currency ?? defaultCurrency;

  const resolvedClientLabel = draft.clientName ?? draft.clientCompany;

  // Try matching an existing client in directory by name or company
  const matchedClient = resolvedClientLabel
    ? clients.find(
        (c) =>
          c.company.toLowerCase() === resolvedClientLabel.toLowerCase() ||
          c.name.toLowerCase() === resolvedClientLabel.toLowerCase()
      )
    : undefined;

  const lineItems = draft.items.map((item) => ({
    id: createId('li'),
    description: item.description,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    total: item.total,
  }));

  const totals = calculateInvoiceTotals(lineItems, draft.taxRate);

  return {
    id: createId('inv'),
    invoiceNumber,
    clientId: matchedClient?.id ?? null,
    clientName: resolvedClientLabel ?? '',
    clientEmail: draft.clientEmail ?? matchedClient?.email ?? '',
    clientCompany: draft.clientCompany ?? matchedClient?.company ?? draft.clientName ?? '',
    clientAddress: draft.clientAddress ?? matchedClient?.address ?? '',
    issueDate,
    dueDate,
    currency,
    ...totals,
    taxRate: draft.taxRate,
    status: 'Pending',
    paymentTerms,
    notes: draft.notes ?? '',
    createdAt: new Date().toISOString(),
  };
}

export function NewInvoicePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dispatch = useAppDispatch();

  const clients = useAppSelector((state) => state.clients.items);
  const business = useAppSelector((state) => state.business.profile);
  const preferences = useAppSelector((state) => state.settings.preferences);
  const aiGeneration = useAppSelector((state) => state.invoices.aiGeneration);

  const initialMode = searchParams.get('mode') === 'manual' ? 'manual' : 'ai';
  const preselectedClientId = searchParams.get('clientId');
  const preselectedClient = clients.find((c) => c.id === preselectedClientId) ?? null;

  const [mode, setMode] = useState<'ai' | 'manual'>(initialMode);
  const [prompt, setPrompt] = useState('');
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');

  const nextNumber = generateInvoiceNumber(
    preferences.invoicePrefix,
    preferences.nextInvoiceNumber
  );

  const [draftInvoice, setDraftInvoice] = useState<Invoice | null>(() =>
    initialMode === 'manual'
      ? buildInvoiceFromBlank(
          nextNumber,
          preferences.defaultCurrency,
          preferences.defaultPaymentTerms,
          preselectedClient
        )
      : null
  );

  const inFlightPromiseRef = useRef<{ abort: () => void } | null>(null);

  useEffect(() => {
    return () => {
      inFlightPromiseRef.current?.abort();
      dispatch(clearAiGeneration());
    };
  }, [dispatch]);

  useEffect(() => {
    if (aiGeneration.status === 'succeeded' && aiGeneration.draft) {
      const hydrated = hydrateInvoiceFromAiDraft(
        aiGeneration.draft,
        generateInvoiceNumber(preferences.invoicePrefix, preferences.nextInvoiceNumber),
        clients,
        preferences.defaultCurrency,
        preferences.defaultPaymentTerms
      );
      if (preselectedClient && !hydrated.clientName) {
        hydrated.clientId = preselectedClient.id;
        hydrated.clientName = preselectedClient.company || preselectedClient.name;
        hydrated.clientEmail = preselectedClient.email;
        hydrated.clientCompany = preselectedClient.company;
        hydrated.clientAddress = preselectedClient.address;
      }
      setDraftInvoice(hydrated);
    }
  }, [
    aiGeneration.status,
    aiGeneration.draft,
    clients,
    preferences.defaultCurrency,
    preferences.defaultPaymentTerms,
    preferences.invoicePrefix,
    preferences.nextInvoiceNumber,
    preselectedClient,
  ]);

  const handleGenerate = () => {
    const trimmed = prompt.trim();
    if (!trimmed) return;
    inFlightPromiseRef.current?.abort();
    const promise = dispatch(generateInvoiceFromPrompt(trimmed));
    inFlightPromiseRef.current = promise;
  };

  const handleCancelGeneration = () => {
    inFlightPromiseRef.current?.abort();
    inFlightPromiseRef.current = null;
  };

  const handleUseLocalDemoParser = () => {
    const trimmed = prompt.trim();
    if (!trimmed) return;
    const localDraft = parsePromptLocally(trimmed);
    dispatch(applyLocalDemoDraft({ draft: localDraft, prompt: trimmed }));
  };

  const handleSwitchMode = (nextMode: 'ai' | 'manual') => {
    setMode(nextMode);
    if (nextMode === 'manual' && !draftInvoice) {
      setDraftInvoice(
        buildInvoiceFromBlank(
          nextNumber,
          preferences.defaultCurrency,
          preferences.defaultPaymentTerms,
          preselectedClient
        )
      );
    }
  };

  const handleSaveInvoice = ({
    saveNewClient,
    statusOverride,
  }: {
    saveNewClient: boolean;
    statusOverride?: InvoiceStatus;
  }) => {
    if (!draftInvoice) return;

    let finalClientId = draftInvoice.clientId;
    if (saveNewClient && !finalClientId && draftInvoice.clientName.trim()) {
      const newClientId = createId('cli');
      finalClientId = newClientId;
      dispatch(
        addClient({
          id: newClientId,
          name: draftInvoice.clientName.trim(),
          email: draftInvoice.clientEmail?.trim() || '',
          company: draftInvoice.clientCompany?.trim() || draftInvoice.clientName.trim(),
          address: draftInvoice.clientAddress?.trim() || '',
          country: '',
          phone: '',
          notes: 'Created from invoice editor',
          createdAt: new Date().toISOString(),
        })
      );
    }

    const invoiceToSave: Invoice = {
      ...draftInvoice,
      clientId: finalClientId,
      status: statusOverride ?? draftInvoice.status,
    };

    dispatch(addInvoice(invoiceToSave));
    dispatch(incrementInvoiceNumber());
    dispatch(clearAiGeneration());
    dispatch(
      showToast({
        id: createId('toast'),
        type: 'success',
        message: `Saved ${invoiceToSave.invoiceNumber} (${invoiceToSave.status}).`,
      })
    );
    navigate(`/invoices/${invoiceToSave.id}`);
  };

  const handleDownloadDraftPdf = () => {
    if (!draftInvoice) return;
    const matchedClient = clients.find((c) => c.id === draftInvoice.clientId) ?? null;
    downloadInvoicePdf(draftInvoice, business, matchedClient);
  };

  const isLoading = aiGeneration.status === 'loading';
  const missingFields = aiGeneration.draft?.missingFields ?? [];

  return (
    <div className="space-y-6">
      {/* Header & Mode Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#111827]">Create Invoice</h2>
          <p className="text-xs text-[#6B7280]">
            Describe your work in plain English or fill out the invoice editor directly
          </p>
        </div>

        <div className="inline-flex p-1 rounded-lg bg-white border border-[#E5E7EB] self-start">
          <button
            type="button"
            onClick={() => handleSwitchMode('ai')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors',
              mode === 'ai'
                ? 'bg-[#4F46E5] text-white'
                : 'text-[#6B7280] hover:text-[#111827]'
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Generator
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('manual')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors',
              mode === 'manual'
                ? 'bg-[#4F46E5] text-white'
                : 'text-[#6B7280] hover:text-[#111827]'
            )}
          >
            <FileEdit className="h-3.5 w-3.5" />
            Manual Form
          </button>
        </div>
      </div>

      {/* AI Prompt Composer */}
      {mode === 'ai' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="ai-prompt-input" className="text-sm font-semibold text-[#111827]">
              Describe the work you performed
            </label>
            <span className="text-[11px] text-[#6B7280] hidden sm:inline">
              Press Cmd/Ctrl + Enter to generate
            </span>
          </div>

          <textarea
            id="ai-prompt-input"
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isLoading && prompt.trim()) {
                e.preventDefault();
                handleGenerate();
              }
            }}
            placeholder='e.g. "10 hours of consulting for Acme Corp at $120/hour, payment due in 30 days."'
            className="w-full p-3.5 text-sm text-[#111827] bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg placeholder:text-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors"
          />

          {/* Example Suggestions */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#6B7280]">Example prompts:</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_PROMPTS.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setPrompt(example)}
                  className="text-left px-3 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-[#EEF2FF] border border-[#E5E7EB] hover:border-indigo-200 text-xs text-[#374151] hover:text-[#4F46E5] transition-colors"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#6B7280]">
              AI never invents missing client emails, addresses, or tax rates.
            </p>
            <div className="flex items-center gap-2">
              {isLoading && (
                <Button variant="secondary" onClick={handleCancelGeneration}>
                  <XCircle className="h-4 w-4 text-[#6B7280]" />
                  Cancel
                </Button>
              )}
              <Button
                onClick={handleGenerate}
                isLoading={isLoading}
                disabled={!prompt.trim() || isLoading}
              >
                <Wand2 className="h-4 w-4" />
                {isLoading ? 'Generating Invoice...' : 'Generate Invoice'}
              </Button>
            </div>
          </div>

          {/* Loading Skeleton */}
          {isLoading && (
            <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] space-y-3 animate-pulse">
              <div className="flex items-center gap-2 text-xs font-medium text-[#4F46E5]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Structuring line items, dates, and totals with Gemini AI...
              </div>
              <div className="h-4 bg-gray-200 rounded w-1/3" />
              <div className="h-10 bg-gray-200 rounded w-full" />
              <div className="h-4 bg-gray-200 rounded w-1/2" />
            </div>
          )}

          {/* Error Banner */}
          {aiGeneration.status === 'failed' && aiGeneration.error && (
            <div
              role="alert"
              className="p-4 rounded-lg bg-red-50 border border-red-200 space-y-3"
            >
              <div className="flex items-start gap-2.5 text-sm text-red-800">
                <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Could not generate via Gemini API</p>
                  <p className="text-xs text-red-700 mt-0.5">{aiGeneration.error}</p>
                </div>
              </div>

              {aiGeneration.errorCode === 'MISSING_API_KEY' && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-red-200">
                  <p className="text-xs text-red-700">
                    Want to test the full flow without a Gemini API key? Use the built-in local
                    demo parser to extract structured fields from your prompt.
                  </p>
                  <Button size="sm" variant="secondary" onClick={handleUseLocalDemoParser}>
                    Use Local Demo Parser
                  </Button>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {/* Missing Fields Callout after AI generation */}
      {draftInvoice && mode === 'ai' && aiGeneration.status === 'succeeded' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-lg bg-white border border-[#E5E7EB]">
          <div className="flex items-start gap-2.5 text-xs">
            <Sparkles className="h-4 w-4 text-[#4F46E5] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#111827]">
                Invoice generated{' '}
                {aiGeneration.source === 'local-demo'
                  ? 'with Local Demo Parser'
                  : 'with Gemini AI'}
              </p>
              {missingFields.length > 0 ? (
                <p className="text-[#6B7280] mt-0.5">
                  Not specified in prompt (left blank or defaulted for review):{' '}
                  <span className="font-medium text-[#111827]">{missingFields.join(', ')}</span>
                </p>
              ) : (
                <p className="text-[#6B7280] mt-0.5">
                  Review the editable fields below and preview your PDF before saving.
                </p>
              )}
            </div>
          </div>

          <Button variant="secondary" size="sm" onClick={handleDownloadDraftPdf}>
            <Download className="h-3.5 w-3.5" />
            Download PDF Preview
          </Button>
        </div>
      )}

      {/* Editable Invoice + Live Preview */}
      {draftInvoice && (
        <div className="space-y-4">
          {/* Mobile Edit/Preview Tabs */}
          <div className="xl:hidden flex items-center gap-2 border-b border-[#E5E7EB] pb-2">
            <button
              type="button"
              onClick={() => setMobileTab('edit')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md',
                mobileTab === 'edit'
                  ? 'bg-[#EEF2FF] text-[#4F46E5]'
                  : 'text-[#6B7280] hover:text-[#111827]'
              )}
            >
              <FileEdit className="h-3.5 w-3.5" />
              Edit Fields
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('preview')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md',
                mobileTab === 'preview'
                  ? 'bg-[#EEF2FF] text-[#4F46E5]'
                  : 'text-[#6B7280] hover:text-[#111827]'
              )}
            >
              <Eye className="h-3.5 w-3.5" />
              Live Preview
            </button>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className={cn('xl:col-span-7', mobileTab !== 'edit' && 'hidden xl:block')}>
              <InvoiceEditorForm
                value={draftInvoice}
                clients={clients}
                onChange={setDraftInvoice}
                onSubmit={handleSaveInvoice}
                submitLabel="Save Invoice"
                showSaveAsDraft
                showSaveNewClientOption
                onCancel={() => navigate('/invoices')}
              />
            </div>

            <div
              className={cn(
                'xl:col-span-5 xl:sticky xl:top-6 space-y-3',
                mobileTab !== 'preview' && 'hidden xl:block'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  Document Preview
                </span>
                <Button variant="ghost" size="sm" onClick={handleDownloadDraftPdf}>
                  <Download className="h-3.5 w-3.5" />
                  Export PDF
                </Button>
              </div>
              <InvoiceDocument
                invoice={draftInvoice}
                business={business}
                client={clients.find((c) => c.id === draftInvoice.clientId) ?? null}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
