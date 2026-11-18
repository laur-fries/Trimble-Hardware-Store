import type { Order, InvoiceStatus } from '../types/order';
import {
  matchesTimeframe,
  type OrderListFilters,
} from './orderFilters';

export interface InvoiceDocumentRow {
  id: string;
  salesOrderNumber: string;
  dealerPoNumber: string;
  documentType: 'Tax Invoice' | 'Proforma Invoice';
  /** PRD lifecycle status; proforma documents have none. */
  invoiceStatus?: InvoiceStatus;
  placedTimestamp: string;
  amount: number;
}

export function buildInvoiceDocuments(orders: Order[]): InvoiceDocumentRow[] {
  return orders.flatMap<InvoiceDocumentRow>((order) => {
    const base = {
      salesOrderNumber: order.salesOrderNumber,
      dealerPoNumber: order.dealerPoNumber,
      placedTimestamp: order.placedTimestamp,
      amount: order.totalNetPrice,
    };
    if (!order.invoiceStatus) {
      return order.isProformaAvailable
        ? [{ ...base, id: `${order.salesOrderNumber}-proforma`, documentType: 'Proforma Invoice' as const }]
        : [];
    }
    if (order.invoiceStatus === 'Cancelled') return [];
    return [
      {
        ...base,
        id: `${order.salesOrderNumber}-tax`,
        documentType: 'Tax Invoice' as const,
        invoiceStatus: order.invoiceStatus,
      },
    ];
  });
}

function matchesInvoiceQuery(doc: InvoiceDocumentRow, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    doc.id.toLowerCase().includes(q) ||
    doc.salesOrderNumber.toLowerCase().includes(q) ||
    doc.dealerPoNumber.toLowerCase().includes(q) ||
    doc.documentType.toLowerCase().includes(q)
  );
}

export function filterInvoiceDocuments(
  docs: InvoiceDocumentRow[],
  filters: OrderListFilters
): InvoiceDocumentRow[] {
  return docs.filter((doc) => {
    if (!matchesTimeframe(doc.placedTimestamp, filters.billingPeriod)) return false;
    if (filters.documentType === 'proforma' && doc.documentType !== 'Proforma Invoice') {
      return false;
    }
    if (filters.documentType === 'tax' && doc.documentType !== 'Tax Invoice') {
      return false;
    }
    if (filters.invoiceTabStatus !== 'all') {
      if (doc.documentType !== 'Tax Invoice') return false;
      if (doc.invoiceStatus !== filters.invoiceTabStatus) return false;
    }
    return matchesInvoiceQuery(doc, filters.query);
  });
}
