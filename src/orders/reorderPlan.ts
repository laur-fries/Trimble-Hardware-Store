import { parsePrice, type CatalogProduct } from '../catalogData';
import { resolveDemoPriceDelta } from '../cart/priceChanges';
import { findCatalogProduct } from '../catalog/productLookup';
import { isDiscontinuedProduct } from '../catalog/discontinuation';
import { lineItemToCatalogProduct } from './lineItemHelpers';
import type { LineItem, PlacedOrder } from './types';

export interface ReorderValidationSummary {
  sourceOrderNumber: string;
  totalItemsCount: number;
  hadDiscretionaryDiscount?: boolean;
  priceChangedItems: Array<{
    partNumber: string;
    name: string;
    oldNetPrice: number;
    newNetPrice: number;
  }>;
  discontinuedItems: Array<{
    partNumber: string;
    name: string;
    replacementPartNumber?: string;
    replacementName?: string;
  }>;
}

export interface ReorderEntry {
  product: CatalogProduct;
  quantity: number;
}

export interface ReorderPlan {
  entries: ReorderEntry[];
  summary: ReorderValidationSummary;
}

/**
 * Resolve order lines against today's catalog. Discontinued SKUs are kept so the
 * cart can flag them; price drift uses the same source as the cart price alert.
 */
export function buildReorderPlan(
  order: PlacedOrder,
  items: LineItem[] = order.items
): ReorderPlan {
  const byProduct = new Map<string, ReorderEntry>();
  for (const item of items) {
    const product = findCatalogProduct(item.partNumber) ?? lineItemToCatalogProduct(item);
    const existing = byProduct.get(product.id);
    if (existing) existing.quantity += item.quantity;
    else byProduct.set(product.id, { product, quantity: item.quantity });
  }
  const entries = [...byProduct.values()];

  const priceChangedItems: ReorderValidationSummary['priceChangedItems'] = [];
  const discontinuedItems: ReorderValidationSummary['discontinuedItems'] = [];

  for (const { product } of entries) {
    if (isDiscontinuedProduct(product)) {
      discontinuedItems.push({
        partNumber: product.partNumber,
        name: product.name,
        replacementPartNumber: product.replacementProduct?.partNumber,
        replacementName: product.replacementProduct?.name,
      });
      continue;
    }
    const delta = resolveDemoPriceDelta(product);
    if (delta) {
      const newNetPrice = parsePrice(product.price);
      priceChangedItems.push({
        partNumber: product.partNumber,
        name: product.name,
        oldNetPrice: Math.round((newNetPrice - delta) * 100) / 100,
        newNetPrice,
      });
    }
  }

  return {
    entries,
    summary: {
      sourceOrderNumber: order.id,
      totalItemsCount: entries.length,
      hadDiscretionaryDiscount: Boolean(order.discretionaryDiscountId),
      priceChangedItems,
      discontinuedItems,
    },
  };
}

export function hasReorderWarnings(summary: ReorderValidationSummary): boolean {
  return (
    Boolean(summary.hadDiscretionaryDiscount) ||
    summary.priceChangedItems.length > 0 ||
    summary.discontinuedItems.length > 0
  );
}
