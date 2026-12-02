import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Eye, Search, Trash2, UserPlus, Users } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import {
  addClient,
  deleteClient,
  setClientSearchQuery,
  updateClient,
} from '../../app/slices/clientsSlice';
import { showToast } from '../../app/slices/settingsSlice';
import { ClientFormModal } from '../../components/clients/ClientFormModal';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import type { Client, Currency } from '../../types';
import { createId, formatCurrency } from '../../utils/invoiceCalculations';

export function ClientsPage() {
  const dispatch = useAppDispatch();
  const { items: clients, searchQuery } = useAppSelector((state) => state.clients);
  const invoices = useAppSelector((state) => state.invoices.items);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.company.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q)
    );
  }, [clients, searchQuery]);

  const clientStatsMap = useMemo(() => {
    const map = new Map<
      string,
      { count: number; totalsByCurrency: Partial<Record<Currency, number>> }
    >();
    for (const inv of invoices) {
      if (!inv.clientId) continue;
      const entry = map.get(inv.clientId) ?? { count: 0, totalsByCurrency: {} };
      entry.count += 1;
      entry.totalsByCurrency[inv.currency] =
        (entry.totalsByCurrency[inv.currency] ?? 0) + inv.total;
      map.set(inv.clientId, entry);
    }
    return map;
  }, [invoices]);

  const formatTotalsSummary = (totals: Partial<Record<Currency, number>>) => {
    const entries = Object.entries(totals) as Array<[Currency, number]>;
    if (entries.length === 0) return '—';
    return entries.map(([cur, amt]) => formatCurrency(amt, cur)).join(' / ');
  };

  const handleSave = (client: Client) => {
    if (editingClient) {
      dispatch(updateClient(client));
      dispatch(
        showToast({
          id: createId('toast'),
          type: 'success',
          message: `Updated ${client.company || client.name}.`,
        })
      );
    } else {
      dispatch(addClient(client));
      dispatch(
        showToast({
          id: createId('toast'),
          type: 'success',
          message: `Added ${client.company || client.name}.`,
        })
      );
    }
    setEditingClient(null);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    dispatch(deleteClient(deleteTarget.id));
    dispatch(
      showToast({
        id: createId('toast'),
        type: 'info',
        message: `Removed ${deleteTarget.company || deleteTarget.name}.`,
      })
    );
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#111827]">Clients</h2>
          <p className="text-xs text-[#6B7280]">
            Manage client profiles, billing emails, and associated invoices
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingClient(null);
            setModalOpen(true);
          }}
        >
          <UserPlus className="h-4 w-4" />
          Add Client
        </Button>
      </div>

      <Card padding="sm">
        <div className="relative max-w-sm">
          <Search className="h-4 w-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => dispatch(setClientSearchQuery(e.target.value))}
            placeholder="Search by company, contact, or email..."
            aria-label="Search clients"
            className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]"
          />
        </div>
      </Card>

      {filteredClients.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No clients found"
          description="Add a client profile to autofill future invoices and track billing history."
          action={
            <Button
              size="sm"
              onClick={() => {
                setEditingClient(null);
                setModalOpen(true);
              }}
            >
              <UserPlus className="h-4 w-4" />
              Add Client
            </Button>
          }
        />
      ) : (
        <>
          <Card padding="none" className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                    <th className="py-3 px-4">Company</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Country</th>
                    <th className="py-3 px-4 text-right">Invoices</th>
                    <th className="py-3 px-4 text-right">Total Billed</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] text-sm">
                  {filteredClients.map((client) => {
                    const stats = clientStatsMap.get(client.id);
                    return (
                      <tr key={client.id} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="py-3.5 px-4">
                          <Link
                            to={`/clients/${client.id}`}
                            className="font-semibold text-[#111827] hover:text-[#4F46E5]"
                          >
                            {client.company || client.name}
                          </Link>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-[#111827]">{client.name}</p>
                          <p className="text-xs text-[#6B7280]">{client.email}</p>
                        </td>
                        <td className="py-3.5 px-4 text-[#6B7280]">
                          {client.country || '—'}
                        </td>
                        <td className="py-3.5 px-4 text-right text-[#111827] tabular-nums">
                          {stats?.count ?? 0}
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-[#111827] tabular-nums">
                          {formatTotalsSummary(stats?.totalsByCurrency ?? {})}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              to={`/clients/${client.id}`}
                              aria-label={`View ${client.company || client.name}`}
                              className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 rounded-md"
                            >
                              <Eye className="h-4 w-4" />
                            </Link>
                            <button
                              type="button"
                              aria-label={`Edit ${client.company || client.name}`}
                              onClick={() => {
                                setEditingClient(client);
                                setModalOpen(true);
                              }}
                              className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 rounded-md"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${client.company || client.name}`}
                              onClick={() => setDeleteTarget(client)}
                              className="p-1.5 text-[#6B7280] hover:text-red-600 hover:bg-red-50 rounded-md"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {filteredClients.map((client) => {
              const stats = clientStatsMap.get(client.id);
              return (
                <Card key={client.id} padding="sm" className="space-y-2.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <Link
                        to={`/clients/${client.id}`}
                        className="text-sm font-semibold text-[#111827] hover:text-[#4F46E5]"
                      >
                        {client.company || client.name}
                      </Link>
                      <p className="text-xs text-[#6B7280]">
                        {client.name} &bull; {client.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#6B7280]">
                    <span>{stats?.count ?? 0} invoices</span>
                    <span className="font-semibold text-[#111827] tabular-nums">
                      {formatTotalsSummary(stats?.totalsByCurrency ?? {})}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[#E5E7EB] flex items-center gap-2">
                    <Link to={`/clients/${client.id}`} className="flex-1">
                      <Button variant="secondary" size="sm" className="w-full">
                        View Details
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingClient(client);
                        setModalOpen(true);
                      }}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(client)}
                      className="text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}

      <ClientFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingClient(null);
        }}
        initialClient={editingClient}
        onSave={handleSave}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete client?"
        description={`Remove ${deleteTarget?.company || deleteTarget?.name || 'this client'} from your directory? Existing invoices will keep their historical client details.`}
        confirmLabel="Delete Client"
      />
    </div>
  );
}
