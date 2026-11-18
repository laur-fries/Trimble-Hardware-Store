import { useEffect, useMemo, useRef, useState } from 'react';
import { ModusWcTable } from '@trimble-oss/moduswebcomponents-react';
import type { ITableColumn } from '@trimble-oss/moduswebcomponents';
import { formatUsd } from '../../cart/CartContext';
import {
  pendingStatusTone,
  type PendingApprovalRowData,
} from '../../orders/pendingApprovalRows';
import PendingApprovalMobileCard from './PendingApprovalMobileCard';

export type PendingApprovalsTableProps = {
  rows: PendingApprovalRowData[];
  onViewProposal: (sourceDaId: string) => void;
  onDelete: (sourceDaId: string) => void;
  onCheckout: (sourceDaId: string) => void;
  onResubmit: (sourceDaId: string) => void;
  onEditResubmit: (sourceDaId: string) => void;
  onRevertToStandardCart: (sourceDaId: string) => void;
};

type Handlers = Omit<PendingApprovalsTableProps, 'rows'>;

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

function statusPill(row: PendingApprovalRowData): HTMLElement {
  const tone = pendingStatusTone(row.statusBadgeColor);
  const node = modus('modus-wc-badge', {
    variant: 'outlined',
    color: row.statusBadgeColor,
    size: 'sm',
    'custom-class': `orders-invoice-pill pending-status-pill pending-status-pill--${tone}`,
  });
  node.append(row.statusBadgeLabel);
  return node;
}

function stopRowClick(event: Event) {
  event.stopPropagation();
}

function closeOverflowMenu(event: Event) {
  const host = (event.target as HTMLElement | null)?.closest('modus-wc-dropdown-menu');
  if (host) {
    (host as HTMLElement & { menuVisible: boolean }).menuVisible = false;
  }
}

function buildActionsCell(
  row: PendingApprovalRowData,
  handlers: React.RefObject<Handlers>
): HTMLElement {
  const wrap = el('div', 'pending-approvals-actions');
  wrap.addEventListener('click', stopRowClick);

  const h = handlers.current!;
  const id = row.sourceDaId;

  if (row.primaryAction === 'checkout') {
    const btn = modus('modus-wc-button', {
      color: 'primary',
      variant: 'filled',
      size: 'sm',
      'custom-class': 'pending-approvals-primary-action',
      'aria-label': `Proceed to checkout for ${row.requestId}`,
    });
    btn.append(icon('arrow_right', 'xs'), 'Proceed to checkout');
    btn.addEventListener('buttonClick', () => h.onCheckout(id));
    wrap.append(btn);
  }

  const menu = modus('modus-wc-dropdown-menu', {
    'button-aria-label': `More actions for ${row.requestId}`,
    'button-variant': 'filled',
    'button-color': 'tertiary',
    'button-size': 'sm',
    'button-shape': 'square',
    'menu-placement': 'bottom-end',
    'menu-size': 'sm',
    'menu-strategy': 'fixed',
    'custom-class': 'orders-table-more-menu',
  });
  menu.addEventListener('menuVisibilityChange', (event: Event) => {
    const isVisible = (event as CustomEvent<{ isVisible: boolean }>).detail?.isVisible;
    menu.classList.toggle('orders-table-more-menu--open', Boolean(isVisible));
  });
  const trigger = el('div');
  trigger.slot = 'button';
  trigger.append(icon('more_vertical', 'sm'));
  const items = el('div');
  items.slot = 'menu';

  const addMenuItem = (value: string, label: string, iconName: string, run: () => void) => {
    const item = modus('modus-wc-menu-item', { label, value, size: 'sm' });
    const glyph = icon(iconName, 'sm');
    glyph.slot = 'start-icon';
    item.append(glyph);
    item.addEventListener('itemSelect', (e: Event) => {
      closeOverflowMenu(e);
      run();
    });
    items.append(item);
  };

  if (row.primaryAction === 'resubmit') {
    addMenuItem('resubmit', 'Resubmit request', 'refresh', () => h.onResubmit(id));
  }
  if (row.primaryAction === 'edit') {
    addMenuItem('edit', 'Edit and resubmit', 'file_edit', () => h.onEditResubmit(id));
  }
  addMenuItem('view', 'View proposal', 'visibility_on', () => h.onViewProposal(id));
  addMenuItem('revert', 'Revert to standard cart', 'undo', () => h.onRevertToStandardCart(id));
  addMenuItem('delete', 'Delete request', 'delete', () => h.onDelete(id));

  menu.append(trigger, items);
  wrap.append(menu);
  return wrap;
}

function buildColumns(handlers: React.RefObject<Handlers>): ITableColumn[] {
  const columns: ITableColumn[] = [
    {
      id: 'request',
      header: 'Request / DA#',
      accessor: 'requestId',
      width: '10rem',
      className: 'pending-col-request',
      cellRenderer: (_v, row) => {
        const data = row as PendingApprovalRowData;
        return el('div', 'pending-approvals-primary font-mono', data.requestId);
      },
    },
    {
      id: 'timeline',
      header: 'Timeline',
      accessor: 'submittedLabel',
      width: '11rem',
      className: 'pending-col-timeline',
      cellRenderer: (_v, row) => renderTimeline(row as PendingApprovalRowData),
    },
    {
      id: 'details',
      header: 'Items & details',
      accessor: 'lineCount',
      width: '16rem',
      sortable: false,
      className: 'pending-col-details',
      cellRenderer: (_v, row) => renderDetails(row as PendingApprovalRowData),
    },
    {
      id: 'status',
      header: 'Status',
      accessor: 'statusBadgeLabel',
      width: '9rem',
      sortable: false,
      className: 'pending-col-status',
      cellRenderer: (_v, row) => statusPill(row as PendingApprovalRowData),
    },
    {
      id: 'pricing',
      header: 'Pricing & savings',
      accessor: 'approvedTotal',
      width: '10rem',
      className: 'pending-col-pricing pending-approvals-num',
      cellRenderer: (_v, row) => renderPricing(row as PendingApprovalRowData),
    },
    {
      id: 'actions',
      header: 'Actions',
      accessor: 'sourceDaId',
      width: '1%',
      sortable: false,
      className: 'pending-col-actions pending-approvals-actions-col',
      cellRenderer: (_v, row) =>
        buildActionsCell(row as PendingApprovalRowData, handlers),
    },
  ];

  return columns;
}

function renderTimeline(row: PendingApprovalRowData): HTMLElement {
  const wrap = el('div', 'pending-approvals-cell');
  wrap.append(el('div', 'pending-approvals-primary', row.submittedLabel));
  if (row.expired) {
    wrap.append(
      el(
        'div',
        'pending-approvals-secondary pending-approvals-expired-note',
        'Expired (locked cart voided)'
      )
    );
  } else if (row.expiresInDays != null && row.displayStatus !== 'pending') {
    wrap.append(
      el(
        'div',
        'pending-approvals-secondary',
        `Expires in ${row.expiresInDays} days`
      )
    );
  } else if (row.displayStatus === 'pending') {
    wrap.append(
      el('div', 'pending-approvals-secondary', 'Awaiting Trimble review')
    );
  }
  return wrap;
}

function renderDetails(row: PendingApprovalRowData): HTMLElement {
  const wrap = el('div', 'pending-approvals-details-cell');
  wrap.append(
    el(
      'div',
      'pending-approvals-primary',
      `${row.lineCount} ${row.lineCount === 1 ? 'line' : 'lines'} · ${row.unitCount} ${
        row.unitCount === 1 ? 'unit' : 'units'
      }`
    ),
    el('div', 'pending-approvals-secondary pending-approvals-destination', row.shipTo)
  );
  if (row.reviewerNote) {
    const note = el('p', 'pending-approvals-reviewer-note');
    note.append(
      el('span', 'pending-approvals-reviewer-note-label', 'Trimble note: '),
      row.reviewerNote
    );
    wrap.append(note);
  }
  return wrap;
}

function renderPricing(row: PendingApprovalRowData): HTMLElement {
  const wrap = el('div', 'pending-approvals-pricing-cell');
  wrap.append(
    el('div', 'pending-approvals-primary tabular-nums', formatUsd(row.approvedTotal)),
    el(
      'div',
      'pending-approvals-secondary pending-approvals-original tabular-nums',
      `Orig: ${formatUsd(row.originalTotal)}`
    ),
    el(
      'div',
      'pending-approvals-savings tabular-nums',
      `Save ${formatUsd(row.savingsAmount)}`
    )
  );
  return wrap;
}

/**
 * Pending discretionary discount requests — dense ledger on md+, compact cards on mobile.
 */
export default function PendingApprovalsTable({ rows, ...handlers }: PendingApprovalsTableProps) {
  const handlersRef = useRef<Handlers>(handlers);
  handlersRef.current = handlers;

  const columns = useMemo(() => buildColumns(handlersRef), []);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [rows]);

  return (
    <>
      <div
        className="pending-approvals-mobile-list md:hidden"
        role="list"
        aria-label="Pending discount approvals"
      >
        {rows.map((row) => (
          <div key={row.sourceDaId} role="listitem">
            <PendingApprovalMobileCard row={row} {...handlers} />
          </div>
        ))}
      </div>

      <div className="pending-approvals-table hidden min-w-0 md:block">
        <ModusWcTable
          columns={columns}
          data={rows as unknown as Record<string, unknown>[]}
          density="compact"
          hover
          sortable
          paginated={rows.length > PAGE_SIZE_OPTIONS[0]}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          showPageSizeSelector
          currentPage={page}
          caption="Pending discount approvals"
          onPaginationChange={(e: CustomEvent<{ currentPage: number }>) =>
            setPage(e.detail.currentPage)
          }
          onRowClick={(e: CustomEvent<{ row: Record<string, unknown> }>) => {
            const id = (e.detail.row as unknown as PendingApprovalRowData).sourceDaId;
            window.setTimeout(() => handlersRef.current.onViewProposal(id), 0);
          }}
        />
      </div>
    </>
  );
}
