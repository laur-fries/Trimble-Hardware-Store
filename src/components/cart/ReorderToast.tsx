import { useEffect } from 'react';
import {
  ModusWcButton,
  ModusWcIcon,
  ModusWcToast,
  ModusWcTypography,
} from '@trimble-oss/moduswebcomponents-react';
import { useCart } from '../../cart/CartContext';

export const REORDER_TOAST_MS = 3000;

/** Bottom-center confirmation after a reorder loads into the Active Cart. */
export default function ReorderToast() {
  const { reorderToast, dismissReorderToast } = useCart();

  useEffect(() => {
    if (!reorderToast) return;
    const timer = window.setTimeout(dismissReorderToast, REORDER_TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [reorderToast, dismissReorderToast]);

  return (
    <div className="reorder-toast-region" aria-live="polite" aria-atomic="true">
      {reorderToast ? (
        <ModusWcToast
          key={reorderToast.id}
          position="bottom-center"
          customClass="reorder-toast-host"
        >
          <div className="reorder-toast" role="status">
            <ModusWcIcon
              name="check_circle"
              size="sm"
              variant="solid"
              customClass="reorder-toast__icon"
              decorative
            />
            <ModusWcTypography
              hierarchy="p"
              size="xs"
              weight="semibold"
              customClass="reorder-toast__message"
              label={reorderToast.message}
            />
            <ModusWcButton
              color="tertiary"
              variant="borderless"
              size="xs"
              shape="square"
              customClass="reorder-toast__close"
              aria-label="Dismiss notification"
              onButtonClick={dismissReorderToast}
            >
              <ModusWcIcon name="close" size="xs" decorative />
            </ModusWcButton>
          </div>
        </ModusWcToast>
      ) : null}
    </div>
  );
}
