import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ModusWcTypography } from '@trimble-oss/moduswebcomponents-react';
import { useCart } from '../../cart/CartContext';
import { findCatalogProduct, productDetailPathForPn } from '../../catalog/productLookup';
import { formatSegments, type CatalogProduct } from '../../catalogData';
import ProductCard from '../ProductCard';

interface ProductCompatibilitySectionProps {
  product: CatalogProduct;
}

/**
 * Bidirectional compatibility on the PDP: parent systems list the shared
 * accessories that fit them; accessories link back to their parent systems.
 */
export default function ProductCompatibilitySection({
  product,
}: ProductCompatibilitySectionProps) {
  const { items, addItem, addQuantity, increment, decrement, removeItem } =
    useCart();

  const accessories = useMemo(
    () =>
      (product.compatibleAccessoryPNs ?? [])
        .map((pn) => findCatalogProduct(pn))
        .filter((p): p is CatalogProduct => Boolean(p)),
    [product.compatibleAccessoryPNs]
  );
  const parents = product.compatibleWith ?? [];

  const cartQtyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const line of items) map.set(line.product.id, line.quantity);
    return map;
  }, [items]);

  if (accessories.length === 0 && parents.length === 0) return null;

  return (
    <div className="mt-10 flex flex-col gap-10">
      {accessories.length > 0 ? (
        <section
          aria-label="Compatible accessories and replacement parts"
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1">
            <ModusWcTypography
              hierarchy="h2"
              size="lg"
              weight="semibold"
              label="Compatible Accessories & Replacement Parts"
            />
            <ModusWcTypography
              hierarchy="p"
              size="sm"
              customClass="text-[var(--modus-wc-color-base-content-low-contrast)]"
              label={`Shared cables, batteries, and brackets that fit the ${product.name}.`}
            />
          </div>
          <div className="shop-product-grid">
            {accessories.map((accessory) => {
              const qty = cartQtyById.get(accessory.id) ?? 0;
              return (
                <ProductCard
                  key={accessory.id}
                  product={accessory}
                  cartQuantity={qty}
                  onAddToCart={addItem}
                  onIncrement={() =>
                    qty > 0 ? increment(accessory.id) : addQuantity(accessory, 1)
                  }
                  onDecrement={() => {
                    if (qty <= 1) removeItem(accessory.id);
                    else decrement(accessory.id);
                  }}
                />
              );
            })}
          </div>
        </section>
      ) : null}

      {parents.length > 0 ? (
        <section
          aria-label="Compatible parent systems"
          className="flex max-w-3xl flex-col gap-4"
        >
          <ModusWcTypography
            hierarchy="h2"
            size="lg"
            weight="semibold"
            label="Compatible Parent Systems"
          />
          <ul className="compatible-systems-list">
            {parents.map((ref) => (
              <li key={ref.partNumber} className="compatible-systems-item">
                <Link
                  to={productDetailPathForPn(ref.partNumber)}
                  className="compatible-systems-link"
                >
                  {ref.name}
                </Link>
                <span className="compatible-systems-meta">
                  PN: {ref.partNumber} · {formatSegments(ref.segments)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
