import {
  ModusWcAlert,
  ModusWcBadge,
  ModusWcButton,
  ModusWcCard,
  ModusWcDropdownMenu,
  ModusWcIcon,
  ModusWcMenuItem,
  ModusWcTypography,
} from '@trimble-oss/moduswebcomponents-react';
import { formatUsd } from '../../cart/CartContext';
import {
  pendingStatusTone,
  type PendingApprovalRowData,
} from '../../orders/pendingApprovalRows';

export type PendingApprovalMobileCardProps = {
  row: PendingApprovalRowData;
  onViewProposal: (sourceDaId: string) => void;
  onDelete: (sourceDaId: string) => void;
  onCheckout: (sourceDaId: string) => void;
  onResubmit: (sourceDaId: string) => void;
  onEditResubmit: (sourceDaId: string) => void;
  onRevertToStandardCart: (sourceDaId: string) => void;
};

function closeOverflowMenu(e: CustomEvent) {
  const host = (e.target as HTMLElement | null)?.closest('modus-wc-dropdown-menu');
  if (host) {
    (host as HTMLElement & { menuVisible: boolean }).menuVisible = false;
  }
}

export default function PendingApprovalMobileCard({
  row,
  onViewProposal,
  onDelete,
  onCheckout,
  onResubmit,
  onEditResubmit,
  onRevertToStandardCart,
}: PendingApprovalMobileCardProps) {
  const id = row.sourceDaId;
  const lineLabel = row.lineCount === 1 ? 'line' : 'lines';
  const unitLabel = row.unitCount === 1 ? 'unit' : 'units';
  const totalLabel =
    row.displayStatus === 'approved' && !row.expired
      ? 'Approved total'
      : 'Requested total';

  return (
    <ModusWcCard
      bordered={true}
      padding="compact"
      customClass="pending-approval-mobile-card"
    >
      <div className="pending-approval-mobile-card__body">
        <div className="pending-approval-mobile-card__header">
          <div className="min-w-0">
            <ModusWcTypography
              hierarchy="p"
              size="sm"
              weight="semibold"
              customClass="pending-approval-mobile-card__da font-mono tabular-nums"
              label={row.requestId}
            />
            <ModusWcTypography
              hierarchy="p"
              size="xs"
              customClass="pending-approval-mobile-card__meta text-[var(--modus-wc-color-base-content-low-contrast)]"
              label={`Submitted ${row.submittedLabel} · ${row.lineCount} ${lineLabel} (${row.unitCount} ${unitLabel})`}
            />
          </div>
          <div className="shrink-0">
            <ModusWcBadge
              variant="outlined"
              color={row.statusBadgeColor}
              size="sm"
              customClass={`orders-invoice-pill pending-status-pill pending-status-pill--${pendingStatusTone(row.statusBadgeColor)}`}
            >
              {row.statusBadgeLabel}
            </ModusWcBadge>
          </div>
        </div>

        {row.displayStatus === 'rejected' && row.reviewerNote ? (
          <ModusWcAlert
            variant="warning"
            icon="info"
            role="status"
            customClass="pending-approval-mobile-card__callout"
            alertTitle="Trimble reviewer note"
            alertDescription={row.reviewerNote}
          />
        ) : null}

        {row.displayStatus === 'expired' ? (
          <ModusWcAlert
            variant="neutral"
            icon="time"
            role="status"
            customClass="pending-approval-mobile-card__callout"
            alertTitle="Offer expired"
            alertDescription="This locked cart expired after 30 days. Re-submit the request with current pricing or delete it."
          />
        ) : null}

        {row.displayStatus === 'approved' && !row.expired ? (
          <ModusWcAlert
            variant="success"
            icon="check_circle"
            role="status"
            customClass="pending-approval-mobile-card__callout"
            alertTitle="Approved by Trimble"
            alertDescription={`Locked cart valid for ${row.expiresInDays ?? 30} days. Submit the order to lock in pricing.`}
          />
        ) : null}

        <div className="pending-approval-mobile-card__finance">
          <div className="pending-approval-mobile-card__finance-row">
            <div>
              <ModusWcTypography
                hierarchy="p"
                size="xs"
                weight="semibold"
                customClass="pending-approval-mobile-card__finance-label"
                label={totalLabel}
              />
              <ModusWcTypography
                hierarchy="p"
                size="lg"
                weight="bold"
                customClass="tabular-nums"
                label={formatUsd(row.approvedTotal)}
              />
            </div>
            <div className="pending-approval-mobile-card__finance-right">
              <ModusWcTypography
                hierarchy="p"
                size="xs"
                weight="semibold"
                customClass="pending-approval-mobile-card__finance-label pending-approval-mobile-card__finance-label--muted"
                label="Standard net"
              />
              <ModusWcTypography
                hierarchy="p"
                size="xs"
                customClass="pending-approval-mobile-card__original tabular-nums text-[var(--modus-wc-color-base-content-low-contrast)]"
                label={formatUsd(row.originalTotal)}
              />
            </div>
          </div>
          <div className="pending-approval-mobile-card__savings-row">
            <ModusWcTypography
              hierarchy="p"
              size="xs"
              weight="semibold"
              label="Dealer margin savings"
            />
            <ModusWcBadge variant="filled" color="success" size="sm">
              Save {formatUsd(row.savingsAmount)}
            </ModusWcBadge>
          </div>
        </div>

        <div className="order-macro-actions-bar pending-approval-mobile-card__actions">
          {row.primaryAction === 'checkout' ? (
            <ModusWcButton
              color="primary"
              variant="filled"
              size="sm"
              customClass="order-macro-primary-action"
              aria-label={`Proceed to checkout for ${row.requestId}`}
              onButtonClick={() => onCheckout(id)}
            >
              <ModusWcIcon name="arrow_right" size="xs" decorative />
              Proceed to checkout
            </ModusWcButton>
          ) : null}

          <ModusWcDropdownMenu
            buttonAriaLabel={`More actions for ${row.requestId}`}
            buttonVariant="filled"
            buttonColor="tertiary"
            buttonSize="sm"
            buttonShape="square"
            menuPlacement="top-end"
            menuSize="sm"
            menuStrategy="fixed"
            customClass="order-macro-overflow-menu orders-table-more-menu"
            onMenuVisibilityChange={(e: CustomEvent<{ isVisible: boolean }>) =>
              (e.currentTarget as HTMLElement).classList.toggle(
                'orders-table-more-menu--open',
                Boolean(e.detail?.isVisible)
              )
            }
          >
            <div slot="button" className="flex items-center justify-center">
              <ModusWcIcon name="more_vertical" size="sm" decorative />
            </div>
            <div slot="menu">
              <ModusWcMenuItem
                label="Resubmit request"
                value="resubmit"
                size="sm"
                hidden={row.primaryAction !== 'resubmit'}
                onItemSelect={(e: CustomEvent) => {
                  closeOverflowMenu(e);
                  onResubmit(id);
                }}
              >
                <ModusWcIcon slot="start-icon" name="refresh" size="sm" decorative />
              </ModusWcMenuItem>
              <ModusWcMenuItem
                label="Edit and resubmit"
                value="edit"
                size="sm"
                hidden={row.primaryAction !== 'edit'}
                onItemSelect={(e: CustomEvent) => {
                  closeOverflowMenu(e);
                  onEditResubmit(id);
                }}
              >
                <ModusWcIcon slot="start-icon" name="file_edit" size="sm" decorative />
              </ModusWcMenuItem>
              <ModusWcMenuItem
                label="View proposal"
                value="view"
                size="sm"
                onItemSelect={(e: CustomEvent) => {
                  closeOverflowMenu(e);
                  onViewProposal(id);
                }}
              >
                <ModusWcIcon
                  slot="start-icon"
                  name="visibility_on"
                  size="sm"
                  decorative
                />
              </ModusWcMenuItem>
              <ModusWcMenuItem
                label="Revert to standard cart"
                value="revert"
                size="sm"
                onItemSelect={(e: CustomEvent) => {
                  closeOverflowMenu(e);
                  onRevertToStandardCart(id);
                }}
              >
                <ModusWcIcon slot="start-icon" name="undo" size="sm" decorative />
              </ModusWcMenuItem>
              <ModusWcMenuItem
                label="Delete request"
                value="delete"
                size="sm"
                onItemSelect={(e: CustomEvent) => {
                  closeOverflowMenu(e);
                  onDelete(id);
                }}
              >
                <ModusWcIcon slot="start-icon" name="delete" size="sm" decorative />
              </ModusWcMenuItem>
            </div>
          </ModusWcDropdownMenu>
        </div>
      </div>
    </ModusWcCard>
  );
}
