import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { addClient } from '../../app/slices/clientsSlice';
import { updateInvoiceStatus } from '../../app/slices/invoicesSlice';
import { showToast } from '../../app/slices/settingsSlice';
import { ClientFormModal } from '../../components/clients/ClientFormModal';
import { StatusBadge } from '../../components/invoice/StatusBadge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import type { Client, Currency } from '../../types';
import { createId, formatCurrency, formatDate } from '../../utils/invoiceCalculations';

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function DashboardPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const invoices = useAppSelector((state) => state.invoices.items);
  const defaultCurrency = useAppSelector((state) => state.settings.preferences.defaultCurrency);
  const [clientModalOpen, setClientModalOpen] = useState(false);

  const stats = useMemo(() => {
    const totalInvoices = invoices.length;
    const paidInvoices = invoices.filter((i) => i.status === 'Paid');
    const pendingInvoices = invoices.filter((i) => i.status === 'Pending' || i.status === 'Overdue');
    const overdueCount = invoices.filter((i) => i.status === 'Overdue').length;

    const revenueByCurrency = paidInvoices.reduce<Record<Currency, number>>(
      (acc, inv) => {
        acc[inv.currency] = (acc[inv.currency] ?? 0) + inv.total;
        return acc;
      },
      { USD: 0, EUR: 0 }
    );

    return {
      totalInvoices,
      paidCount: paidInvoices.length,
      pendingCount: pendingInvoices.length,
      overdueCount,
      revenueByCurrency,
    };
  }, [invoices]);

  const chartData = useMemo(() => {
    // Group last 6 months in defaultCurrency (or primary currency with data) so values are never mixed
    const activeCurrency: Currency =
      invoices.some((i) => i.currency === defaultCurrency) ? defaultCurrency : 'USD';

    const monthBuckets = new Map<string, { label: string; paid: number; pending: number }>();

    // Anchor around the latest invoice month (or current month)
    const sortedDates = [...invoices]
      .map((i) => i.issueDate)
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort();
    const anchorIso = sortedDates[sortedDates.length - 1] ?? new Date().toISOString().slice(0, 10);
    const [anchorYear, anchorMonth] = anchorIso.split('-').map(Number);

    for (let offset = 5; offset >= 0; offset--) {
      const date = new Date(Date.UTC(anchorYear, anchorMonth - 1 - offset, 1));
      const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
      const label = `${MONTH_SHORT[date.getUTCMonth()]} '${String(date.getUTCFullYear()).slice(-2)}`;
      monthBuckets.set(key, { label, paid: 0, pending: 0 });
    }

    for (const inv of invoices) {
      if (inv.currency !== activeCurrency) continue;
      const monthKey = inv.issueDate.slice(0, 7);
      const bucket = monthBuckets.get(monthKey);
      if (!bucket) continue;
      if (inv.status === 'Paid') {
        bucket.paid = Math.round((bucket.paid + inv.total) * 100) / 100;
      } else if (inv.status === 'Pending' || inv.status === 'Overdue') {
        bucket.pending = Math.round((bucket.pending + inv.total) * 100) / 100;
      }
    }

    return {
      currency: activeCurrency,
      data: Array.from(monthBuckets.values()),
    };
  }, [invoices, defaultCurrency]);

  const recentInvoices = useMemo(() => {
    return [...invoices]
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate))
      .slice(0, 5);
  }, [invoices]);

  const outstandingInvoices = useMemo(() => {
    return [...invoices]
      .filter((inv) => inv.status === 'Pending' || inv.status === 'Overdue')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 5);
  }, [invoices]);

  const handleSaveClient = (client: Client) => {
    dispatch(addClient(client));
    dispatch(
      showToast({
        id: createId('toast'),
        type: 'success',
        message: `Added ${client.company || client.name} to clients.`,
      })
    );
  };

  const handleMarkPaid = (invoiceId: string, invoiceNumber: string) => {
    dispatch(updateInvoiceStatus({ id: invoiceId, status: 'Paid' }));
    dispatch(
      showToast({
        id: createId('toast'),
        type: 'success',
        message: `${invoiceNumber} marked as Paid.`,
      })
    );
  };

  const secondaryCurrency: Currency = defaultCurrency === 'USD' ? 'EUR' : 'USD';
  const primaryRevenue = stats.revenueByCurrency[defaultCurrency];
  const secondaryRevenue = stats.revenueByCurrency[secondaryCurrency];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card padding="sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Total Invoices</span>
            <span className="p-1.5 rounded-md bg-[#F8FAFC] border border-[#E5E7EB] text-[#6B7280]">
              <FileText className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#111827] tabular-nums">
            {stats.totalInvoices}
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">Across all statuses</p>
        </Card>

        <Card padding="sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Paid Invoices</span>
            <span className="p-1.5 rounded-md bg-green-50 border border-green-100 text-[#16A34A]">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#111827] tabular-nums">
            {stats.paidCount}
          </p>
          <p className="mt-1 text-xs text-[#16A34A] font-medium">Completed &amp; settled</p>
        </Card>

        <Card padding="sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Pending Invoices</span>
            <span className="p-1.5 rounded-md bg-amber-50 border border-amber-100 text-amber-600">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#111827] tabular-nums">
            {stats.pendingCount}
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            {stats.overdueCount > 0 ? (
              <span className="text-red-600 font-medium">{stats.overdueCount} overdue</span>
            ) : (
              'Awaiting payment'
            )}
          </p>
        </Card>

        <Card padding="sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Total Revenue (Paid)</span>
            <span className="p-1.5 rounded-md bg-[#EEF2FF] border border-indigo-100 text-[#4F46E5]">
              <DollarSign className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#111827] tabular-nums">
            {formatCurrency(primaryRevenue, defaultCurrency)}
          </p>
          <p className="mt-1 text-xs text-[#6B7280] tabular-nums">
            {secondaryRevenue > 0
              ? `+ ${formatCurrency(secondaryRevenue, secondaryCurrency)} (${secondaryCurrency})`
              : `${defaultCurrency} settled revenue`}
          </p>
        </Card>
      </div>

      {/* Chart + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
            <div>
              <h2 className="text-sm font-semibold text-[#111827]">Monthly Revenue Overview</h2>
              <p className="text-xs text-[#6B7280]">
                Paid vs. pending invoiced volume ({chartData.currency})
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#6B7280]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#4F46E5]" />
                Paid
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#CBD5E1]" />
                Pending
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData.data} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                  axisLine={{ stroke: '#E5E7EB' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val: number) =>
                    chartData.currency === 'EUR' ? `€${val}` : `$${val}`
                  }
                />
                <Tooltip
                  cursor={{ fill: '#F8FAFC' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(value: number) => formatCurrency(value, chartData.currency)}
                />
                <Bar dataKey="paid" name="Paid" fill="#4F46E5" radius={[4, 4, 0, 0]} maxBarSize={36} />
                <Bar
                  dataKey="pending"
                  name="Pending"
                  fill="#CBD5E1"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-4 flex flex-col justify-between space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-[#111827]">Quick Actions</h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Jump directly to your most common tasks
            </p>

            <div className="mt-4 space-y-2.5">
              <Button
                className="w-full justify-between"
                onClick={() => navigate('/invoices/new')}
              >
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  Create AI Invoice
                </span>
                <ArrowUpRight className="h-4 w-4" />
              </Button>

              <Button
                variant="secondary"
                className="w-full justify-between"
                onClick={() => setClientModalOpen(true)}
              >
                <span className="inline-flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-[#6B7280]" />
                  Add Client
                </span>
                <ArrowUpRight className="h-4 w-4 text-[#6B7280]" />
              </Button>

              <Button
                variant="secondary"
                className="w-full justify-between"
                onClick={() => navigate('/invoices')}
              >
                <span className="inline-flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#6B7280]" />
                  View All Invoices
                </span>
                <ArrowUpRight className="h-4 w-4 text-[#6B7280]" />
              </Button>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
            <p className="text-xs font-semibold text-[#111827]">Tip: Try a natural prompt</p>
            <p className="mt-1 text-xs text-[#6B7280] leading-relaxed">
              &ldquo;10 hours of consulting for Acme Corp at $120/hour, due in 30 days.&rdquo;
            </p>
          </div>
        </Card>
      </div>

      {/* Recent Invoices + Outstanding Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7" padding="none">
          <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#111827]">Recent Invoices</h2>
              <p className="text-xs text-[#6B7280]">Latest billing activity</p>
            </div>
            <Link
              to="/invoices"
              className="text-xs font-medium text-[#4F46E5] hover:text-[#4338CA]"
            >
              View all
            </Link>
          </div>

          {recentInvoices.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No invoices yet"
                description="Generate your first invoice from a natural language prompt."
                action={
                  <Button size="sm" onClick={() => navigate('/invoices/new')}>
                    Create Invoice
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {recentInvoices.map((inv) => (
                <Link
                  key={inv.id}
                  to={`/invoices/${inv.id}`}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-semibold text-[#111827] tabular-nums">
                        {inv.invoiceNumber}
                      </span>
                      <StatusBadge status={inv.status} />
                    </div>
                    <p className="text-xs text-[#6B7280] truncate mt-0.5">
                      {inv.clientName} &bull; Issued {formatDate(inv.issueDate)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-[#111827] tabular-nums">
                      {formatCurrency(inv.total, inv.currency)}
                    </p>
                    <p className="text-[11px] text-[#6B7280] tabular-nums">
                      Due {formatDate(inv.dueDate)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5" padding="none">
          <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#111827]">Outstanding Payments</h2>
              <p className="text-xs text-[#6B7280]">Pending and overdue balances</p>
            </div>
          </div>

          {outstandingInvoices.length === 0 ? (
            <div className="p-8 text-center">
              <CheckCircle2 className="h-8 w-8 text-[#16A34A] mx-auto mb-2" />
              <p className="text-sm font-medium text-[#111827]">All caught up</p>
              <p className="text-xs text-[#6B7280] mt-1">No pending or overdue invoices right now.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {outstandingInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/invoices/${inv.id}`}
                        className="text-sm font-medium text-[#111827] hover:text-[#4F46E5] truncate"
                      >
                        {inv.clientName}
                      </Link>
                      <StatusBadge status={inv.status} />
                    </div>
                    <p className="text-xs text-[#6B7280] tabular-nums mt-0.5">
                      {inv.invoiceNumber} &bull; Due {formatDate(inv.dueDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-sm font-semibold text-[#111827] tabular-nums">
                      {formatCurrency(inv.total, inv.currency)}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleMarkPaid(inv.id, inv.invoiceNumber)}
                    >
                      Mark Paid
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <ClientFormModal
        isOpen={clientModalOpen}
        onClose={() => setClientModalOpen(false)}
        onSave={handleSaveClient}
      />
    </div>
  );
}
