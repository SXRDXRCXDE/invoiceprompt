import type { InvoiceStatus } from '../../types';
import { Badge } from '../ui/Badge';

const statusVariantMap: Record<
  InvoiceStatus,
  'default' | 'success' | 'warning' | 'danger'
> = {
  Draft: 'default',
  Pending: 'warning',
  Paid: 'success',
  Overdue: 'danger',
};

export function StatusBadge({ status }: { status: InvoiceStatus }) {
  return <Badge variant={statusVariantMap[status]}>{status}</Badge>;
}
