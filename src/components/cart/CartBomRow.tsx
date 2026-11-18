import { Link } from 'react-router-dom';
import {
  resolveStandaloneProduct,
  type UniversalBomRow,
} from '../../catalog/productBom';
import { productDetailPath } from '../../catalog/productLookup';

export type CartBomRowProps = {
  row: UniversalBomRow;
  /** Kit lines label read-only components "Kit only"; inbox contents say "Included only". */
  isKit: boolean;
};

/** Single-line BOM row: thumbnail, PN, title (in-app link when orderable), qty. */
export default function CartBomRow({ row, isKit }: CartBomRowProps) {
  const standalone = row.isOrderable ? resolveStandaloneProduct(row) : undefined;

  return (
    <div className="cart-bom-row">
      <div className="cart-bom-row-details">
        <img
          src={row.imageUrl}
          alt=""
          loading="lazy"
          className="cart-bom-row-thumb"
        />
        <div className="cart-bom-row-text">
          <span className="cart-bom-row-pn">PN: {row.pn}</span>
          {standalone ? (
            <Link
              to={productDetailPath(standalone)}
              className="product-title-link cart-bom-row-link"
              aria-label={`View product details for ${row.title}`}
            >
              {row.title}
            </Link>
          ) : (
            <span className="cart-bom-row-title">{row.title}</span>
          )}
        </div>
      </div>

      <div className="cart-bom-row-meta">
        {standalone ? null : (
          <span className="cart-bom-row-readonly">
            {isKit ? 'Kit only' : 'Included only'}
          </span>
        )}
        <span
          className="cart-bom-row-qty"
          aria-label={`Quantity ${row.qtyPerPackage}`}
        >
          {row.qtyPerPackage}x
        </span>
      </div>
    </div>
  );
}
