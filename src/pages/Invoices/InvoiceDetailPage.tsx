import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileText,
  Trash2,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import {
  deleteInvoice,
  duplicateInvoice,
  updateInvoice,
  updateInvoiceStatus,
} from '../../app/slices/invoicesSlice';
import { incrementInvoiceNumber, showToast } from '../../app/slices/settingsSlice';
import { InvoiceDocument } from '../../components/invoice/InvoiceDocument';
import { InvoiceEditorForm } from '../../components/invoice/InvoiceEditorForm';
import { StatusBadge } from '../../components/invoice/StatusBadge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { downloadInvoicePdf } from '../../services/pdf/generateInvoicePdf';
import type { Invoice, InvoiceStatus } from '../../types';
import {
  computeDueDate,
  createId,
  generateInvoiceNumber,
  getTodayIsoDate,
} from '../../utils/invoiceCalculations';

export function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const invoice = useAppSelector((state) =>
    state.invoices.items.find((inv) => inv.id === id)
  );
  const clients = useAppSelector((state) => state.clients.items);
  const business = useAppSelector((state) => state.business.profile);
  const preferences = useAppSelector((state) => state.settings.preferences);

  const [isEditing, setIsEditing] = useState(false);
  const [editedInvoice, setEditedInvoice] = useState<Invoice | null>(invoice ?? null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (invoice && !isEditing) {
      setEditedInvoice(invoice);
    }
  }, [invoice, isEditing]);

  if (!invoice) {
    return (
      <EmptyState
        icon={<FileText className="h-5 w-5" />}
        title="Invoice not found"
        description="The invoice you are looking for does not exist or may have been deleted."
        action={
          <Button onClick={() => navigate('/invoices')}>Back to Invoices</Button>
        }
      />
    );
  }

  const matchedClient = clients.find((c) => c.id === invoice.clientId) ?? null;

  const handleStatusChange = (status: InvoiceStatus) => {
    dispatch(updateInvoiceStatus({ id: invoice.id, status }));
    dispatch(
      showToast({
        id: createId('toast'),
        type: 'success',
        message: `${invoice.invoiceNumber} marked as ${status}.`,
      })
    );
  };

  const handleDownloadPdf = () => {
    const source = isEditing && editedInvoice ? editedInvoice : invoice;
    downloadInvoicePdf(source, business, matchedClient);
    dispatch(
      showToast({
        id: createId('toast'),
        type: 'success',
        message: `Downloaded ${source.invoiceNumber}.pdf`,
      })
    );
  };

  const handleDuplicate = () => {
    const newId = createId('inv');
    const newNumber = generateInvoiceNumber(
      preferences.invoicePrefix,
      preferences.nextInvoiceNumber
    );
    const today = getTodayIsoDate();
    dispatch(
      duplicateInvoice({
        sourceId: invoice.id,
        newId,
        newInvoiceNumber: newNumber,
        issueDate: today,
        dueDate: computeDueDate(today, invoice.paymentTerms),
        createdAt: new Date().toISOString(),
      })
    );
    dispatch(incrementInvoiceNumber());
    dispatch(
      showToast({
        id: createId('toast'),
        type: 'success',
        message: `Duplicated as ${newNumber}.`,
      })
    );
    navigate(`/invoices/${newId}`);
  };

  const handleDelete = () => {
    dispatch(deleteInvoice(invoice.id));
    dispatch(
      showToast({
        id: createId('toast'),
        type: 'info',
        message: `Deleted ${invoice.invoiceNumber}.`,
      })
    );
    navigate('/invoices');
  };

  const handleSaveEdit = () => {
    if (!editedInvoice) return;
    dispatch(updateInvoice(editedInvoice));
    setIsEditing(false);
    dispatch(
      showToast({
        id: createId('toast'),
        type: 'success',
        message: `Updated ${editedInvoice.invoiceNumber}.`,
      })
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/invoices"
            aria-label="Back to invoices"
            className="p-2 rounded-lg bg-white border border-[#E5E7EB] text-[#6B7280] hover:text-[#111827] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-semibold text-[#111827] tabular-nums">
                {invoice.invoiceNumber}
              </h2>
              <StatusBadge status={invoice.status} />
            </div>
            <p className="text-xs text-[#6B7280] mt-0.5">{invoice.clientName}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {invoice.status !== 'Paid' && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleStatusChange('Paid')}
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
              Mark Paid
            </Button>
          )}
          {invoice.status === 'Draft' && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleStatusChange('Pending')}
            >
              Mark Pending
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setEditedInvoice(invoice);
              setIsEditing((prev) => !prev);
            }}
          >
            <Edit3 className="h-3.5 w-3.5" />
            {isEditing ? 'Close Editor' : 'Edit'}
          </Button>
          <Button variant="secondary" size="sm" onClick={handleDuplicate}>
            <Copy className="h-3.5 w-3.5" />
            Duplicate
          </Button>
          <Button size="sm" onClick={handleDownloadPdf}>
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmDeleteOpen(true)}
            aria-label="Delete invoice"
            className="text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Body */}
      {isEditing && editedInvoice ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-7">
            <InvoiceEditorForm
              value={editedInvoice}
              clients={clients}
              onChange={setEditedInvoice}
              onSubmit={handleSaveEdit}
              submitLabel="Save Changes"
              onCancel={() => {
                setEditedInvoice(invoice);
                setIsEditing(false);
              }}
            />
          </div>
          <div className="xl:col-span-5 xl:sticky xl:top-6">
            <InvoiceDocument
              invoice={editedInvoice}
              business={business}
              client={clients.find((c) => c.id === editedInvoice.clientId) ?? matchedClient}
            />
          </div>
        </div>
      ) : (
        <div className="max-w-4xl mx-auto">
          <InvoiceDocument invoice={invoice} business={business} client={matchedClient} />
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete invoice?"
        description={`Are you sure you want to permanently delete ${invoice.invoiceNumber}?`}
        confirmLabel="Delete Invoice"
      />
    </div>
  );
}
