import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ModusWcAlert,
  ModusWcBadge,
  ModusWcButton,
  ModusWcCollapse,
  ModusWcDivider,
  ModusWcIcon,
  ModusWcTextInput,
  ModusWcTypography,
  ModusWcUtilityPanel,
} from '@trimble-oss/moduswebcomponents-react';
import { formatUsd, type CartLine } from '../../cart/CartContext';
import {
  getLineTotal,
  getLineUnitPrice,
  isBomComponentSelectable,
  resolveBomComponents,
} from '../../cart/bomHelpers';
import { FREIGHT_TERMS } from '../../checkout/checkoutData';
import { KPI_DISCOUNT_RATE, STANDARD_DEALER_DISCOUNT_RATE } from '../../cart/orderPricing';
import type { DaRequest } from '../../da/types';
import { mapPlacedOrderToOrder } from '../../orders/mapPlacedOrderToOrder';
import { shipmentDeliveryLabel } from '../../orders/orderDeliveryPresentation';
import {
  carrierTrackingUrl,
  downloadableDocumentKind,
  invoiceDownloadLabel,
  LOGISTICS_STATUS_GLYPHS,
  toOrderRowData,
  trackedShipments,
} from '../../orders/orderRows';
import { resolveOrderShipments, shipmentOrigin } from '../../orders/shipments';
import type {
  LineItem,
  OrderShipment,
  PendingDiscountRequest,
  PlacedOrder,
} from '../../orders/types';
import type {
  InvoiceDocumentKind,
  LogisticsStatus,
  Order,
  OrderHoldReason,
  OrderLineItemRow,
} from '../../types/order';
import SpecialShippingReviewPanel from './SpecialShippingReviewPanel';
import { readInputString } from '../../utils/modusFormEvents';

type UtilityPanelEl = HTMLElement & { targetElement: HTMLElement | null };

export type OrderDetailSubject =
  | { kind: 'placed'; order: PlacedOrder }
  | {
      kind: 'pending';
      request: PendingDiscountRequest;
      da?: DaRequest | null;
    }
  | {
      kind: 'checkout-lines';
      lines: CartLine[];
      title?: string;
      frozen?: boolean;
      approvedDaId?: string;
    };

type OrderDetailDrawerProps = {
  open: boolean;
  subject: OrderDetailSubject | null;
  onClose: () => void;
  onDownloadDocument?: (soNumber: string, kind: InvoiceDocumentKind) => void;
  onPackout?: (soNumber: string) => void;
  onReorder?: (soNumber: string) => void;
  onReorderItem?: (soNumber: string, item: LineItem) => void;
  onReportIssue?: (soNumber: string) => void;
  onViewAuditLog?: (soNumber: string) => void;
  onSimulate?: (
    id: string,
    status: 'APPROVED' | 'DENIED' | 'COUNTER_OFFERED'
  ) => void;
};

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

function pendingStatusBadge(status: PendingDiscountRequest['status']): {
  color: 'warning' | 'success' | 'danger';
  label: string;
} {
  switch (status) {
    case 'UNDER_REVIEW':
      return { color: 'warning', label: 'Under Review' };
    case 'APPROVED':
      return { color: 'success', label: 'Approved' };
    case 'REJECTED':
      return { color: 'danger', label: 'Rejected' };
  }
}

const ITEMS_PREVIEW_COUNT = 5;

const HOLD_COPY: Record<OrderHoldReason, { title: string; description: string }> = {
  'Credit hold': {
    title: 'Action required: Credit hold',
    description:
      'Fulfillment is paused until the account balance or credit limit is resolved. Settle overdue invoices or contact Trimble Credit Operations to release this order.',
  },
  'Compliance review': {
    title: 'Action required: Export compliance review (EEUC)',
    description:
      'A signed End-User Export Compliance certificate is required before this order can ship. Send it to Trimble Trade Compliance to release the shipment.',
  },
  'Shipping review': {
    title: 'Fulfillment paused for shipping review',
    description:
      'Trimble Operations is validating your non-standard shipping request before this order can ship.',
  },
};

/** Dot + neutral text for routine states; tinted badge only for holds. */
function StatusIndicator({ status, chip = false }: { status: LogisticsStatus; chip?: boolean }) {
  const { tone, icon } = LOGISTICS_STATUS_GLYPHS[status];
  return (
    <span
      className={`orders-status orders-status--${tone}${chip ? ' order-detail-status-chip' : ''}`}
    >
      <ModusWcIcon
        name={icon}
        size="xs"
        variant="solid"
        decorative
        customClass="orders-status-glyph"
      />
      <span>{status}</span>
    </span>
  );
}

function shipmentLineStatus(
  shipment: OrderShipment,
  orderStatus: LogisticsStatus,
  shipmentTotal: number
): LogisticsStatus {
  if (shipmentTotal === 1 || orderStatus === 'Order submitted') {
    return orderStatus;
  }
  switch (shipment.status) {
    case 'Delivered':
      return 'Shipped';
    case 'In Transit':
      return 'In transit';
    case 'On Hold':
      return 'On hold';
    default:
      return 'Processing';
  }
}

function roundCents(amount: number): number {
  return Math.round(amount * 100) / 100;
}

/**
 * Placed orders store dealer net only. List is backed out of the standard
 * dealer + KPI rates so the three rows always reconcile to the net total.
 */
function orderFinancials(netTotal: number) {
  const listSubtotal = roundCents(
    netTotal / (1 - STANDARD_DEALER_DISCOUNT_RATE - KPI_DISCOUNT_RATE)
  );
  const dealerDiscount = roundCents(listSubtotal * STANDARD_DEALER_DISCOUNT_RATE);
  const kpiDiscount = roundCents(listSubtotal - dealerDiscount - netTotal);
  return { listSubtotal, dealerDiscount, kpiDiscount };
}

function ShipmentLineRow({
  item,
  lineNumber,
  detail,
  onReorderItem,
}: {
  item: LineItem;
  lineNumber: number;
  detail?: OrderLineItemRow;
  onReorderItem?: (item: LineItem) => void;
}) {
  const [bomOpen, setBomOpen] = useState(false);
  const kit = detail?.kitComponents ?? [];
  const thumbnail = item.image || detail?.imageUrl;

  return (
    <li className="order-detail-line">
      <div className="order-detail-line-main">
        <span className="order-detail-line-thumb" aria-hidden="true">
          {thumbnail ? (
            <img src={thumbnail} alt="" width={40} height={40} />
          ) : (
            <span className="part-number">PN</span>
          )}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <ModusWcTypography
            hierarchy="p"
            size="xs"
            weight="semibold"
            customClass="order-detail-line-title truncate"
            label={item.title}
          />
          <ModusWcTypography
            hierarchy="p"
            size="xs"
            customClass="font-mono order-detail-muted"
            label={`Line ${lineNumber} · PN ${item.partNumber} · Qty ${item.quantity}`}
          />
        </div>
        <div className="order-detail-line-price">
          <ModusWcTypography
            hierarchy="p"
            size="xs"
            weight="bold"
            customClass="tabular-nums"
            label={formatUsd(item.unitPrice * item.quantity)}
          />
          <ModusWcTypography
            hierarchy="p"
            size="xs"
            customClass="tabular-nums order-detail-muted"
            label={`${formatUsd(item.unitPrice)} ea`}
          />
        </div>
      </div>

      {onReorderItem ? (
        <div className="order-detail-line-actions">
          <ModusWcButton
            color="primary"
            variant="borderless"
            size="xs"
            customClass="order-detail-line-reorder"
            aria-label={`Reorder ${item.title} (PN ${item.partNumber})`}
            onButtonClick={() => onReorderItem(item)}
          >
            <ModusWcIcon name="add" size="xs" decorative />
            Reorder item
          </ModusWcButton>
        </div>
      ) : null}

      {kit.length > 0 ? (
        <ModusWcCollapse
          bordered
          expanded={bomOpen}
          collapseId={`placed-kit-${item.partNumber}-${lineNumber}`}
          options={{
            title: `Kit BOM (${kit.length} components)`,
            size: 'sm',
            icon: 'list_bulleted',
            iconAriaLabel: 'Bill of materials',
          }}
          onExpandedChange={(e: CustomEvent<{ expanded: boolean }>) => {
            setBomOpen(e.detail.expanded);
          }}
        >
          <div slot="content" className="flex flex-col gap-2 py-1">
            {kit.map((bom) => (
              <div
                key={`${item.partNumber}-${bom.pn}`}
                className="flex items-center justify-between gap-2"
              >
                <ModusWcTypography
                  hierarchy="p"
                  size="xs"
                  weight="semibold"
                  label={`${bom.title} · PN ${bom.pn}`}
                />
                <ModusWcTypography
                  hierarchy="p"
                  size="xs"
                  customClass="tabular-nums order-detail-muted"
                  label={`Qty ${bom.qtyPerKit * item.quantity}`}
                />
              </div>
            ))}
          </div>
        </ModusWcCollapse>
      ) : null}
    </li>
  );
}

function ShipmentCard({
  shipment,
  index,
  total,
  order,
  orderStatus,
  lineNumberOffset,
  detailsByPn,
  onReorderItem,
}: {
  shipment: OrderShipment;
  index: number;
  total: number;
  order: Order;
  orderStatus: LogisticsStatus;
  lineNumberOffset: number;
  detailsByPn: Map<string, OrderLineItemRow>;
  onReorderItem?: (item: LineItem) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const status = shipmentLineStatus(shipment, orderStatus, total);
  const items = showAll ? shipment.items : shipment.items.slice(0, ITEMS_PREVIEW_COUNT);
  const tracked = trackedShipments([shipment])[0];
  const trackingUrl = tracked
    ? carrierTrackingUrl(tracked.carrier, tracked.trackingNumber)
    : null;
  const heading = `Shipment ${index + 1} of ${total}`;

  return (
    <section className="order-shipment-card" aria-label={heading}>
      <div className="order-shipment-card-head">
        <div className="order-shipment-card-title">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <ModusWcTypography hierarchy="h3" size="xs" weight="bold" label={heading} />
            <StatusIndicator status={status} />
          </div>
          <span className="order-shipment-carrier">
            {shipment.carrier} ({FREIGHT_TERMS})
          </span>
        </div>

        <dl className="order-shipment-route">
          <div>
            <dt>Origin</dt>
            <dd>{shipmentOrigin(shipment)}</dd>
          </div>
          <div>
            <dt>Ship to</dt>
            <dd>
              {shipment.shipTo.label}
              {shipment.shipTo.lines.length > 0 ? (
                <span className="order-shipment-route-address">
                  {shipment.shipTo.lines.slice(0, 2).join(', ')}
                </span>
              ) : null}
            </dd>
          </div>
        </dl>

        <div className="order-shipment-transit">
          <span>
            Delivery: <strong>{shipmentDeliveryLabel(shipment, order)}</strong>
          </span>
          <span>
            Tracking:{' '}
            {tracked && trackingUrl ? (
              <a
                className="order-detail-tracking-link part-number"
                href={trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Track ${tracked.carrier} waybill ${tracked.trackingNumber} (opens in a new tab)`}
              >
                {tracked.trackingNumber}
                <ModusWcIcon name="launch" size="xs" decorative />
              </a>
            ) : tracked ? (
              <strong className="part-number">{tracked.trackingNumber}</strong>
            ) : (
              <strong>Assigned when the order ships</strong>
            )}
          </span>
        </div>
      </div>

      <ul className="order-detail-lines" aria-label={`${heading} items`}>
        {items.map((item, itemIndex) => (
          <ShipmentLineRow
            key={`${shipment.id}-${item.partNumber}-${itemIndex}`}
            item={item}
            lineNumber={lineNumberOffset + itemIndex + 1}
            detail={detailsByPn.get(item.partNumber)}
            onReorderItem={onReorderItem}
          />
        ))}
      </ul>

      {shipment.items.length > ITEMS_PREVIEW_COUNT ? (
        <div className="order-shipment-more">
          <ModusWcButton
            variant="borderless"
            color="primary"
            size="sm"
            fullWidth
            customClass="order-shipment-more-btn"
            aria-expanded={showAll}
            onButtonClick={() => setShowAll((open) => !open)}
          >
            {showAll
              ? 'Show fewer items'
              : `+ Show all ${shipment.items.length} items in this shipment`}
          </ModusWcButton>
        </div>
      ) : null}
    </section>
  );
}

function FinancialSummary({ netTotal, paymentTerms }: { netTotal: number; paymentTerms: string }) {
  const { listSubtotal, dealerDiscount, kpiDiscount } = orderFinancials(netTotal);
  return (
    <section className="order-detail-summary" aria-label="Order total">
      <dl>
        <div>
          <dt>Subtotal (List / MSRP)</dt>
          <dd>{formatUsd(listSubtotal)}</dd>
        </div>
        <div className="order-detail-summary-discount">
          <dt>Dealer &amp; KPI discounts</dt>
          <dd>−{formatUsd(dealerDiscount + kpiDiscount)}</dd>
        </div>
        <div className="order-detail-summary-total">
          <dt>Net total ({paymentTerms})</dt>
          <dd>{formatUsd(netTotal)}</dd>
        </div>
      </dl>
    </section>
  );
}

function PendingLineRow({
  item,
  lineNumber,
}: {
  item: LineItem;
  lineNumber: number;
}) {
  return (
    <li className="order-line-row">
      <div className="order-line-row-main">
        <img
          src={item.image || '/products/gnss-receiver.png'}
          alt=""
          width={48}
          height={48}
          className="product-thumb"
        />
        <div className="min-w-0 flex-1">
          <ModusWcTypography
            hierarchy="p"
            size="sm"
            weight="semibold"
            label={`Line ${lineNumber}: ${item.title}`}
          />
          <ModusWcTypography
            hierarchy="p"
            size="xs"
            customClass="font-mono text-[var(--modus-wc-color-base-content-low-contrast)]"
            label={`PN ${item.partNumber} · Qty ${item.quantity}`}
          />
        </div>
        <ModusWcTypography
          hierarchy="p"
          size="sm"
          weight="semibold"
          customClass="tabular-nums"
          label={formatUsd(item.unitPrice * item.quantity)}
        />
      </div>
    </li>
  );
}

function CheckoutLineRow({ line }: { line: CartLine }) {
  const [bomOpen, setBomOpen] = useState(false);
  const unitPrice = getLineUnitPrice(line);
  const lineTotal = getLineTotal(line);
  const components = useMemo(
    () => resolveBomComponents(line.product),
    [line.product]
  );
  const selectedBom = useMemo(() => {
    return components.filter((c) => {
      if (!isBomComponentSelectable(c.stock)) return false;
      const sel = line.bomSelection?.[c.pn];
      return sel ? sel.selected : true;
    });
  }, [components, line.bomSelection]);
  const hasBom = selectedBom.length > 0;

  return (
    <li className="order-line-row">
      <div className="order-line-row-main">
        <div className="min-w-0 flex-1">
          <ModusWcTypography
            hierarchy="p"
            size="sm"
            weight="semibold"
            label={line.product.name}
          />
          <ModusWcTypography
            hierarchy="p"
            size="xs"
            customClass="font-mono text-[var(--modus-wc-color-base-content-low-contrast)]"
            label={`PN ${line.product.partNumber}`}
          />
        </div>
        <div className="order-line-row-meta">
          <ModusWcTypography
            hierarchy="p"
            size="xs"
            customClass="text-[var(--modus-wc-color-base-content-low-contrast)]"
            label={`Qty ${line.quantity}`}
          />
          <ModusWcTypography
            hierarchy="p"
            size="sm"
            customClass="tabular-nums"
            label={formatUsd(unitPrice)}
          />
          <ModusWcTypography
            hierarchy="p"
            size="sm"
            weight="semibold"
            customClass="tabular-nums"
            label={formatUsd(lineTotal)}
          />
        </div>
      </div>

      {hasBom ? (
        <ModusWcCollapse
          bordered
          expanded={bomOpen}
          collapseId={`checkout-kit-${line.product.id}`}
          options={{
            title: `Kit BOM (${selectedBom.length} components)`,
            size: 'sm',
            icon: 'list_bulleted',
            iconAriaLabel: 'Bill of materials',
          }}
          onExpandedChange={(e: CustomEvent<{ expanded: boolean }>) => {
            setBomOpen(e.detail.expanded);
          }}
        >
          <div slot="content" className="flex flex-col gap-2 py-1">
            {selectedBom.map((bom) => (
              <div
                key={`${line.product.id}-${bom.pn}`}
                className="flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <ModusWcTypography
                    hierarchy="p"
                    size="xs"
                    weight="semibold"
                    label={bom.name}
                  />
                  <ModusWcTypography
                    hierarchy="p"
                    size="xs"
                    customClass="font-mono text-[var(--modus-wc-color-base-content-low-contrast)]"
                    label={`PN ${bom.pn} · Qty ${bom.defaultQty * line.quantity}`}
                  />
                </div>
                <ModusWcTypography
                  hierarchy="p"
                  size="xs"
                  customClass="tabular-nums text-[var(--modus-wc-color-base-content-low-contrast)]"
                  label={formatUsd(bom.unitPrice)}
                />
              </div>
            ))}
          </div>
        </ModusWcCollapse>
      ) : null}
    </li>
  );
}

/**
 * Right-side detail drawer for placed orders (shipment groups), pending DAs,
 * and checkout line-item review (searchable table + kit BOM).
 */
export default function OrderDetailDrawer({
  open,
  subject,
  onClose,
  onDownloadDocument,
  onPackout,
  onReorder,
  onReorderItem,
  onReportIssue,
  onViewAuditLog,
  onSimulate,
}: OrderDetailDrawerProps) {
  const panelRef = useRef<UtilityPanelEl | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open, subject]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const placedShipments = useMemo(() => {
    if (subject?.kind !== 'placed') return [];
    return resolveOrderShipments(subject.order);
  }, [subject]);

  const placedOrder = subject?.kind === 'placed' ? subject.order : null;
  const mappedPlacedOrder = useMemo(
    () => (placedOrder ? mapPlacedOrderToOrder(placedOrder) : null),
    [placedOrder]
  );
  const placedRow = useMemo(
    () =>
      placedOrder && mappedPlacedOrder
        ? toOrderRowData(mappedPlacedOrder, placedOrder)
        : null,
    [placedOrder, mappedPlacedOrder]
  );
  const placedDocumentKind = placedRow ? downloadableDocumentKind(placedRow) : null;
  const detailsByPn = useMemo(
    () => new Map((mappedPlacedOrder?.lineItems ?? []).map((line) => [line.pn, line])),
    [mappedPlacedOrder]
  );
  const pendingRequest =
    subject?.kind === 'pending' ? subject.request : null;
  const pendingDa =
    subject?.kind === 'pending' ? subject.da ?? null : null;
  const checkoutLines =
    subject?.kind === 'checkout-lines' ? subject.lines : null;

  const pendingBadge = pendingRequest
    ? pendingStatusBadge(pendingRequest.status)
    : null;

  const filteredCheckoutLines = useMemo(() => {
    if (!checkoutLines) return [];
    const q = query.trim().toLowerCase();
    if (!q) return checkoutLines;
    return checkoutLines.filter(
      (line) =>
        line.product.partNumber.toLowerCase().includes(q) ||
        line.product.name.toLowerCase().includes(q)
    );
  }, [checkoutLines, query]);

  const title = mappedPlacedOrder
    ? mappedPlacedOrder.salesOrderNumber
    : pendingRequest
      ? `Request ${pendingRequest.requestId}`
      : subject?.kind === 'checkout-lines'
        ? subject.title ?? 'Order items'
        : 'Order details';

  const holdReason = placedRow?.logisticsStatus === 'On hold' ? placedRow.holdReason : undefined;
  const holdCopy = holdReason ? HOLD_COPY[holdReason] : null;
  const specialInstructionsText =
    mappedPlacedOrder?.specialInstructionsText?.trim() ??
    placedOrder?.specialInstructionsText?.trim() ??
    '';
  const soNumber = placedRow?.salesOrderNumber ?? '';

  return (
    <div className="order-detail-panel-viewport" aria-hidden={!open}>
      <ModusWcUtilityPanel
        ref={panelRef as never}
        expanded={open}
        pushContent={false}
        customClass="order-detail-panel"
        aria-label="Order details"
        onPanelClosed={onClose}
      >
        <div slot="header" className="order-detail-header">
          <div className="flex w-full items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <div className="order-detail-eyebrow-row" hidden={!placedRow}>
                <span className="order-detail-eyebrow">Sales order</span>
                {placedRow ? <StatusIndicator status={placedRow.logisticsStatus} chip /> : null}
              </div>
              <ModusWcTypography
                hierarchy="h2"
                size="lg"
                weight="semibold"
                customClass={mappedPlacedOrder ? 'part-number order-detail-title' : undefined}
                label={title}
              />
              {mappedPlacedOrder ? (
                <ModusWcTypography
                  hierarchy="p"
                  size="xs"
                  customClass="order-detail-meta"
                  label={`PO: ${mappedPlacedOrder.dealerPoNumber} · Placed ${formatWhen(mappedPlacedOrder.placedTimestamp)} by ${mappedPlacedOrder.createdByTid}`}
                />
              ) : null}
              {subject?.kind === 'checkout-lines' && subject.frozen ? (
                <ModusWcBadge variant="filled" color="success" size="sm">
                  {subject.approvedDaId
                    ? `${subject.approvedDaId} locked`
                    : 'Approved DA locked'}
                </ModusWcBadge>
              ) : null}
            </div>
            <ModusWcButton
              variant="borderless"
              color="tertiary"
              shape="square"
              size="sm"
              aria-label="Close order details"
              onButtonClick={onClose}
            >
              <ModusWcIcon name="close" size="xs" decorative />
            </ModusWcButton>
          </div>
          <div
            className="order-detail-actions"
            role="group"
            aria-label="Order documents and actions"
            hidden={!placedRow}
          >
            {placedDocumentKind && onDownloadDocument ? (
              <ModusWcButton
                color="tertiary"
                variant="outlined"
                size="sm"
                aria-label={`${invoiceDownloadLabel(placedDocumentKind)} for ${soNumber}`}
                onButtonClick={() => onDownloadDocument(soNumber, placedDocumentKind)}
              >
                <ModusWcIcon name="file_type_pdf" size="xs" decorative />
                {placedDocumentKind === 'INVOICE' ? 'Invoice (PDF)' : 'Proforma (PDF)'}
              </ModusWcButton>
            ) : null}
            {onPackout ? (
              <ModusWcButton
                color="tertiary"
                variant="outlined"
                size="sm"
                aria-label={`Download pack-out list for ${soNumber}`}
                onButtonClick={() => onPackout(soNumber)}
              >
                <ModusWcIcon name="clipboard" size="xs" decorative />
                Pack-out list
              </ModusWcButton>
            ) : null}
            {onReorder ? (
              <ModusWcButton
                color="tertiary"
                variant="outlined"
                size="sm"
                className="order-detail-actions-end order-detail-actions-reorder"
                aria-label={`Reorder all items from ${soNumber}`}
                onButtonClick={() => onReorder(soNumber)}
              >
                <ModusWcIcon name="refresh" size="xs" decorative />
                Reorder all
              </ModusWcButton>
            ) : null}
          </div>
        </div>

        <div slot="body" className="flex flex-col gap-4">
          {placedOrder && mappedPlacedOrder && placedRow ? (
            <>
              {holdCopy ? (
                <div className="flex flex-col gap-3">
                  <ModusWcAlert
                    variant="warning"
                    icon="warning"
                    customClass="order-detail-hold-alert"
                    alertTitle={holdCopy.title}
                    alertDescription={holdCopy.description}
                  />
                  {holdReason === 'Shipping review' && specialInstructionsText ? (
                    <SpecialShippingReviewPanel instructionsText={specialInstructionsText} />
                  ) : null}
                </div>
              ) : null}

              <div className="order-shipment-stack">
                {placedShipments.map((shipment, index) => (
                  <ShipmentCard
                    key={shipment.id}
                    shipment={shipment}
                    index={index}
                    total={placedShipments.length}
                    order={mappedPlacedOrder}
                    orderStatus={placedRow.logisticsStatus}
                    lineNumberOffset={placedShipments
                      .slice(0, index)
                      .reduce((sum, s) => sum + s.items.length, 0)}
                    detailsByPn={detailsByPn}
                    onReorderItem={
                      onReorderItem
                        ? (item) => onReorderItem(soNumber, item)
                        : undefined
                    }
                  />
                ))}
              </div>

              <FinancialSummary
                netTotal={mappedPlacedOrder.totalNetPrice}
                paymentTerms={placedRow.paymentTerms}
              />
            </>
          ) : null}

          {checkoutLines ? (
            <>
              <ModusWcTextInput
                size="sm"
                includeClear
                includeSearch
                value={query}
                label="Search line items"
                placeholder="Search by part number or title..."
                aria-label="Search items by part number or title"
                onInputChange={(e: CustomEvent) =>
                  setQuery(readInputString(e))
                }
              />

              <div className="flex items-center justify-between gap-2">
                <ModusWcTypography
                  hierarchy="p"
                  size="sm"
                  weight="semibold"
                  label="Line items"
                />
                <ModusWcTypography
                  hierarchy="p"
                  size="xs"
                  customClass="text-[var(--modus-wc-color-base-content-low-contrast)]"
                  label={`${filteredCheckoutLines.length} of ${checkoutLines.length}`}
                />
              </div>

              <div className="order-line-table-head" aria-hidden="true">
                <span>Product / PN</span>
                <span>Qty / Unit net / Line</span>
              </div>

              {filteredCheckoutLines.length === 0 ? (
                <ModusWcTypography
                  hierarchy="p"
                  size="sm"
                  customClass="text-[var(--modus-wc-color-base-content-low-contrast)]"
                  label="No line items match your search."
                />
              ) : (
                <ul className="order-line-list" aria-label="Checkout line items">
                  {filteredCheckoutLines.map((line) => (
                    <CheckoutLineRow key={line.product.id} line={line} />
                  ))}
                </ul>
              )}
            </>
          ) : null}

          {pendingRequest && pendingBadge ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <ModusWcBadge
                  variant="filled"
                  color={pendingBadge.color}
                  size="sm"
                >
                  {pendingRequest.status === 'APPROVED' &&
                  pendingRequest.expiresInDays != null
                    ? `Approved - ${pendingRequest.expiresInDays}d left`
                    : pendingBadge.label}
                </ModusWcBadge>
                <ModusWcTypography
                  hierarchy="p"
                  size="xs"
                  customClass="text-[var(--modus-wc-color-base-content-low-contrast)]"
                  label={formatWhen(pendingRequest.requestedDate)}
                />
              </div>

              <ModusWcTypography
                hierarchy="p"
                size="sm"
                label={`Ship To: ${pendingRequest.shipTo}`}
              />
              <ModusWcTypography
                hierarchy="p"
                size="sm"
                label={`Original: ${formatUsd(pendingRequest.originalTotal)} → Approved: ${formatUsd(pendingRequest.requestedTotal)} (Saves ${formatUsd(pendingRequest.savingsAmount)})`}
              />

              {pendingDa?.justification ? (
                <ModusWcTypography
                  hierarchy="p"
                  size="sm"
                  customClass="text-[var(--modus-wc-color-base-content-low-contrast)]"
                  label={pendingDa.justification}
                />
              ) : null}

              <ModusWcDivider />

              <ul className="order-line-list" aria-label="Request line items">
                {pendingRequest.items.map((item, index) => (
                  <PendingLineRow
                    key={`${item.partNumber}-${index}`}
                    item={item}
                    lineNumber={index + 1}
                  />
                ))}
              </ul>

              {pendingDa?.status === 'PENDING_APPROVAL' && onSimulate ? (
                <div className="flex flex-col gap-2 pt-1">
                  <ModusWcTypography
                    hierarchy="p"
                    size="xs"
                    customClass="text-[var(--modus-wc-color-base-content-low-contrast)]"
                    label="Prototype: simulate Sales Ops outcome"
                  />
                  <div className="flex flex-wrap gap-2">
                    <ModusWcButton
                      color="tertiary"
                      variant="outlined"
                      size="sm"
                      onButtonClick={() =>
                        onSimulate(pendingDa.id, 'APPROVED')
                      }
                    >
                      Simulate approve
                    </ModusWcButton>
                    <ModusWcButton
                      color="tertiary"
                      variant="outlined"
                      size="sm"
                      onButtonClick={() => onSimulate(pendingDa.id, 'DENIED')}
                    >
                      Simulate deny
                    </ModusWcButton>
                    <ModusWcButton
                      color="tertiary"
                      variant="outlined"
                      size="sm"
                      onButtonClick={() =>
                        onSimulate(pendingDa.id, 'COUNTER_OFFERED')
                      }
                    >
                      Simulate counter
                    </ModusWcButton>
                  </div>
                </div>
              ) : null}
            </>
          ) : null}

          {!placedOrder && !pendingRequest && !checkoutLines ? (
            <ModusWcTypography
              hierarchy="p"
              size="sm"
              label="No order selected."
            />
          ) : null}
        </div>

        <div slot="footer" className="order-detail-footer">
          <div className="order-detail-footer-row" hidden={!placedRow}>
            {onReportIssue ? (
              <ModusWcButton
                variant="borderless"
                color="primary"
                size="sm"
                className="cart-text-link-host"
                customClass="cart-text-link order-detail-footer-link"
                aria-label={`Report an issue for ${soNumber}`}
                onButtonClick={() => onReportIssue(soNumber)}
              >
                <ModusWcIcon name="comment_message" size="xs" decorative />
                Report issue
              </ModusWcButton>
            ) : (
              <span />
            )}
            {onViewAuditLog ? (
              <ModusWcButton
                variant="borderless"
                color="tertiary"
                size="sm"
                className="order-detail-audit-link"
                aria-label={`View 4-year audit log for ${soNumber}`}
                onButtonClick={() => onViewAuditLog(soNumber)}
              >
                View 4-year audit log
                <ModusWcIcon name="arrow_right" size="xs" decorative />
              </ModusWcButton>
            ) : null}
          </div>
          <div className="flex justify-end gap-2" hidden={Boolean(placedRow)}>
            <ModusWcButton
              variant="outlined"
              color="tertiary"
              size="sm"
              onButtonClick={onClose}
            >
              Close
            </ModusWcButton>
          </div>
        </div>
      </ModusWcUtilityPanel>
    </div>
  );
}
