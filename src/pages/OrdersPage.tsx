import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ModusWcAlert,
  ModusWcBadge,
  ModusWcCard,
  ModusWcTabs,
  ModusWcTypography,
} from '@trimble-oss/moduswebcomponents-react';
import type { ITab } from '@trimble-oss/moduswebcomponents';
import { formatUsd, useCart, type ReorderLoadMode } from '../cart/CartContext';
import OrdersTable from '../components/orders/OrdersTable';
import PageBreadcrumbs from '../components/PageBreadcrumbs';
import OrderDetailDrawer, {
  type OrderDetailSubject,
} from '../components/orders/OrderDetailDrawer';
import PendingApprovalsTable from '../components/orders/PendingApprovalsTable';
import OrdersToolbar, {
  DEFAULT_ORDER_FILTERS,
} from '../components/orders/OrdersToolbar';
import OrderFilterDrawer from '../components/orders/OrderFilterDrawer';
import { ReorderModal } from '../components/orders/ReorderModal';
import { buildReorderPlan, type ReorderPlan } from '../orders/reorderPlan';
import TransactionIssueModal, {
  openTransactionIssueModal,
} from '../components/orders/TransactionIssueModal';
import { openDARequestModal } from '../components/da/DARequestModal';
import { useDaRequests } from '../da/DaContext';
import { downloadDocumentStub } from '../orders/lineItemHelpers';
import { mapPlacedOrderToOrder, mapPlacedOrdersToOrders } from '../orders/mapPlacedOrderToOrder';
import { mapDaListToPending } from '../orders/mapDaToPending';
import { toOrderRowData } from '../orders/orderRows';
import {
  filterOrders,
  filterPending,
  type OrderListFilters,
  type OrdersTabIndex,
} from '../orders/orderFilters';
import { toPendingApprovalRowData } from '../orders/pendingApprovalRows';
import AccountAuditLogsTab from '../components/orders/AccountAuditLogsTab';
import InvoicesTab from '../components/orders/InvoicesTab';
import {
  buildAccountAuditLogs,
  filterAccountAuditLogs,
} from '../orders/accountAuditLogsData';
import {
  buildInvoiceDocuments,
  filterInvoiceDocuments,
  type InvoiceDocumentRow,
} from '../orders/invoiceDocuments';
import { SEED_PLACED_ORDERS } from '../orders/placedOrdersData';
import type { LineItem, PendingDiscountRequest, PlacedOrder } from '../orders/types';
import type { InvoiceDocumentKind, Order } from '../types/order';

const PLACED_TAB_SLOT = 'orders-placed-tab';
const PENDING_TAB_SLOT = 'orders-pending-tab';

function tabIndexFromParam(tab: string | null): number {
  if (tab === 'pending' || tab === 'approvals') return 1;
  if (tab === 'invoices') return 2;
  if (tab === 'audit') return 3;
  return 0;
}

function tabParamFromIndex(index: number): string | null {
  if (index === 1) return 'pending';
  if (index === 2) return 'invoices';
  if (index === 3) return 'audit';
  return null;
}

export default function OrdersPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { items: cartItems, count: cartCount, loadReorder } = useCart();
  const {
    requests,
    deleteRequest,
    simulateStatus,
  } = useDaRequests();

  const [filters, setFilters] = useState<OrderListFilters>(
    DEFAULT_ORDER_FILTERS
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const pendingRequests = useMemo(
    () => mapDaListToPending(requests),
    [requests]
  );
  const activePendingCount = pendingRequests.length;

  const tabFromUrl = tabIndexFromParam(searchParams.get('tab'));
  const [tab, setTab] = useState(tabFromUrl);
  const [toast, setToast] = useState<{
    message: string;
    variant: 'default' | 'success';
  } | null>(null);
  const [detailSubject, setDetailSubject] = useState<OrderDetailSubject | null>(
    null
  );
  const [detailOpen, setDetailOpen] = useState(false);
  const [supportOrderNumber, setSupportOrderNumber] = useState('');
  const [supportDealerPo, setSupportDealerPo] = useState('');
  const [issueModalGeneration, setIssueModalGeneration] = useState(0);
  const [pendingReorder, setPendingReorder] = useState<ReorderPlan | null>(null);

  const placedById = useMemo(() => {
    const map = new Map<string, PlacedOrder>();
    for (const order of SEED_PLACED_ORDERS) map.set(order.id, order);
    return map;
  }, []);

  const mappedOrders = useMemo(
    () => mapPlacedOrdersToOrders(SEED_PLACED_ORDERS),
    []
  );

  const filteredPlaced = useMemo(
    () => filterOrders(mappedOrders, filters),
    [mappedOrders, filters]
  );

  const placedRows = useMemo(
    () =>
      filteredPlaced.flatMap((order) => {
        const placed = placedById.get(order.sourcePlacedOrderId);
        return placed ? [toOrderRowData(order, placed)] : [];
      }),
    [filteredPlaced, placedById]
  );

  const withPlaced = (so: string, run: (placed: PlacedOrder) => void) => {
    const placed = placedById.get(so);
    if (placed) run(placed);
  };

  const filteredPending = useMemo(
    () => filterPending(pendingRequests, filters),
    [pendingRequests, filters]
  );

  const pendingRows = useMemo(
    () => filteredPending.map(toPendingApprovalRowData),
    [filteredPending]
  );

  const pendingByDaId = useMemo(() => {
    const map = new Map<string, PendingDiscountRequest>();
    for (const request of pendingRequests) map.set(request.sourceDaId, request);
    return map;
  }, [pendingRequests]);

  const invoiceDocuments = useMemo(
    () => filterInvoiceDocuments(buildInvoiceDocuments(mappedOrders), filters),
    [mappedOrders, filters]
  );

  const auditLogs = useMemo(
    () => filterAccountAuditLogs(buildAccountAuditLogs(mappedOrders), filters),
    [mappedOrders, filters]
  );

  useEffect(() => {
    setTab(tabFromUrl);
  }, [tabFromUrl]);

  useEffect(() => {
    setFiltersOpen(false);
  }, [tab]);

  const openPendingDaId =
    detailOpen && detailSubject?.kind === 'pending'
      ? detailSubject.request.sourceDaId
      : null;

  useEffect(() => {
    if (!openPendingDaId) return;
    const da = requests.find((r) => r.id === openPendingDaId);
    if (!da) {
      setDetailOpen(false);
      setDetailSubject(null);
      return;
    }
    const mapped = mapDaListToPending([da])[0];
    if (!mapped) {
      setDetailOpen(false);
      setDetailSubject(null);
      return;
    }
    setDetailSubject({ kind: 'pending', request: mapped, da });
  }, [requests, openPendingDaId]);

  const showToast = (
    message: string,
    variant: 'default' | 'success' = 'default'
  ) => {
    setToast({ message, variant });
    window.setTimeout(() => setToast(null), 4200);
  };

  const tabs: ITab[] = useMemo(
    () => [
      { slotName: PLACED_TAB_SLOT },
      { slotName: PENDING_TAB_SLOT },
      { label: 'Invoices' },
      { label: 'Audit logs' },
    ],
    []
  );

  const closeDetail = () => {
    setDetailOpen(false);
    setDetailSubject(null);
  };

  const openPlacedDetail = (order: PlacedOrder) => {
    setDetailSubject({ kind: 'placed', order });
    setDetailOpen(true);
  };

  const openPendingDetail = (request: PendingDiscountRequest) => {
    const da = requests.find((r) => r.id === request.sourceDaId) ?? null;
    setDetailSubject({ kind: 'pending', request, da });
    setDetailOpen(true);
  };

  const setActiveTab = (next: number) => {
    setTab(next);
    const param = tabParamFromIndex(next);
    if (param) {
      setSearchParams({ tab: param }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const downloadInvoice = (order: PlacedOrder, kind: InvoiceDocumentKind) => {
    const isProforma = kind === 'PROFORMA';
    const label = isProforma ? 'Proforma Invoice' : 'Tax Invoice';
    downloadDocumentStub(
      `${order.id}-${isProforma ? 'proforma' : 'tax'}-invoice.pdf`,
      `Trimble Hardware Store — ${label}\nOrder: ${order.id}\nDealer PO: ${order.dealerPo}\nTotal: ${formatUsd(order.total)}\n\n(Prototype PDF stub)`
    );
    showToast(`${label} downloaded for ${order.id}`);
  };

  const handlePackout = (order: PlacedOrder) => {
    const mapped = mapPlacedOrderToOrder(order);
    if (mapped.digitalPackoutUrl?.startsWith('#')) {
      showToast(`Packout list opened for ${order.id} (serial numbers)`);
      return;
    }
    const lines = order.items
      .map(
        (item) =>
          `${item.partNumber}\tQty ${item.quantity}\t${item.title}\tS/N: DEMO-${item.partNumber}-001`
      )
      .join('\n');
    downloadDocumentStub(
      `${order.id}-packout.pdf`,
      `Trimble Hardware Store — Packout List\nOrder: ${order.id}\nShip to: ${order.shipTo}\nCarrier: ${order.carrier}\n\n${lines}\n\n(Prototype PDF stub)`
    );
    showToast(`Packout list downloaded for ${order.id}`);
  };

  const commitReorder = (plan: ReorderPlan, mode: ReorderLoadMode) => {
    loadReorder(plan.entries, mode, plan.summary);
    setPendingReorder(null);
    closeDetail();
    navigate('/cart');
  };

  const startReorder = (order: PlacedOrder, items?: LineItem[]) => {
    const plan = buildReorderPlan(order, items);
    if (plan.entries.length === 0) return;
    if (cartItems.length === 0) {
      commitReorder(plan, 'append');
      return;
    }
    setPendingReorder(plan);
  };

  const handleReorderAll = (order: PlacedOrder) => startReorder(order);

  const handleReportIssue = (order: Order) => {
    setSupportOrderNumber(order.salesOrderNumber);
    setSupportDealerPo(order.dealerPoNumber);
    setIssueModalGeneration((generation) => generation + 1);
    openTransactionIssueModal();
  };

  const handleDownloadInvoiceDoc = (doc: InvoiceDocumentRow) => {
    const placed = placedById.get(doc.salesOrderNumber);
    if (!placed) return;
    downloadInvoice(
      placed,
      doc.documentType === 'Proforma Invoice' ? 'PROFORMA' : 'INVOICE'
    );
  };

  return (
    <div className="page-container py-8">
      <div className="mb-4 flex flex-col gap-2">
        <div className="page-title-block">
          <PageBreadcrumbs items={[{ label: 'Your Orders' }]} />
          <ModusWcTypography
            hierarchy="h1"
            size="2xl"
            weight="semibold"
            label="Your Orders"
          />
        </div>
      </div>

      {toast ? (
        <div className="orders-page-toast mb-4" role="status" aria-live="polite">
          {toast.variant === 'success' ? (
            <ModusWcAlert
              variant="success"
              icon="check_circle"
              alertTitle="Issue reported"
              alertDescription={toast.message}
            />
          ) : (
            <ModusWcTypography
              hierarchy="p"
              size="sm"
              weight="semibold"
              label={toast.message}
            />
          )}
        </div>
      ) : null}

      <div className="orders-tabs">
        <ModusWcTabs
          size="md"
          tabStyle="bordered"
          tabs={tabs}
          activeTabIndex={tab}
          aria-label="Orders sections"
          onTabChange={(
            e: CustomEvent<{ previousTab: number; newTab: number }>
          ) => setActiveTab(e.detail.newTab)}
        >
          <span slot={PLACED_TAB_SLOT} className="inline-flex items-center gap-2">
            Placed orders
          </span>
          <span
            slot={PENDING_TAB_SLOT}
            className="inline-flex items-center gap-2"
          >
            Pending approvals
            <span
              className="orders-pending-count"
              hidden={activePendingCount === 0}
              aria-hidden={activePendingCount === 0}
            >
              <ModusWcBadge key={activePendingCount} color="primary" size="sm" variant="counter">
                {activePendingCount > 99 ? '99+' : String(activePendingCount)}
              </ModusWcBadge>
            </span>
          </span>
        </ModusWcTabs>
      </div>

      <OrdersToolbar
        activeTab={tab as OrdersTabIndex}
        filters={filters}
        onChange={setFilters}
        filtersOpen={filtersOpen}
        onOpenFilters={() => setFiltersOpen(true)}
      />

      <OrderFilterDrawer
        activeTab={tab as OrdersTabIndex}
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filters={filters}
        onApply={setFilters}
      />

      <div
        className="orders-tab-panel mt-4"
        hidden={tab !== 0}
        aria-hidden={tab !== 0}
      >
        {filteredPlaced.length === 0 ? (
          <ModusWcCard bordered={true} padding="comfortable">
            <div className="flex flex-col items-start gap-2 px-1 py-2">
              <ModusWcTypography
                hierarchy="h2"
                size="lg"
                weight="semibold"
                label="No orders match your filters"
              />
              <ModusWcTypography
                hierarchy="p"
                size="sm"
                customClass="text-[var(--modus-wc-color-base-content-low-contrast)]"
                label="Adjust search or filters, or place a new order from Shop Hardware."
              />
            </div>
          </ModusWcCard>
        ) : (
          <OrdersTable
            orders={placedRows}
            onViewDetails={(so) => withPlaced(so, openPlacedDetail)}
            onDownloadDocument={(so, kind) =>
              withPlaced(so, (placed) => downloadInvoice(placed, kind))
            }
            onReorder={(so) => withPlaced(so, handleReorderAll)}
            onPackout={(so) => withPlaced(so, handlePackout)}
            onReportIssue={(so) => {
              const order = mappedOrders.find((o) => o.salesOrderNumber === so);
              if (order) handleReportIssue(order);
            }}
          />
        )}
      </div>

      <div
        className="orders-tab-panel mt-4"
        hidden={tab !== 1}
        aria-hidden={tab !== 1}
      >
        {filteredPending.length === 0 ? (
          <ModusWcCard bordered={true} padding="comfortable">
            <div className="flex flex-col items-start gap-2 px-1 py-2">
              <ModusWcTypography
                hierarchy="h2"
                size="lg"
                weight="semibold"
                label="No pending orders"
              />
              <ModusWcTypography
                hierarchy="p"
                size="sm"
                customClass="text-[var(--modus-wc-color-base-content-low-contrast)]"
                label="When you submit a Discretionary Discount (DA) request, the locked cart appears here while Sales Ops reviews it."
              />
            </div>
          </ModusWcCard>
        ) : (
          <PendingApprovalsTable
            rows={pendingRows}
            onViewProposal={(id) => {
              const request = pendingByDaId.get(id);
              if (request) openPendingDetail(request);
            }}
            onDelete={(id) => {
              deleteRequest(id);
              if (
                detailSubject?.kind === 'pending' &&
                detailSubject.request.sourceDaId === id
              ) {
                closeDetail();
              }
            }}
            onCheckout={(id) =>
              navigate('/checkout', { state: { lockedDaId: id } })
            }
            onResubmit={() => {
              openDARequestModal();
              showToast('Re-submit your discretionary discount request.');
            }}
            onEditResubmit={() => {
              openDARequestModal();
              showToast(
                'Discretionary discount modal opened with your prior request (prototype).'
              );
            }}
            onRevertToStandardCart={(id) => {
              const request = pendingByDaId.get(id);
              showToast(
                request
                  ? `Reverted ${request.requestId} to a standard cart (prototype).`
                  : 'Reverted to a standard cart (prototype).'
              );
            }}
          />
        )}
      </div>

      <div
        className="orders-tab-panel mt-4"
        hidden={tab !== 2}
        aria-hidden={tab !== 2}
      >
        <InvoicesTab
          documents={invoiceDocuments}
          onDownload={handleDownloadInvoiceDoc}
        />
      </div>

      <div
        className="orders-tab-panel mt-4"
        hidden={tab !== 3}
        aria-hidden={tab !== 3}
      >
        <AccountAuditLogsTab logs={auditLogs} />
      </div>

      <OrderDetailDrawer
        open={detailOpen}
        subject={detailSubject}
        onClose={closeDetail}
        onDownloadDocument={(so, kind) =>
          withPlaced(so, (placed) => downloadInvoice(placed, kind))
        }
        onPackout={(so) => withPlaced(so, handlePackout)}
        onReorder={(so) => withPlaced(so, handleReorderAll)}
        onReorderItem={(so, item) =>
          withPlaced(so, (placed) => startReorder(placed, [item]))
        }
        onReportIssue={(so) => {
          const order = mappedOrders.find((o) => o.salesOrderNumber === so);
          if (order) handleReportIssue(order);
        }}
        onViewAuditLog={(so) => {
          setFilters((current) => ({
            ...current,
            query: so,
            auditAction: 'all',
            auditTimeframe: '4y',
          }));
          setActiveTab(3);
          closeDetail();
        }}
        onSimulate={(id, status) => {
          const request = requests.find((r) => r.id === id);
          simulateStatus(id, status);
          const email = request?.submittedByEmail ?? 'your TID email';
          const label =
            status === 'APPROVED'
              ? 'approved'
              : status === 'DENIED'
                ? 'denied'
                : 'counter-offered';
          showToast(
            `DA ${id} ${label}. In-app and email notice routed to ${email}.`
          );
        }}
      />

      <TransactionIssueModal
        salesOrderNumber={supportOrderNumber}
        dealerPoNumber={supportDealerPo}
        openGeneration={issueModalGeneration}
        onSubmit={(payload) => {
          showToast(
            `Your request for ${payload.salesOrderNumber} was submitted. Trimble Dealer Support will follow up using your TID on file.`,
            'success'
          );
        }}
      />

      <ReorderModal
        isOpen={pendingReorder != null}
        existingCartCount={cartCount}
        summary={pendingReorder?.summary ?? null}
        onConfirmAppend={() => pendingReorder && commitReorder(pendingReorder, 'append')}
        onConfirmReplace={() => pendingReorder && commitReorder(pendingReorder, 'replace')}
        onCancel={() => setPendingReorder(null)}
      />
    </div>
  );
}
