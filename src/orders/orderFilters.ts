import type { InvoiceStatus, Order, OrderStatus } from '../types/order';
import {
  getPendingDisplayStatus,
} from './pendingApprovalRows';
import { isPendingDiscountExpired, pendingExpirationDays } from './pendingDiscountHelpers';
import type { PendingDiscountRequest } from './types';

export type OrdersTabIndex = 0 | 1 | 2 | 3;

export type OrderStatusFilter =
  | 'all'
  | 'submitted'
  | 'processing'
  | 'shipped'
  | 'in_transit'
  | 'on_hold';

export type OrderTimeframeFilter = '30d' | '90d' | '6m' | '1y' | '2026' | '5y';

export type PlacedCarrierFilter =
  | 'all'
  | 'fedex_corporate'
  | 'fedex_ground'
  | 'ups_ground_freight'
  | 'freight_forwarder';

export type PlacedInvoiceFilter = 'all' | InvoiceStatus;

export type ApprovalStatusFilter =
  | 'all'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'expired';

export type OfferValidityFilter = 'all' | 'active' | 'expiring_7d' | 'expired_void';

export type RequestScopeFilter = 'all' | 'civil' | 'geospatial';

export type InvoiceTabStatusFilter = 'all' | InvoiceStatus;

export type InvoiceDocumentTypeFilter = 'all' | 'proforma' | 'tax';

export type AuditActionFilter =
  | 'all'
  | 'order_placed'
  | 'price_book'
  | 'address'
  | 'user_role';

export type AuditTimeframeFilter = '4y';

export interface OrderListFilters {
  query: string;
  /** Tab 0 — placed orders */
  status: OrderStatusFilter;
  timeframe: OrderTimeframeFilter;
  placedCarrier: PlacedCarrierFilter;
  placedInvoice: PlacedInvoiceFilter;
  actionRequiredOnly: boolean;
  /** Tab 1 — pending approvals */
  approvalStatus: ApprovalStatusFilter;
  offerValidity: OfferValidityFilter;
  requestScope: RequestScopeFilter;
  /** Tab 2 — invoices & proformas */
  invoiceTabStatus: InvoiceTabStatusFilter;
  documentType: InvoiceDocumentTypeFilter;
  billingPeriod: OrderTimeframeFilter;
  /** Tab 3 — account audit logs */
  auditAction: AuditActionFilter;
  auditTimeframe: AuditTimeframeFilter;
}

export const DEFAULT_ORDER_FILTERS: OrderListFilters = {
  query: '',
  status: 'all',
  timeframe: '5y',
  placedCarrier: 'all',
  placedInvoice: 'all',
  actionRequiredOnly: false,
  approvalStatus: 'all',
  offerValidity: 'all',
  requestScope: 'all',
  invoiceTabStatus: 'all',
  documentType: 'all',
  billingPeriod: '5y',
  auditAction: 'all',
  auditTimeframe: '4y',
};

export const ORDER_STATUS_OPTIONS: { value: OrderStatusFilter; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'submitted', label: 'Order submitted' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'in_transit', label: 'In transit' },
  { value: 'on_hold', label: 'On hold' },
];

/** Default first — PRD default Past 5 years. */
export const PLACED_TIMEFRAME_OPTIONS: { value: OrderTimeframeFilter; label: string }[] = [
  { value: '5y', label: 'Last 5 years' },
  { value: '1y', label: 'Last 12 months' },
  { value: '90d', label: 'Last 90 days' },
  { value: '30d', label: 'Last 30 days' },
];

export const PLACED_INVOICE_OPTIONS: { value: PlacedInvoiceFilter; label: string }[] = [
  { value: 'all', label: 'All invoices' },
  { value: 'Open', label: 'Open' },
  { value: 'Paid', label: 'Paid' },
  { value: 'Overdue', label: 'Overdue' },
  { value: 'Cancelled', label: 'Cancelled' },
];

export const PLACED_CARRIER_OPTIONS: { value: PlacedCarrierFilter; label: string }[] = [
  { value: 'all', label: 'All carriers' },
  { value: 'fedex_corporate', label: 'FedEx Corporate Freight' },
  { value: 'fedex_ground', label: 'FedEx Ground' },
  { value: 'ups_ground_freight', label: 'UPS Ground/Freight' },
  { value: 'freight_forwarder', label: 'Freight forwarder' },
];

export const APPROVAL_STATUS_OPTIONS: { value: ApprovalStatusFilter; label: string }[] = [
  { value: 'all', label: 'All requests' },
  { value: 'pending', label: 'Pending Trimble review' },
  { value: 'approved', label: 'Approved (locked cart)' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'expired', label: 'Expired' },
];

export const OFFER_VALIDITY_OPTIONS: { value: OfferValidityFilter; label: string }[] = [
  { value: 'all', label: 'All offers' },
  { value: 'active', label: 'Active offers (< 30 days)' },
  { value: 'expiring_7d', label: 'Expiring within 7 days' },
  { value: 'expired_void', label: 'Expired / voided' },
];

export const REQUEST_SCOPE_OPTIONS: { value: RequestScopeFilter; label: string }[] = [
  { value: 'all', label: 'All product lines' },
  { value: 'civil', label: 'Civil machine control' },
  { value: 'geospatial', label: 'Geospatial survey' },
];

export const INVOICE_TAB_STATUS_OPTIONS: { value: InvoiceTabStatusFilter; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'Open', label: 'Open' },
  { value: 'Paid', label: 'Paid' },
  { value: 'Overdue', label: 'Overdue' },
  { value: 'Cancelled', label: 'Cancelled' },
];

export const DOCUMENT_TYPE_OPTIONS: { value: InvoiceDocumentTypeFilter; label: string }[] = [
  { value: 'all', label: 'All documents' },
  { value: 'proforma', label: 'Proforma invoice (pre-shipment)' },
  { value: 'tax', label: 'Tax invoice (final / dispatched)' },
];

export const BILLING_PERIOD_OPTIONS: { value: OrderTimeframeFilter; label: string }[] = [
  { value: '5y', label: 'Past 5 years' },
  { value: '1y', label: 'Past 12 months' },
  { value: '90d', label: 'Past 90 days' },
  { value: '30d', label: 'Past 30 days' },
];

export const AUDIT_ACTION_OPTIONS: { value: AuditActionFilter; label: string }[] = [
  { value: 'all', label: 'All events' },
  { value: 'order_placed', label: 'Order placed' },
  { value: 'price_book', label: 'Price book downloaded' },
  { value: 'address', label: 'Address added/deleted' },
  { value: 'user_role', label: 'User role changed' },
];

export const AUDIT_TIMEFRAME_OPTIONS: { value: AuditTimeframeFilter; label: string }[] = [
  { value: '4y', label: 'Past 4 years' },
];

/** Filters applied beyond defaults; search text is not counted. */
export function countActiveOrderFilters(
  filters: OrderListFilters,
  tab: OrdersTabIndex
): number {
  switch (tab) {
    case 0:
      return (
        (filters.actionRequiredOnly ? 1 : 0) +
        (filters.status !== 'all' ? 1 : 0) +
        (filters.timeframe !== '5y' ? 1 : 0) +
        (filters.placedCarrier !== 'all' ? 1 : 0) +
        (filters.placedInvoice !== 'all' ? 1 : 0)
      );
    case 1:
      return (
        (filters.approvalStatus !== 'all' ? 1 : 0) +
        (filters.offerValidity !== 'all' ? 1 : 0) +
        (filters.requestScope !== 'all' ? 1 : 0)
      );
    case 2:
      return (
        (filters.invoiceTabStatus !== 'all' ? 1 : 0) +
        (filters.documentType !== 'all' ? 1 : 0) +
        (filters.billingPeriod !== '5y' ? 1 : 0)
      );
    case 3:
      return (
        (filters.auditAction !== 'all' ? 1 : 0) +
        (filters.auditTimeframe !== '4y' ? 1 : 0)
      );
    default:
      return 0;
  }
}

const ON_HOLD_STATUSES: OrderStatus[] = [
  'ON_HOLD_CREDIT',
  'ON_HOLD_EEUC',
  'ON_HOLD_SHIPPING',
];

function matchesStatusFilter(status: OrderStatus, filter: OrderStatusFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'submitted') return status === 'ORDER_SUBMITTED';
  if (filter === 'processing') return status === 'PROCESSING';
  if (filter === 'shipped') return status === 'SHIPPED' || status === 'DELIVERED';
  if (filter === 'in_transit') return status === 'IN_TRANSIT';
  if (filter === 'on_hold') return ON_HOLD_STATUSES.includes(status);
  return true;
}

export function matchesTimeframe(iso: string, filter: OrderTimeframeFilter): boolean {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return true;
  const now = Date.now();
  const ms = date.getTime();
  switch (filter) {
    case '30d':
      return ms >= now - 30 * 24 * 60 * 60 * 1000;
    case '90d':
      return ms >= now - 90 * 24 * 60 * 60 * 1000;
    case '6m':
      return ms >= now - 183 * 24 * 60 * 60 * 1000;
    case '1y':
      return ms >= now - 365 * 24 * 60 * 60 * 1000;
    case '2026':
      return date.getFullYear() === 2026;
    case '5y':
    default:
      return ms >= now - 5 * 365 * 24 * 60 * 60 * 1000;
  }
}

function matchesPlacedCarrier(carrierName: string, filter: PlacedCarrierFilter): boolean {
  if (filter === 'all') return true;
  const c = carrierName.toLowerCase();
  switch (filter) {
    case 'fedex_corporate':
      return c.includes('fedex') && (c.includes('freight') || c.includes('express'));
    case 'fedex_ground':
      return c.includes('fedex') && !c.includes('freight');
    case 'ups_ground_freight':
      return c.includes('ups');
    case 'freight_forwarder':
      return (
        c.includes('freight') ||
        c.includes('forwarder') ||
        c.includes('ltl') ||
        c.includes('logistics')
      );
    default:
      return true;
  }
}

function isActionRequired(order: Order): boolean {
  return ON_HOLD_STATUSES.includes(order.status) || order.invoiceStatus === 'Overdue';
}

function matchesPlacedQuery(order: Order, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (order.salesOrderNumber.toLowerCase().includes(q)) return true;
  if (order.dealerPoNumber.toLowerCase().includes(q)) return true;
  if (order.trackingNumber?.toLowerCase().includes(q)) return true;
  return order.lineItems.some(
    (line) =>
      line.pn.toLowerCase().includes(q) || line.title.toLowerCase().includes(q)
  );
}

export function filterOrders(orders: Order[], filters: OrderListFilters): Order[] {
  return orders.filter(
    (order) =>
      matchesPlacedQuery(order, filters.query) &&
      matchesStatusFilter(order.status, filters.status) &&
      matchesTimeframe(order.placedTimestamp, filters.timeframe) &&
      matchesPlacedCarrier(order.carrierName, filters.placedCarrier) &&
      (filters.placedInvoice === 'all' ||
        order.invoiceStatus === filters.placedInvoice) &&
      (!filters.actionRequiredOnly || isActionRequired(order))
  );
}

function matchesPendingQuery(request: PendingDiscountRequest, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (request.requestId.toLowerCase().includes(q)) return true;
  if (request.dealerPoRef?.toLowerCase().includes(q)) return true;
  if (request.submittedByEmail?.toLowerCase().includes(q)) return true;
  if (request.submittedByTid?.toLowerCase().includes(q)) return true;
  return request.items.some(
    (item) =>
      item.partNumber.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q)
  );
}

function matchesOfferValidity(
  request: PendingDiscountRequest,
  filter: OfferValidityFilter
): boolean {
  if (filter === 'all') return true;
  const expired = isPendingDiscountExpired(request);
  const days = pendingExpirationDays(request);
  if (filter === 'expired_void') {
    return expired || getPendingDisplayStatus(request) === 'expired';
  }
  if (filter === 'expiring_7d') {
    return !expired && days != null && days > 0 && days <= 7;
  }
  if (filter === 'active') {
    return !expired && getPendingDisplayStatus(request) !== 'expired';
  }
  return true;
}

function matchesRequestScope(
  items: PendingDiscountRequest['items'],
  filter: RequestScopeFilter
): boolean {
  if (filter === 'all') return true;
  const blob = items
    .map((item) => `${item.title} ${item.partNumber}`.toLowerCase())
    .join(' ');
  if (filter === 'civil') {
    return /civil|machine control|grade|earthworks|dozer|motor grader/.test(blob);
  }
  if (filter === 'geospatial') {
    return /gnss|gps|survey|geospatial|total station|optical|receiver|antenna/.test(
      blob
    );
  }
  return true;
}

export function filterPending(
  requests: PendingDiscountRequest[],
  filters: OrderListFilters
): PendingDiscountRequest[] {
  return requests.filter(
    (request) =>
      matchesPendingQuery(request, filters.query) &&
      (filters.approvalStatus === 'all' ||
        getPendingDisplayStatus(request) === filters.approvalStatus) &&
      matchesOfferValidity(request, filters.offerValidity) &&
      matchesRequestScope(request.items, filters.requestScope)
  );
}

const FOUR_YEARS_MS = 4 * 365 * 24 * 60 * 60 * 1000;

export function matchesAuditTimeframe(iso: string, filter: AuditTimeframeFilter): boolean {
  if (filter !== '4y') return true;
  const ms = new Date(iso).getTime();
  return !Number.isNaN(ms) && ms >= Date.now() - FOUR_YEARS_MS;
}

export function matchesAuditAction(action: string, filter: AuditActionFilter): boolean {
  const a = action.toLowerCase();
  switch (filter) {
    case 'all':
      return true;
    case 'order_placed':
      return a.includes('order submitted') || a.includes('checkout completed');
    case 'price_book':
      return a.includes('price book');
    case 'address':
      return a.includes('address');
    case 'user_role':
      return a.includes('role');
    default:
      return true;
  }
}

export function matchesAuditQuery(
  row: { action: string; tid: string; ipAddress: string; relatedSalesOrder?: string },
  query: string
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    row.tid.toLowerCase().includes(q) ||
    row.ipAddress.includes(q) ||
    row.action.toLowerCase().includes(q) ||
    row.relatedSalesOrder?.toLowerCase().includes(q) ||
    false
  );
}

export function clearOrderFiltersForTab(
  filters: OrderListFilters,
  tab: OrdersTabIndex
): OrderListFilters {
  const keepQuery = { ...filters, query: filters.query };
  switch (tab) {
    case 0:
      return {
        ...keepQuery,
        status: 'all',
        timeframe: '5y',
        placedCarrier: 'all',
        placedInvoice: 'all',
        actionRequiredOnly: false,
      };
    case 1:
      return {
        ...keepQuery,
        approvalStatus: 'all',
        offerValidity: 'all',
        requestScope: 'all',
      };
    case 2:
      return {
        ...keepQuery,
        invoiceTabStatus: 'all',
        documentType: 'all',
        billingPeriod: '5y',
      };
    case 3:
      return { ...keepQuery, auditAction: 'all', auditTimeframe: '4y' };
    default:
      return keepQuery;
  }
}

export const ORDERS_SEARCH_A11Y: Record<
  OrdersTabIndex,
  { placeholder: string; ariaLabel: string; footnote: string }
> = {
  0: {
    placeholder: 'Search by Order number or Dealer PO number',
    ariaLabel: 'Search placed orders by sales order, dealer PO, part number, or tracking number',
    footnote:
      'Logistics and delivery filters apply to placed sales orders. Order history is retained for five years.',
  },
  1: {
    placeholder: 'Search by request / DA#, Dealer PO#, or submitter name',
    ariaLabel: 'Search pending approvals by DA number, dealer PO, or submitter',
    footnote:
      'Margin and expiration filters apply to discretionary discount requests. Approved carts stay active for 30 days.',
  },
  2: {
    placeholder: 'Search by invoice #, proforma #, sales order (SO#), or Dealer PO#',
    ariaLabel: 'Search invoices by document number, sales order, or dealer PO',
    footnote:
      'Accounting filters apply to proforma and tax invoices. Billing history follows tax compliance retention.',
  },
  3: {
    placeholder: 'Search by user TID, user email, IP address, or order ref',
    ariaLabel: 'Search audit logs by user, email, IP address, or order reference',
    footnote: 'Governance filters apply to account audit events. Logs are retained for four years.',
  },
};
