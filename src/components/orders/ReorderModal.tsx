import { useEffect, useRef } from 'react';
import {
  ModusWcButton,
  ModusWcIcon,
  ModusWcModal,
  ModusWcTypography,
} from '@trimble-oss/moduswebcomponents-react';
import {
  hasReorderWarnings,
  type ReorderValidationSummary,
} from '../../orders/reorderPlan';

export type { ReorderValidationSummary };

export const REORDER_MODAL_ID = 'reorder-cart-collision-modal';

const dialog = () =>
  document.getElementById(REORDER_MODAL_ID) as HTMLDialogElement | null;

interface ReorderModalProps {
  isOpen: boolean;
  existingCartCount: number;
  summary: ReorderValidationSummary | null;
  onConfirmAppend: () => void;
  onConfirmReplace: () => void;
  onCancel: () => void;
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * Active Cart collision guard: shown only when a reorder would land in a cart
 * that already has items. Append is the default (PRD Saved Configuration rule).
 */
export function ReorderModal({
  isOpen,
  existingCartCount,
  summary,
  onConfirmAppend,
  onConfirmReplace,
  onCancel,
}: ReorderModalProps) {
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  useEffect(() => {
    const el = dialog();
    if (!el) return;
    if (isOpen && !el.open) el.showModal();
    if (!isOpen && el.open) el.close();
  }, [isOpen]);

  useEffect(() => {
    const el = dialog();
    if (!el) return;
    const handleClose = () => onCancelRef.current();
    el.addEventListener('close', handleClose);
    return () => el.removeEventListener('close', handleClose);
  }, []);

  const lineCount = summary?.totalItemsCount ?? 0;
  const showWarnings = summary ? hasReorderWarnings(summary) : false;

  return (
    <ModusWcModal
      modalId={REORDER_MODAL_ID}
      backdrop="default"
      position="center"
      showClose
      customClass="reorder-modal"
      aria-label="Reorder items"
    >
      <div slot="header" className="flex flex-col gap-0.5">
        <ModusWcTypography
          hierarchy="h2"
          size="lg"
          weight="semibold"
          label={`Reorder items from ${summary?.sourceOrderNumber ?? ''}`}
        />
        <ModusWcTypography
          hierarchy="p"
          size="xs"
          customClass="reorder-modal__muted"
        >
          You currently have{' '}
          <strong className="reorder-modal__strong">
            {plural(existingCartCount, 'item', 'items')}
          </strong>{' '}
          in your active cart.
        </ModusWcTypography>
      </div>

      <div slot="content" className="flex flex-col gap-4">
        <ModusWcTypography hierarchy="p" size="sm" customClass="reorder-modal__muted">
          Add {lineCount === 1 ? 'this' : 'these'}{' '}
          <strong className="reorder-modal__strong">
            {plural(lineCount, 'reordered line', 'reordered lines')}
          </strong>{' '}
          to your active cart, or replace your current cart?
        </ModusWcTypography>

        <div className="reorder-drift-notice" role="status" hidden={!showWarnings}>
          <div className="reorder-drift-notice__title">
            <ModusWcIcon name="warning" size="sm" variant="solid" decorative />
            <ModusWcTypography
              hierarchy="p"
              size="sm"
              weight="semibold"
              label="Catalog and pricing updates found"
            />
          </div>
          <ul className="reorder-drift-notice__list">
            {summary?.hadDiscretionaryDiscount ? (
              <li>
                One-time Discretionary Discounts from the previous order do not
                carry over (current Standard &amp; KPI net pricing applies).
              </li>
            ) : null}
            {summary && summary.priceChangedItems.length > 0 ? (
              <li>
                <strong className="reorder-modal__strong">
                  {plural(summary.priceChangedItems.length, 'item has', 'items have')}
                </strong>{' '}
                updated net pricing.
              </li>
            ) : null}
            {summary && summary.discontinuedItems.length > 0 ? (
              <li>
                <strong className="reorder-modal__strong">
                  {plural(
                    summary.discontinuedItems.length,
                    'discontinued item',
                    'discontinued items'
                  )}
                </strong>{' '}
                will need to be swapped or removed in the cart.
              </li>
            ) : null}
          </ul>
        </div>
      </div>

      <div slot="footer" className="flex w-full flex-wrap items-center justify-end gap-2">
        <ModusWcButton
          color="tertiary"
          variant="borderless"
          size="sm"
          className="mr-auto"
          onButtonClick={() => dialog()?.close()}
        >
          Cancel
        </ModusWcButton>
        <ModusWcButton
          color="tertiary"
          variant="outlined"
          size="sm"
          onButtonClick={onConfirmReplace}
        >
          Replace existing cart
        </ModusWcButton>
        <ModusWcButton
          color="primary"
          variant="filled"
          size="sm"
          onButtonClick={onConfirmAppend}
        >
          <ModusWcIcon name="add" size="xs" decorative />
          Add to active cart
        </ModusWcButton>
      </div>
    </ModusWcModal>
  );
}

export default ReorderModal;
