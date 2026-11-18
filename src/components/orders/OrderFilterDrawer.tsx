import { useEffect, useState, type ReactNode } from 'react';
import {
  ModusWcButton,
  ModusWcCheckbox,
  ModusWcCollapse,
  ModusWcIcon,
  ModusWcRadio,
  ModusWcTypography,
  ModusWcUtilityPanel,
} from '@trimble-oss/moduswebcomponents-react';
import {
  APPROVAL_STATUS_OPTIONS,
  AUDIT_ACTION_OPTIONS,
  AUDIT_TIMEFRAME_OPTIONS,
  BILLING_PERIOD_OPTIONS,
  DOCUMENT_TYPE_OPTIONS,
  INVOICE_TAB_STATUS_OPTIONS,
  OFFER_VALIDITY_OPTIONS,
  ORDER_STATUS_OPTIONS,
  PLACED_CARRIER_OPTIONS,
  PLACED_INVOICE_OPTIONS,
  PLACED_TIMEFRAME_OPTIONS,
  REQUEST_SCOPE_OPTIONS,
  clearOrderFiltersForTab,
  countActiveOrderFilters,
  type ApprovalStatusFilter,
  type AuditActionFilter,
  type AuditTimeframeFilter,
  type InvoiceDocumentTypeFilter,
  type InvoiceTabStatusFilter,
  type OfferValidityFilter,
  type OrderListFilters,
  type OrderStatusFilter,
  type OrderTimeframeFilter,
  type OrdersTabIndex,
  type PlacedCarrierFilter,
  type PlacedInvoiceFilter,
  type RequestScopeFilter,
} from '../../orders/orderFilters';
import { readInputChecked } from '../../utils/modusFormEvents';

type OrderFilterDrawerProps = {
  activeTab: OrdersTabIndex;
  open: boolean;
  onClose: () => void;
  filters: OrderListFilters;
  onApply: (next: OrderListFilters) => void;
};

type SectionId =
  | 'status'
  | 'timeframe'
  | 'carrier'
  | 'placedInvoice'
  | 'action'
  | 'approval'
  | 'offer'
  | 'scope'
  | 'invoice'
  | 'document'
  | 'billing'
  | 'auditAction'
  | 'auditTime';

const ALL_EXPANDED: Record<SectionId, boolean> = {
  status: true,
  timeframe: true,
  carrier: true,
  placedInvoice: true,
  action: true,
  approval: true,
  offer: true,
  scope: true,
  invoice: true,
  document: true,
  billing: true,
  auditAction: true,
  auditTime: true,
};

function radioSection(
  id: SectionId,
  title: string,
  name: string,
  options: { value: string; label: string }[],
  current: string,
  expanded: Record<SectionId, boolean>,
  setExpanded: React.Dispatch<React.SetStateAction<Record<SectionId, boolean>>>,
  onPick: (value: string) => void
): ReactNode {
  return (
    <div className="filter-section" key={id}>
      <ModusWcCollapse
        bordered={false}
        options={{ title, size: 'md' }}
        expanded={expanded[id]}
        onExpandedChange={(e: CustomEvent<{ expanded: boolean }>) =>
          setExpanded((prev) => ({ ...prev, [id]: e.detail.expanded }))
        }
      >
        <div slot="content" className="flex flex-col gap-2.5 px-1 pb-3">
          {options.map((option) => (
            <ModusWcRadio
              key={option.value}
              name={name}
              label={option.label}
              value={current === option.value}
              onInputChange={(e: CustomEvent) => {
                if (readInputChecked(e)) onPick(option.value);
              }}
            />
          ))}
        </div>
      </ModusWcCollapse>
    </div>
  );
}

export default function OrderFilterDrawer({
  activeTab,
  open,
  onClose,
  filters,
  onApply,
}: OrderFilterDrawerProps) {
  const [draft, setDraft] = useState(filters);
  const [expanded, setExpanded] = useState(ALL_EXPANDED);

  useEffect(() => {
    if (open) setDraft(filters);
  }, [open, filters]);

  const patch = (partial: Partial<OrderListFilters>) =>
    setDraft((prev) => ({ ...prev, ...partial }));

  const activeCount = countActiveOrderFilters(draft, activeTab);

  const placedSections =
    activeTab === 0 ? (
      <>
        <div className="filter-kits-only">
          <ModusWcCheckbox
            aria-label="Action required only (holds and shipping delays)"
            label="Action required only (holds & shipping delays)"
            value={draft.actionRequiredOnly}
            onInputChange={(e: CustomEvent) =>
              patch({ actionRequiredOnly: readInputChecked(e) })
            }
          />
        </div>
        <div className="filter-sections">
          {radioSection(
            'status',
            'Order status',
            'order-filter-status',
            ORDER_STATUS_OPTIONS,
            draft.status,
            expanded,
            setExpanded,
            (value) => patch({ status: value as OrderStatusFilter })
          )}
          {radioSection(
            'timeframe',
            'Timeframe',
            'order-filter-timeframe',
            PLACED_TIMEFRAME_OPTIONS,
            draft.timeframe,
            expanded,
            setExpanded,
            (value) => patch({ timeframe: value as OrderTimeframeFilter })
          )}
          {radioSection(
            'carrier',
            'Carrier & freight',
            'order-filter-carrier',
            PLACED_CARRIER_OPTIONS,
            draft.placedCarrier,
            expanded,
            setExpanded,
            (value) => patch({ placedCarrier: value as PlacedCarrierFilter })
          )}
          {radioSection(
            'placedInvoice',
            'Invoice status',
            'order-filter-placed-invoice',
            PLACED_INVOICE_OPTIONS,
            draft.placedInvoice,
            expanded,
            setExpanded,
            (value) => patch({ placedInvoice: value as PlacedInvoiceFilter })
          )}
        </div>
      </>
    ) : null;

  const pendingSections =
    activeTab === 1 ? (
      <div className="filter-sections">
        {radioSection(
          'approval',
          'Approval status',
          'order-filter-approval',
          APPROVAL_STATUS_OPTIONS,
          draft.approvalStatus,
          expanded,
          setExpanded,
          (value) => patch({ approvalStatus: value as ApprovalStatusFilter })
        )}
        {radioSection(
          'offer',
          'Offer validity window',
          'order-filter-offer',
          OFFER_VALIDITY_OPTIONS,
          draft.offerValidity,
          expanded,
          setExpanded,
          (value) => patch({ offerValidity: value as OfferValidityFilter })
        )}
        {radioSection(
          'scope',
          'Request scope',
          'order-filter-scope',
          REQUEST_SCOPE_OPTIONS,
          draft.requestScope,
          expanded,
          setExpanded,
          (value) => patch({ requestScope: value as RequestScopeFilter })
        )}
      </div>
    ) : null;

  const invoiceSections =
    activeTab === 2 ? (
      <div className="filter-sections">
        {radioSection(
          'invoice',
          'Invoice status',
          'order-filter-invoice-status',
          INVOICE_TAB_STATUS_OPTIONS,
          draft.invoiceTabStatus,
          expanded,
          setExpanded,
          (value) => patch({ invoiceTabStatus: value as InvoiceTabStatusFilter })
        )}
        {radioSection(
          'document',
          'Document type',
          'order-filter-document-type',
          DOCUMENT_TYPE_OPTIONS,
          draft.documentType,
          expanded,
          setExpanded,
          (value) => patch({ documentType: value as InvoiceDocumentTypeFilter })
        )}
        {radioSection(
          'billing',
          'Billing period',
          'order-filter-billing',
          BILLING_PERIOD_OPTIONS,
          draft.billingPeriod,
          expanded,
          setExpanded,
          (value) => patch({ billingPeriod: value as OrderTimeframeFilter })
        )}
      </div>
    ) : null;

  const auditSections =
    activeTab === 3 ? (
      <div className="filter-sections">
        {radioSection(
          'auditAction',
          'Action type',
          'order-filter-audit-action',
          AUDIT_ACTION_OPTIONS,
          draft.auditAction,
          expanded,
          setExpanded,
          (value) => patch({ auditAction: value as AuditActionFilter })
        )}
        {radioSection(
          'auditTime',
          'Timeframe',
          'order-filter-audit-time',
          AUDIT_TIMEFRAME_OPTIONS,
          draft.auditTimeframe,
          expanded,
          setExpanded,
          (value) => patch({ auditTimeframe: value as AuditTimeframeFilter })
        )}
      </div>
    ) : null;

  return (
    <div className="shop-filter-drawer-viewport order-filter-drawer-viewport">
      <div
        className="shop-filter-drawer-backdrop"
        hidden={!open}
        aria-hidden={!open}
        onClick={onClose}
      />
      <ModusWcUtilityPanel
        expanded={open}
        pushContent={false}
        customClass="shop-filter-drawer order-filter-drawer"
        aria-label="Filter orders"
        onPanelClosed={onClose}
      >
        <div
          slot="header"
          className="order-filter-drawer-pane-inset flex w-full items-center justify-between gap-2"
        >
          <ModusWcTypography hierarchy="h2" size="md" weight="semibold" label="Filters" />
          <ModusWcButton
            color="tertiary"
            variant="borderless"
            shape="square"
            size="sm"
            aria-label="Close filters"
            onButtonClick={onClose}
          >
            <ModusWcIcon name="close" size="sm" decorative />
          </ModusWcButton>
        </div>

        <div
          slot="body"
          className="order-filter-drawer-pane-inset shop-filter-drawer-body flex flex-col gap-2"
        >
          {placedSections}
          {pendingSections}
          {invoiceSections}
          {auditSections}
        </div>

        <div slot="footer" className="order-filter-drawer-pane-inset order-filter-drawer-footer">
          <ModusWcButton
            color="primary"
            variant="borderless"
            size="md"
            aria-label="Clear all filters"
            onButtonClick={() => {
              onApply(clearOrderFiltersForTab(filters, activeTab));
              onClose();
            }}
          >
            Clear all
          </ModusWcButton>
          <ModusWcButton
            color="primary"
            variant="filled"
            size="md"
            aria-label={activeCount > 0 ? `Apply ${activeCount} filters` : 'Apply filters'}
            onButtonClick={() => {
              onApply(draft);
              onClose();
            }}
          >
            <ModusWcIcon name="check" size="sm" decorative />
            {activeCount > 0 ? `Apply (${activeCount})` : 'Apply'}
          </ModusWcButton>
        </div>
      </ModusWcUtilityPanel>
    </div>
  );
}
