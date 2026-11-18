import {
  ModusWcBadge,
  ModusWcButton,
  ModusWcIcon,
  ModusWcSelect,
  ModusWcTextInput,
} from '@trimble-oss/moduswebcomponents-react';
import {
  APPROVAL_STATUS_OPTIONS,
  AUDIT_ACTION_OPTIONS,
  AUDIT_TIMEFRAME_OPTIONS,
  BILLING_PERIOD_OPTIONS,
  DEFAULT_ORDER_FILTERS,
  DOCUMENT_TYPE_OPTIONS,
  INVOICE_TAB_STATUS_OPTIONS,
  OFFER_VALIDITY_OPTIONS,
  ORDERS_SEARCH_A11Y,
  ORDER_STATUS_OPTIONS,
  PLACED_CARRIER_OPTIONS,
  PLACED_INVOICE_OPTIONS,
  PLACED_TIMEFRAME_OPTIONS,
  REQUEST_SCOPE_OPTIONS,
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
import { readInputString } from '../../utils/modusFormEvents';

type OrdersToolbarProps = {
  activeTab: OrdersTabIndex;
  filters: OrderListFilters;
  onChange: (next: OrderListFilters) => void;
  onOpenFilters: () => void;
  filtersOpen: boolean;
};

export default function OrdersToolbar({
  activeTab,
  filters,
  onChange,
  onOpenFilters,
  filtersOpen,
}: OrdersToolbarProps) {
  const patch = (partial: Partial<OrderListFilters>) =>
    onChange({ ...filters, ...partial });
  const activeCount = countActiveOrderFilters(filters, activeTab);
  const search = ORDERS_SEARCH_A11Y[activeTab];

  return (
    <section
      className="orders-toolbar mb-4 mt-4 flex flex-col gap-3"
      aria-label="Search and filter orders"
    >
      <div className="orders-toolbar-main">
        <div className="orders-toolbar-search-row">
          <div className="min-w-0 flex-1">
            <ModusWcTextInput
              size="md"
              includeSearch
              includeClear
              value={filters.query}
              placeholder={search.placeholder}
              aria-label={search.ariaLabel}
              onInputChange={(e: CustomEvent) => patch({ query: readInputString(e) })}
            />
          </div>
  
          <div className="orders-filter-trigger">
            <ModusWcButton
              color="tertiary"
              variant="outlined"
              size="md"
              shape="square"
              aria-label={
                activeCount > 0
                  ? `Open order filters, ${activeCount} applied`
                  : 'Open order filters'
              }
              aria-expanded={filtersOpen}
              onButtonClick={onOpenFilters}
            >
              <ModusWcIcon name="filter" size="sm" decorative />
            </ModusWcButton>
            <span
              className="orders-filter-trigger-count"
              hidden={activeCount === 0}
              aria-hidden="true"
            >
              <ModusWcBadge key={activeCount} color="primary" size="sm" variant="counter">
                {String(activeCount)}
              </ModusWcBadge>
            </span>
          </div>
        </div>

        <div className="orders-toolbar-selects">
          {activeTab === 0 ? (
            <>
              <ModusWcSelect
                size="md"
                aria-label="Filter by timeframe"
                value={filters.timeframe}
                options={PLACED_TIMEFRAME_OPTIONS}
                onInputChange={(e: CustomEvent) =>
                  patch({ timeframe: readInputString(e) as OrderTimeframeFilter })
                }
              />
              <ModusWcSelect
                size="md"
                aria-label="Filter by carrier and freight"
                value={filters.placedCarrier}
                options={PLACED_CARRIER_OPTIONS}
                onInputChange={(e: CustomEvent) =>
                  patch({ placedCarrier: readInputString(e) as PlacedCarrierFilter })
                }
              />
              <ModusWcSelect
                size="md"
                aria-label="Filter by order status"
                value={filters.status}
                options={ORDER_STATUS_OPTIONS}
                onInputChange={(e: CustomEvent) =>
                  patch({ status: readInputString(e) as OrderStatusFilter })
                }
              />
              <ModusWcSelect
                size="md"
                aria-label="Filter by invoice status"
                value={filters.placedInvoice}
                options={PLACED_INVOICE_OPTIONS}
                onInputChange={(e: CustomEvent) =>
                  patch({ placedInvoice: readInputString(e) as PlacedInvoiceFilter })
                }
              />
            </>
          ) : null}

          {activeTab === 1 ? (
            <>
              <ModusWcSelect
                size="md"
                aria-label="Filter by approval status"
                value={filters.approvalStatus}
                options={APPROVAL_STATUS_OPTIONS}
                onInputChange={(e: CustomEvent) =>
                  patch({ approvalStatus: readInputString(e) as ApprovalStatusFilter })
                }
              />
              <ModusWcSelect
                size="md"
                aria-label="Filter by offer validity"
                value={filters.offerValidity}
                options={OFFER_VALIDITY_OPTIONS}
                onInputChange={(e: CustomEvent) =>
                  patch({ offerValidity: readInputString(e) as OfferValidityFilter })
                }
              />
              <ModusWcSelect
                size="md"
                aria-label="Filter by product line scope"
                value={filters.requestScope}
                options={REQUEST_SCOPE_OPTIONS}
                onInputChange={(e: CustomEvent) =>
                  patch({ requestScope: readInputString(e) as RequestScopeFilter })
                }
              />
            </>
          ) : null}

          {activeTab === 2 ? (
            <>
              <ModusWcSelect
                size="md"
                aria-label="Filter by invoice status"
                value={filters.invoiceTabStatus}
                options={INVOICE_TAB_STATUS_OPTIONS}
                onInputChange={(e: CustomEvent) =>
                  patch({
                    invoiceTabStatus: readInputString(e) as InvoiceTabStatusFilter,
                  })
                }
              />
              <ModusWcSelect
                size="md"
                aria-label="Filter by document type"
                value={filters.documentType}
                options={DOCUMENT_TYPE_OPTIONS}
                onInputChange={(e: CustomEvent) =>
                  patch({
                    documentType: readInputString(e) as InvoiceDocumentTypeFilter,
                  })
                }
              />
              <ModusWcSelect
                size="md"
                aria-label="Filter by billing period"
                value={filters.billingPeriod}
                options={BILLING_PERIOD_OPTIONS}
                onInputChange={(e: CustomEvent) =>
                  patch({ billingPeriod: readInputString(e) as OrderTimeframeFilter })
                }
              />
            </>
          ) : null}

          {activeTab === 3 ? (
            <>
              <ModusWcSelect
                size="md"
                aria-label="Filter by audit action type"
                value={filters.auditAction}
                options={AUDIT_ACTION_OPTIONS}
                onInputChange={(e: CustomEvent) =>
                  patch({ auditAction: readInputString(e) as AuditActionFilter })
                }
              />
              <ModusWcSelect
                size="md"
                aria-label="Filter audit logs by retention timeframe"
                value={filters.auditTimeframe}
                options={AUDIT_TIMEFRAME_OPTIONS}
                onInputChange={(e: CustomEvent) =>
                  patch({ auditTimeframe: readInputString(e) as AuditTimeframeFilter })
                }
              />
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export { DEFAULT_ORDER_FILTERS };
