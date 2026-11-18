import { useEffect, useMemo, useRef, useState } from 'react';
import { ModusWcTable } from '@trimble-oss/moduswebcomponents-react';
import type { ITableColumn } from '@trimble-oss/moduswebcomponents';
import { formatUsd } from '../../cart/CartContext';
import {
  downloadableDocumentKind,
  invoiceDownloadLabel,
  invoiceStatePresentation,
  LOGISTICS_STATUS_GLYPHS,
} from '../../orders/orderRows';
import type { InvoiceDocumentKind, OrderRowData } from '../../types/order';

export type OrdersTableProps = {
  orders: OrderRowData[];
  onViewDetails: (soNumber: string) => void;
  onDownloadDocument: (soNumber: string, kind: InvoiceDocumentKind) => void;
  onReorder: (soNumber: string) => void;
  onReportIssue: (soNumber: string) => void;
  onPackout?: (soNumber: string) => void;
};

type Handlers = Omit<OrdersTableProps, 'orders'>;

const PAGE_SIZE_OPTIONS = [10, 25, 50];

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function modus(tag: string, attrs: Record<string, string>): HTMLElement {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

function icon(name: string, size = 'xs', variant?: string): HTMLElement {
  const node = modus('modus-wc-icon', { name, size, decorative: '' });
  if (variant) node.setAttribute('variant', variant);
  return node;
}

function twoLine(primary: string | Node, secondary: string, primaryClass = ''): HTMLElement {
  const wrap = el('div', 'orders-table-cell');
  const top = el('div', `orders-table-primary ${primaryClass}`.trim());
  top.append(primary);
  wrap.append(top, el('div', 'orders-table-secondary', secondary));
  return wrap;
}

function formatPlacedDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
}

/** Glyph + neutral text; holds add the reason underneath. */
function renderLogisticsStatus(order: OrderRowData): HTMLElement {
  const { tone, icon: glyph } = LOGISTICS_STATUS_GLYPHS[order.logisticsStatus];
  const status = el('span', `orders-status orders-status--${tone}`);
  const mark = icon(glyph, 'xs', 'solid');
  mark.classList.add('orders-status-glyph');
  status.append(mark, el('span', undefined, order.logisticsStatus));
  if (order.logisticsStatus !== 'On hold' || !order.holdReason) return status;

  const cell = el('div', 'orders-status-hold');
  cell.append(status, el('span', 'orders-status-hold-reason', order.holdReason));
  return cell;
}

type InvoicePillTone = 'open' | 'paid' | 'overdue' | 'void';

const INVOICE_PILL_TONES: Record<NonNullable<OrderRowData['invoiceStatus']>, InvoicePillTone> = {
  Open: 'open',
  Paid: 'paid',
  Overdue: 'overdue',
  Cancelled: 'void',
};

const INVOICE_BADGE_COLORS: Record<
  NonNullable<OrderRowData['invoiceStatus']>,
  'warning' | 'success' | 'danger' | 'tertiary'
> = {
  Open: 'warning',
  Paid: 'success',
  Overdue: 'danger',
  Cancelled: 'tertiary',
};

/** Modus outlined badges; due dates and descriptions live in the tooltip. */
function renderInvoiceStatus(order: OrderRowData): HTMLElement {
  const invoiceStatus = order.invoiceStatus ?? 'Open';
  const presentation = invoiceStatePresentation({ ...order, invoiceStatus });
  const tone = INVOICE_PILL_TONES[invoiceStatus];
  const pill = modus('modus-wc-badge', {
    variant: 'outlined',
    color: INVOICE_BADGE_COLORS[invoiceStatus],
    size: 'sm',
    'custom-class': `orders-invoice-pill orders-invoice-pill--${tone}`,
  });
  pill.append(invoiceStatus === 'Cancelled' ? 'Cancelled' : invoiceStatus);
  const due =
    invoiceStatus === 'Open' && order.invoiceDueDate
      ? ` Due ${order.invoiceDueDate}.`
      : '';
  pill.title = `${presentation.description}${due}`;
  return pill;
}

/**
 * Column headers repeated inside each cell; visible only in the mobile card layout.
 * Order / PO and Status form the card header, so they carry no label.
 */
const MOBILE_LABELS: Record<string, string> = {
  placed: 'Placed',
  fulfillment: 'Fulfillment',
  netTotal: 'Net total',
  invoice: 'Invoice',
};

function withMobileLabel(label: string, content: string | HTMLElement): HTMLElement {
  const field = el('div', 'orders-table-field');
  const value = el('div', 'orders-table-field-value');
  value.append(content);
  field.append(el('span', 'orders-table-mobile-label', label), value);
  return field;
}

/** Keeps in-row controls from also triggering the row's open-details click. */
function stopRowClick(event: Event): void {
  event.stopPropagation();
}

function buildColumns(handlers: React.RefObject<Handlers>): ITableColumn[] {
  const call = <K extends keyof Handlers>(key: K) =>
    handlers.current[key] as NonNullable<Handlers[K]>;

  const columns: ITableColumn[] = [
    {
      id: 'order',
      header: 'Order/PO number',
      accessor: 'salesOrderNumber',
      className: 'orders-col-order',
      sortable: false,
      cellRenderer: (_v, row) => {
        const order = row as OrderRowData;
        const so = order.salesOrderNumber;
        const link = modus('modus-wc-button', {
          color: 'primary',
          variant: 'borderless',
          size: 'sm',
          class: 'cart-text-link-host orders-so-link',
          'custom-class': 'cart-text-link part-number',
          'aria-label': `View details for ${so}`,
        });
        link.append(so);
        link.addEventListener('click', stopRowClick);
        link.addEventListener('buttonClick', () => call('onViewDetails')(so));
        return twoLine(link, `PO: ${order.dealerPoNumber}`);
      },
    },
    {
      id: 'placed',
      header: 'Placed',
      accessor: 'placedDate',
      width: '9.5rem',
      className: 'orders-col-placed',
      cellRenderer: (_v, row) => {
        const order = row as OrderRowData;
        const cell = twoLine(formatPlacedDate(order.placedDate), order.placedBy);
        cell.title = order.placedBy;
        return cell;
      },
    },
    {
      id: 'fulfillment',
      header: 'Fulfillment',
      accessor: 'totalItemCount',
      className: 'orders-col-fulfillment',
      width: '16rem',
      sortable: false,
      cellRenderer: (_v, row) => {
        const order = row as OrderRowData;
        const top = el('span', 'orders-table-inline');
        top.append(
          el(
            'span',
            undefined,
            `${order.totalItemCount} ${order.totalItemCount === 1 ? 'item' : 'items'}`
          )
        );
        top.append(
          el('span', 'orders-table-sep', '•'),
          el(
            'span',
            'orders-table-shipments',
            `${order.shipmentCount} ${order.shipmentCount === 1 ? 'shipment' : 'shipments'}`
          )
        );

        const route = el('div', 'orders-table-secondary');
        route.title = order.carrierSummary
          ? `${order.warehouseSummary} (${order.carrierSummary})`
          : order.warehouseSummary;
        route.append(order.warehouseSummary);
        if (order.carrierSummary) {
          route.append(' ', el('span', 'orders-table-carrier', `(${order.carrierSummary})`));
        }

        const wrap = el('div', 'orders-table-cell');
        const primary = el('div', 'orders-table-primary');
        primary.append(top);
        wrap.append(primary, route);
        return wrap;
      },
    },
    {
      id: 'status',
      header: 'Order status',
      accessor: 'logisticsStatus',
      width: '10rem',
      className: 'orders-col-status',
      cellRenderer: (_v, row) => renderLogisticsStatus(row as OrderRowData),
    },
    {
      id: 'netTotal',
      header: 'Net total',
      accessor: 'netTotal',
      width: '8.5rem',
      className: 'orders-table-num',
      cellRenderer: (_v, row) => {
        const order = row as OrderRowData;
        const total = el('span', 'orders-table-total tabular-nums', formatUsd(order.netTotal));
        total.title = order.paymentTerms;
        return total;
      },
    },
    {
      id: 'invoice',
      header: 'Invoice status',
      accessor: 'invoiceStatus',
      width: '8.5rem',
      sortable: false,
      className: 'orders-table-invoice-col',
      cellRenderer: (_v, row) => renderInvoiceStatus(row as OrderRowData),
    },
    {
      id: 'actions',
      header: 'Actions',
      accessor: 'salesOrderNumber',
      width: '5rem',
      sortable: false,
      className: 'orders-table-actions-col',
      cellRenderer: (_v, row) => {
        const order = row as OrderRowData;
        const so = order.salesOrderNumber;
        const wrap = el('div', 'orders-table-actions');
        wrap.addEventListener('click', stopRowClick);

        const menu = modus('modus-wc-dropdown-menu', {
          'button-aria-label': `More actions for ${so}`,
          'button-variant': 'filled',
          'button-color': 'tertiary',
          'button-size': 'sm',
          'button-shape': 'square',
          'menu-placement': 'bottom-end',
          'menu-strategy': 'fixed',
          'menu-size': 'sm',
          'menu-bordered': 'true',
          'custom-class': 'orders-table-more-menu',
        });
        menu.addEventListener('menuVisibilityChange', (event: Event) => {
          const isVisible = (event as CustomEvent<{ isVisible: boolean }>).detail
            ?.isVisible;
          menu.classList.toggle('orders-table-more-menu--open', Boolean(isVisible));
        });
        const trigger = el('div');
        trigger.slot = 'button';
        trigger.append(icon('more_vertical', 'sm'));
        const items = el('div');
        items.slot = 'menu';

        const actions: [string, string, string, () => void][] = [];
        const documentKind = downloadableDocumentKind(order);
        if (documentKind) {
          actions.push([
            'document',
            invoiceDownloadLabel(documentKind),
            'download',
            () => call('onDownloadDocument')(so, documentKind),
          ]);
        }
        actions.push(['reorder', 'Reorder all items', 'refresh', () => call('onReorder')(so)]);
        actions.push([
          'issue',
          'Report issue',
          'comment_message',
          () => call('onReportIssue')(so),
        ]);
        for (const [value, label, iconName, run] of actions) {
          const item = modus('modus-wc-menu-item', { label, value });
          const glyph = icon(iconName, 'sm');
          glyph.slot = 'start-icon';
          item.append(glyph);
          item.addEventListener('itemSelect', () => {
            (menu as HTMLElement & { menuVisible: boolean }).menuVisible = false;
            run();
          });
          items.append(item);
        }
        menu.append(trigger, items);

        wrap.append(menu);
        return wrap;
      },
    },
  ];

  return columns.map((column) => {
    const label = MOBILE_LABELS[column.id];
    const render = column.cellRenderer;
    if (!label || !render) return column;
    return { ...column, cellRenderer: (value, row) => withMobileLabel(label, render(value, row)) };
  });
}

/**
 * Dense placed-orders table: every order renders as one fixed-height row
 * regardless of line or shipment count. Full manifests live in the detail drawer.
 */
export default function OrdersTable({ orders, ...handlers }: OrdersTableProps) {
  const handlersRef = useRef<Handlers>(handlers);
  handlersRef.current = handlers;

  const columns = useMemo(() => buildColumns(handlersRef), []);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [orders]);

  return (
    <div className="orders-table min-w-0">
      <ModusWcTable
        columns={columns}
        data={orders as unknown as Record<string, unknown>[]}
        density="compact"
        hover
        sortable
        paginated={orders.length > PAGE_SIZE_OPTIONS[0]}
        pageSizeOptions={PAGE_SIZE_OPTIONS}
        showPageSizeSelector
        currentPage={page}
        caption="Placed orders"
        onPaginationChange={(e: CustomEvent<{ currentPage: number }>) =>
          setPage(e.detail.currentPage)
        }
        onRowClick={(e: CustomEvent<{ row: Record<string, unknown> }>) => {
          const so = (e.detail.row as unknown as OrderRowData).salesOrderNumber;
          // The drawer closes on outside clicks; open it after this click finishes bubbling.
          window.setTimeout(() => handlersRef.current.onViewDetails(so), 0);
        }}
      />
    </div>
  );
}
