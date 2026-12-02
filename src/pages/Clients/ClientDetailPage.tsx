import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Edit3,
  FileText,
  Globe2,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { deleteClient, updateClient } from '../../app/slices/clientsSlice';
import { showToast } from '../../app/slices/settingsSlice';
import { ClientFormModal } from '../../components/clients/ClientFormModal';
import { StatusBadge } from '../../components/invoice/StatusBadge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import type { Client, Currency } from '../../types';
import { createId, formatCurrency, formatDate } from '../../utils/invoiceCalculations';

export function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const client = useAppSelector((state) =>
    state.clients.items.find((c) => c.id === id)
  );
  const invoices = useAppSelector((state) => state.invoices.items);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const clientInvoices = useMemo(() => {
    if (!client) return [];
    return invoices
      .filter((inv) => inv.clientId === client.id)
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate));
  }, [client, invoices]);

  const summaryByCurrency = useMemo(() => {
    const billed: Partial<Record<Currency, number>> = {};
    const paid: Partial<Record<Currency, number>> = {};
    const outstanding: Partial<Record<Currency, number>> = {};

    for (const inv of clientInvoices) {
      billed[inv.currency] = (billed[inv.currency] ?? 0) + inv.total;
      if (inv.status === 'Paid') {
        paid[inv.currency] = (paid[inv.currency] ?? 0) + inv.total;
      } else if (inv.status === 'Pending' || inv.status === 'Overdue') {
        outstanding[inv.currency] = (outstanding[inv.currency] ?? 0) + inv.total;
      }
    }

    return { billed, paid, outstanding };
  }, [clientInvoices]);

  if (!client) {
    return (
      <EmptyState
        icon={<Users className="h-5 w-5" />}
        title="Client not found"
        description="This client record does not exist or has been removed."
        action={<Button onClick={() => navigate('/clients')}>Back to Clients</Button>}
      />
    );
  }

  const formatBucket = (bucket: Partial<Record<Currency, number>>) => {
    const entries = Object.entries(bucket) as Array<[Currency, number]>;
    if (entries.length === 0) return '$0.00';
    return entries.map(([c, val]) => formatCurrency(val, c)).join(' / ');
  };

  const handleUpdateClient = (updated: Client) => {
    dispatch(updateClient(updated));
    dispatch(
      showToast({
        id: createId('toast'),
        type: 'success',
        message: `Updated ${updated.company || updated.name}.`,
      })
    );
  };

  const handleDeleteClient = () => {
    dispatch(deleteClient(client.id));
    dispatch(
      showToast({
        id: createId('toast'),
        type: 'info',
        message: `Removed ${client.company || client.name}.`,
      })
    );
    navigate('/clients');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/clients"
            aria-label="Back to clients"
            className="p-2 rounded-lg bg-white border border-[#E5E7EB] text-[#6B7280] hover:text-[#111827]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h2 className="text-lg font-semibold text-[#111827]">
              {client.company || client.name}
            </h2>
            <p className="text-xs text-[#6B7280]">{client.name}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setEditModalOpen(true)}
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Client
          </Button>
          <Button
            size="sm"
            onClick={() => navigate(`/invoices/new?clientId=${client.id}`)}
          >
            <Sparkles className="h-3.5 w-3.5" />
            New Invoice for Client
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmDeleteOpen(true)}
            aria-label="Delete client"
            className="text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card padding="sm">
          <p className="text-xs font-medium text-[#6B7280]">Total Billed</p>
          <p className="mt-2 text-xl font-bold text-[#111827] tabular-nums">
            {formatBucket(summaryByCurrency.billed)}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs font-medium text-[#6B7280]">Paid</p>
          <p className="mt-2 text-xl font-bold text-[#16A34A] tabular-nums">
            {formatBucket(summaryByCurrency.paid)}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs font-medium text-[#6B7280]">Outstanding</p>
          <p className="mt-2 text-xl font-bold text-[#111827] tabular-nums">
            {formatBucket(summaryByCurrency.outstanding)}
          </p>
        </Card>
      </div>

      {/* Details & Associated Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-4 space-y-4">
          <h3 className="text-sm font-semibold text-[#111827]">Contact &amp; Billing Info</h3>
          <div className="space-y-3 text-xs text-[#374151]">
            <div className="flex items-start gap-2.5">
              <Mail className="h-4 w-4 text-[#6B7280] shrink-0 mt-0.5" />
              <span>{client.email || '—'}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Phone className="h-4 w-4 text-[#6B7280] shrink-0 mt-0.5" />
              <span>{client.phone || '—'}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="h-4 w-4 text-[#6B7280] shrink-0 mt-0.5" />
              <span>{client.address || '—'}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Globe2 className="h-4 w-4 text-[#6B7280] shrink-0 mt-0.5" />
              <span>{client.country || '—'}</span>
            </div>
          </div>

          {client.notes && (
            <div className="pt-3 border-t border-[#E5E7EB]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] mb-1">
                Notes
              </p>
              <p className="text-xs text-[#6B7280] leading-relaxed">{client.notes}</p>
            </div>
          )}
        </Card>

        <Card padding="none" className="lg:col-span-8 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#111827]">
              Invoices ({clientInvoices.length})
            </h3>
          </div>

          {clientInvoices.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<FileText className="h-5 w-5" />}
                title="No invoices for this client"
                description="Generate an invoice for this client using AI or manual entry."
                action={
                  <Button
                    size="sm"
                    onClick={() => navigate(`/invoices/new?clientId=${client.id}`)}
                  >
                    Create Invoice
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {clientInvoices.map((inv) => (
                <Link
                  key={inv.id}
                  to={`/invoices/${inv.id}`}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-semibold text-[#111827] tabular-nums">
                        {inv.invoiceNumber}
                      </span>
                      <StatusBadge status={inv.status} />
                    </div>
                    <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                      Issued {formatDate(inv.issueDate)} &bull; Due {formatDate(inv.dueDate)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[#111827] tabular-nums">
                    {formatCurrency(inv.total, inv.currency)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      <ClientFormModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        initialClient={client}
        onSave={handleUpdateClient}
      />

      <ConfirmDialog
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeleteClient}
        title="Delete client?"
        description={`Remove ${client.company || client.name} from your directory?`}
        confirmLabel="Delete Client"
      />
    </div>
  );
}
