import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpDown,
  Copy,
  Download,
  Eye,
  FileText,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import {
  deleteInvoice,
  duplicateInvoice,
  setSearchQuery,
  setSort,
  setStatusFilter,
  type InvoiceSortField,
} from '../../app/slices/invoicesSlice';
import { incrementInvoiceNumber, showToast } from '../../app/slices/settingsSlice';
import { StatusBadge } from '../../components/invoice/StatusBadge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { downloadInvoicePdf } from '../../services/pdf/generateInvoicePdf';
import type { Invoice, InvoiceStatus } from '../../types';
import { cn } from '../../utils/cn';
import {
  computeDueDate,
  createId,
  formatCurrency,
  formatDate,
  generateInvoiceNumber,
  getTodayIsoDate,
} from '../../utils/invoiceCalculations';

const STATUS_TABS: Array<'All' | InvoiceStatus> = ['All', 'Draft', 'Pending', 'Paid', 'Overdue'];

export function InvoicesPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const { items, searchQuery, statusFilter, sortBy, sortOrder } = useAppSelector(
    (state) => state.invoices
  );
  const clients = useAppSelector((state) => state.clients.items);
  const business = useAppSelector((state) => state.business.profile);
  const preferences = useAppSelector((state) => state.settings.preferences);

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [deleteTarget, setDeleteTarget] = useState<Invoice | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      dispatch(setSearchQuery(localSearch));
    }, 150);
    return () => window.clearTimeout(timer);
  }, [localSearch, dispatch]);

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((inv) => {
      if (statusFilter !== 'All' && inv.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.clientName.toLowerCase().includes(q) ||
        (inv.clientCompany && inv.clientCompany.toLowerCase().includes(q)) ||
        inv.items.some((item) => item.description.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'total') {
        comparison = a.total - b.total;
      } else {
        comparison = String(a[sortBy]).localeCompare(String(b[sortBy]));
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [items, searchQuery, statusFilter, sortBy, sortOrder]);

  const handleDuplicate = (inv: Invoice) => {
    const newNumber = generateInvoiceNumber(preferences.invoicePrefix, preferences.nextInvoiceNumber);
    const today = getTodayIsoDate();
    dispatch(
      duplicateInvoice({
        sourceId: inv.id,
        newId: createId('inv'),
        newInvoiceNumber: newNumber,
        issueDate: today,
        dueDate: computeDueDate(today, inv.paymentTerms),
        createdAt: new Date().toISOString(),
      })
    );
    dispatch(incrementInvoiceNumber());
    dispatch(
      showToast({
        id: createId('toast'),
        type: 'success',
        message: `Duplicated ${inv.invoiceNumber} as ${newNumber}.`,
      })
    );
  };

  const handleDownloadPdf = (inv: Invoice) => {
    const matchedClient = clients.find((c) => c.id === inv.clientId) ?? null;
    downloadInvoicePdf(inv, business, matchedClient);
    dispatch(
      showToast({
        id: createId('toast'),
        type: 'success',
        message: `Downloaded ${inv.invoiceNumber}.pdf`,
      })
    );
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    dispatch(deleteInvoice(deleteTarget.id));
    dispatch(
      showToast({
        id: createId('toast'),
        type: 'info',
        message: `Deleted ${deleteTarget.invoiceNumber}.`,
      })
    );
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#111827]">All Invoices</h2>
          <p className="text-xs text-[#6B7280]">
            Search, filter, duplicate, and export invoices to PDF
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="secondary" onClick={() => navigate('/invoices/new?mode=manual')}>
            <Plus className="h-4 w-4" />
            Manual Invoice
          </Button>
          <Button onClick={() => navigate('/invoices/new')}>
            <Sparkles className="h-4 w-4" />
            AI Invoice
          </Button>
        </div>
      </div>

      {/* Filters & Search */}
      <Card padding="sm" className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_TABS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => dispatch(setStatusFilter(status))}
                className={cn(
                  'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
                  statusFilter === status
                    ? 'bg-[#4F46E5] text-white'
                    : 'bg-[#F8FAFC] text-[#6B7280] hover:text-[#111827] border border-[#E5E7EB]'
                )}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="h-4 w-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search invoice # or client..."
                aria-label="Search invoices"
                className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <select
                aria-label="Sort invoices by"
                value={sortBy}
                onChange={(e) =>
                  dispatch(setSort({ sortBy: e.target.value as InvoiceSortField, sortOrder }))
                }
                className="h-9 px-2.5 text-xs font-medium bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
              >
                <option value="issueDate">Issue Date</option>
                <option value="dueDate">Due Date</option>
                <option value="total">Amount</option>
                <option value="createdAt">Created</option>
              </select>
              <Button
                variant="secondary"
                size="sm"
                className="h-9 px-2.5"
                aria-label={`Sort direction: ${sortOrder}`}
                onClick={() =>
                  dispatch(
                    setSort({ sortBy, sortOrder: sortOrder === 'asc' ? 'desc' : 'asc' })
                  )
                }
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span className="text-xs uppercase">{sortOrder}</span>
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Content */}
      {filteredInvoices.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="No invoices match your filter"
          description="Try clearing your search query or generate a new invoice using AI."
          action={
            <div className="flex items-center gap-2">
              {(searchQuery || statusFilter !== 'All') && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setLocalSearch('');
                    dispatch(setSearchQuery(''));
                    dispatch(setStatusFilter('All'));
                  }}
                >
                  Clear Filters
                </Button>
              )}
              <Button size="sm" onClick={() => navigate('/invoices/new')}>
                <Sparkles className="h-3.5 w-3.5" />
                Generate Invoice
              </Button>
            </div>
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <Card padding="none" className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                    <th className="py-3 px-4">Invoice</th>
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Issue Date</th>
                    <th className="py-3 px-4">Due Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] text-sm">
                  {filteredInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-[#111827] tabular-nums">
                        <Link to={`/invoices/${inv.id}`} className="hover:text-[#4F46E5]">
                          {inv.invoiceNumber}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-[#111827]">{inv.clientName}</p>
                        {inv.clientEmail && (
                          <p className="text-xs text-[#6B7280]">{inv.clientEmail}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[#6B7280] tabular-nums">
                        {formatDate(inv.issueDate)}
                      </td>
                      <td className="py-3.5 px-4 text-[#6B7280] tabular-nums">
                        {formatDate(inv.dueDate)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={inv.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-[#111827] tabular-nums">
                        {formatCurrency(inv.total, inv.currency)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            to={`/invoices/${inv.id}`}
                            title="View / Edit"
                            aria-label={`View ${inv.invoiceNumber}`}
                            className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 rounded-md"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            title="Duplicate"
                            aria-label={`Duplicate ${inv.invoiceNumber}`}
                            onClick={() => handleDuplicate(inv)}
                            className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 rounded-md"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Download PDF"
                            aria-label={`Download PDF for ${inv.invoiceNumber}`}
                            onClick={() => handleDownloadPdf(inv)}
                            className="p-1.5 text-[#6B7280] hover:text-[#4F46E5] hover:bg-indigo-50 rounded-md"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Delete"
                            aria-label={`Delete ${inv.invoiceNumber}`}
                            onClick={() => setDeleteTarget(inv)}
                            className="p-1.5 text-[#6B7280] hover:text-red-600 hover:bg-red-50 rounded-md"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filteredInvoices.map((inv) => (
              <Card key={inv.id} padding="sm" className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/invoices/${inv.id}`}
                      className="text-sm font-semibold text-[#111827] hover:text-[#4F46E5] tabular-nums"
                    >
                      {inv.invoiceNumber}
                    </Link>
                    <p className="text-xs text-[#6B7280] mt-0.5">{inv.clientName}</p>
                  </div>
                  <StatusBadge status={inv.status} />
                </div>

                <div className="flex items-center justify-between text-xs text-[#6B7280]">
                  <span className="tabular-nums">Due {formatDate(inv.dueDate)}</span>
                  <span className="text-sm font-semibold text-[#111827] tabular-nums">
                    {formatCurrency(inv.total, inv.currency)}
                  </span>
                </div>

                <div className="pt-2 border-t border-[#E5E7EB] flex items-center justify-between gap-2">
                  <Link to={`/invoices/${inv.id}`} className="flex-1">
                    <Button variant="secondary" size="sm" className="w-full">
                      View
                    </Button>
                  </Link>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleDownloadPdf(inv)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    PDF
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDuplicate(inv)}
                    aria-label="Duplicate invoice"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(inv)}
                    aria-label="Delete invoice"
                    className="text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete invoice?"
        description={`Are you sure you want to delete ${deleteTarget?.invoiceNumber ?? 'this invoice'}? This action cannot be undone.`}
        confirmLabel="Delete Invoice"
      />
    </div>
  );
}
