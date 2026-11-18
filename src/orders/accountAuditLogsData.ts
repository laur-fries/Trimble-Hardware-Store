import type { AuditLogEntry, Order } from '../types/order';
import {
  matchesAuditAction,
  matchesAuditQuery,
  matchesAuditTimeframe,
  type OrderListFilters,
} from './orderFilters';

export interface AccountAuditLogRow extends AuditLogEntry {
  id: string;
  relatedSalesOrder?: string;
}

export const SEED_ACCOUNT_AUDIT_LOGS: AccountAuditLogRow[] = [
  {
    id: 'audit-2026-001',
    timestamp: '2026-08-05T09:14:00.000Z',
    tid: 'john.doe@dealer.com',
    ipAddress: '192.168.1.1',
    location: 'Denver, CO, US',
    action: 'Order submitted for TRM-2026-099441',
    relatedSalesOrder: 'TRM-2026-099441',
  },
  {
    id: 'audit-2026-002',
    timestamp: '2026-07-28T15:42:00.000Z',
    tid: 'john.doe@dealer.com',
    ipAddress: '192.168.1.1',
    location: 'Denver, CO, US',
    action: 'Order submitted for TRM-2026-102938',
    relatedSalesOrder: 'TRM-2026-102938',
  },
  {
    id: 'audit-2026-003',
    timestamp: '2026-07-15T11:20:00.000Z',
    tid: 'dealer.ops@trimblehardware.demo',
    ipAddress: '198.51.100.22',
    location: 'Austin, TX, US',
    action: 'Shipping address deleted in address book',
  },
  {
    id: 'audit-2026-004',
    timestamp: '2026-06-10T13:05:00.000Z',
    tid: 'TID-JR-88421',
    ipAddress: '10.12.44.88',
    location: 'Denver, CO, US',
    action: 'Price book downloaded (Q3 2026 civil machine control)',
  },
  {
    id: 'audit-2026-005',
    timestamp: '2026-05-22T16:30:00.000Z',
    tid: 'admin@trimblehardware.demo',
    ipAddress: '203.0.113.9',
    location: 'Westminster, CO, US',
    action: 'User role changed for jordan.rivera@trimble.com (Buyer → Admin)',
  },
  {
    id: 'audit-2025-004',
    timestamp: '2025-11-02T08:45:00.000Z',
    tid: 'dealer.ops@trimblehardware.demo',
    ipAddress: '10.0.0.44',
    location: 'Austin, TX, US',
    action: 'Checkout completed for TRM-2025-881002',
    relatedSalesOrder: 'TRM-2025-881002',
  },
  {
    id: 'audit-2023-005',
    timestamp: '2023-03-18T14:00:00.000Z',
    tid: 'legacy.buyer@dealership.com',
    ipAddress: '172.16.0.8',
    location: 'Sunnyvale, CA, US',
    action: 'Discretionary discount request submitted',
  },
];

/**
 * Seed account events plus each order's own trail, newest first. Orders that
 * already have seeded account entries are skipped to avoid duplicates.
 */
export function buildAccountAuditLogs(orders: Order[]): AccountAuditLogRow[] {
  const seeded = new Set(
    SEED_ACCOUNT_AUDIT_LOGS.map((row) => row.relatedSalesOrder).filter(Boolean)
  );
  const orderRows = orders.flatMap((order) =>
    seeded.has(order.salesOrderNumber)
      ? []
      : (order.auditTrail ?? []).map((entry, index) => ({
          ...entry,
          id: `${order.salesOrderNumber}-audit-${index}`,
          action: `${order.salesOrderNumber}: ${entry.action}`,
          relatedSalesOrder: order.salesOrderNumber,
        }))
  );
  return [...SEED_ACCOUNT_AUDIT_LOGS, ...orderRows].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

export function filterAccountAuditLogs(
  rows: AccountAuditLogRow[],
  filters: OrderListFilters
): AccountAuditLogRow[] {
  return rows.filter(
    (row) =>
      matchesAuditTimeframe(row.timestamp, filters.auditTimeframe) &&
      matchesAuditAction(row.action, filters.auditAction) &&
      matchesAuditQuery(row, filters.query)
  );
}
