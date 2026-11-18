import { catalogProducts, parsePrice } from '../catalogData';
import { enrichLineItems } from './lineItemHelpers';
import type {
  LineItem,
  OrderAddress,
  OrderShipment,
  PlacedOrder,
} from './types';

const AUSTIN_SHIP: OrderAddress = {
  label: 'Austin Regional Warehouse',
  lines: ['4100 Trimble Way', 'Austin, TX 78728', 'United States'],
};

const AUSTIN_BILL: OrderAddress = {
  label: 'Southwest Dealer Billing',
  lines: ['PO Box 2201', 'Austin, TX 78767', 'United States'],
};

const SUNNYVALE_SHIP: OrderAddress = {
  label: 'Sunnyvale HQ Warehouse',
  lines: ['935 Stewart Drive', 'Sunnyvale, CA 94085', 'United States'],
};

const DENVER_SHIP: OrderAddress = {
  label: 'Denver Main Warehouse',
  lines: ['4100 Heavy Equipment Blvd', 'Denver, CO 80216', 'United States'],
};

const TEXAS_SHIP: OrderAddress = {
  label: 'Texas Warehouse',
  lines: ['8800 Trimble Way', 'Austin, TX 78758', 'United States'],
};

export const SPECIAL_SHIPPING_REVIEW_INSTRUCTIONS =
  'Deliver via lift-gate truck to side gate on Construction Ave. Contact site supervisor 1 hour prior to delivery.';

function flattenShipmentItems(shipments: OrderShipment[]): LineItem[] {
  return enrichLineItems(shipments.flatMap((shipment) => shipment.items));
}

function withShipments(
  order: Omit<PlacedOrder, 'items' | 'shipments'> & {
    shipments: OrderShipment[];
  }
): PlacedOrder {
  const items = flattenShipmentItems(order.shipments);
  return {
    ...order,
    items,
    shipments: order.shipments.map((shipment) => ({
      ...shipment,
      items: enrichLineItems(shipment.items),
    })),
  };
}

const PAYMENT_NET30 = 'Net 30 days';
const PAYMENT_CIA = 'Cash in Advance';

const OHIO_SHIP: OrderAddress = {
  label: 'Raleigh Regional Receiving',
  lines: ['1200 Distribution Way', 'Dayton, OH 45414', 'United States'],
};

const SEATTLE_SHIP: OrderAddress = {
  label: 'Pacific Northwest Receiving',
  lines: ['4010 Harbor Point Blvd', 'Seattle, WA 98134', 'United States'],
};

function catalogLines(count: number, priceScale = 1): LineItem[] {
  return enrichLineItems(
    Array.from({ length: count }, (_, i) => {
      const product = catalogProducts[i % catalogProducts.length];
      const lot = Math.floor(i / catalogProducts.length) + 1;
      return {
        partNumber: product.partNumber,
        title: lot > 1 ? `${product.name} (Lot ${lot})` : product.name,
        quantity: (i % 3) + 1,
        unitPrice: Math.round(parsePrice(product.price) * priceScale * 100) / 100,
        image: product.image,
      };
    })
  );
}

function scaleItemsToTotal(items: LineItem[], target: number): LineItem[] {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  if (subtotal <= 0) return items;
  const factor = target / subtotal;
  return items.map((item) => ({
    ...item,
    unitPrice: Math.round(item.unitPrice * factor * 100) / 100,
  }));
}

/**
 * Phase 1 placed-order scenarios — each row pairs an allowed logistics status
 * with a realistic invoice state (Open, Paid, Overdue, Cancelled).
 */
export const SEED_PLACED_ORDERS: PlacedOrder[] = [
  {
    id: 'TRM-2026-104702',
    placedDate: '2026-10-19T16:20:00.000Z',
    total: 2640,
    shipTo: AUSTIN_SHIP.label,
    carrier: 'UPS Ground',
    dealerPo: 'PO-AUS-5141',
    status: 'Submitted',
    invoiceStatus: 'Open',
    paymentTerms: PAYMENT_CIA,
    createdByTid: 'jordan.rivera@alterracentral.com',
    shippingAddress: AUSTIN_SHIP,
    billingAddress: AUSTIN_BILL,
    items: enrichLineItems([
      {
        partNumber: '01001-00',
        title: 'Trimble TDL 450 Radio Module',
        quantity: 1,
        unitPrice: 2640,
      },
    ]),
  },
  {
    id: 'TRM-2026-104688',
    placedDate: '2026-10-18T14:05:00.000Z',
    total: 14840,
    shipTo: DENVER_SHIP.label,
    carrier: 'FedEx 2Day',
    dealerPo: 'PO-DEN-3309',
    status: 'Processing',
    invoiceStatus: 'Paid',
    paymentTerms: PAYMENT_CIA,
    discretionaryDiscountId: 'DA-2026-6610',
    createdByTid: 'calvin.m@sitech-rockies.com',
    shippingAddress: DENVER_SHIP,
    billingAddress: AUSTIN_BILL,
    items: scaleItemsToTotal(catalogLines(4), 14840),
  },
  withShipments({
    id: 'TRM-2026-104510',
    placedDate: '2026-10-17T11:30:00.000Z',
    total: 42150,
    shipTo: `${AUSTIN_SHIP.label} + ${TEXAS_SHIP.label}`,
    carrier: 'Multi-carrier',
    dealerPo: 'PO-STK-8821',
    status: 'Processing',
    invoiceStatus: 'Open',
    paymentTerms: PAYMENT_NET30,
    createdByTid: 'melissa@alterracentral.com',
    shippingAddress: AUSTIN_SHIP,
    billingAddress: AUSTIN_BILL,
    shipments: (() => {
      const all = scaleItemsToTotal(catalogLines(18), 42150);
      const mid = 9;
      return [
        {
          id: '104510-ship-1',
          methodLabel: 'Trimble Logistics (LTL)',
          status: 'Processing' as const,
          statusDetail: 'Wave 1 staging for pickup',
          carrier: 'Trimble Logistics (LTL)',
          trackingNumber: 'Pending assignment',
          originWarehouse: 'Trimble DC — Dallas, TX',
          shipTo: AUSTIN_SHIP,
          items: all.slice(0, mid),
        },
        {
          id: '104510-ship-2',
          methodLabel: 'UPS Freight',
          status: 'Processing' as const,
          statusDetail: 'Wave 2 packout in progress',
          carrier: 'UPS Freight (Dealer Account)',
          trackingNumber: 'Pending assignment',
          originWarehouse: 'Trimble DC — Dayton, OH',
          shipTo: TEXAS_SHIP,
          items: all.slice(mid),
        },
      ];
    })(),
  }),
  withShipments({
    id: 'TRM-2026-104455',
    placedDate: '2026-10-16T17:00:00.000Z',
    total: 9750,
    shipTo: TEXAS_SHIP.label,
    carrier: 'FedEx Ground',
    dealerPo: 'PO-TEX-5120',
    status: 'Delivered',
    invoiceStatus: 'Open',
    paymentTerms: PAYMENT_NET30,
    createdByTid: 'jordan.rivera@alterracentral.com',
    shippedAt: '2026-10-16T22:00:00.000Z',
    actualDeliveryDate: '2026-10-18T18:30:00.000Z',
    shippingAddress: TEXAS_SHIP,
    billingAddress: AUSTIN_BILL,
    shipments: [
      {
        id: '104455-ship-1',
        methodLabel: 'FedEx Ground',
        status: 'Delivered',
        statusDetail: 'Delivered Oct 18, 2026',
        carrier: 'FedEx Ground',
        trackingNumber: '794698765432',
        originWarehouse: 'Trimble DC — Dallas, TX',
        shipTo: TEXAS_SHIP,
        items: [
          {
            partNumber: 'CB460-00',
            title: 'Trimble CB460 Grade Control Display',
            quantity: 1,
            unitPrice: 9750,
          },
        ],
      },
    ],
  }),
  withShipments({
    id: 'TRM-2026-104290',
    placedDate: '2026-10-12T13:15:00.000Z',
    total: 28900,
    shipTo: OHIO_SHIP.label,
    carrier: 'UPS Freight',
    dealerPo: 'PO-RAL-1104',
    status: 'Shipped',
    invoiceStatus: 'Open',
    paymentTerms: PAYMENT_NET30,
    discretionaryDiscountId: 'DA-2026-6488',
    createdByTid: 'clay.pate@duncan-parnell.com',
    shippedAt: '2026-10-13T10:00:00.000Z',
    shippingAddress: OHIO_SHIP,
    billingAddress: AUSTIN_BILL,
    shipments: [
      {
        id: '104290-ship-1',
        methodLabel: 'UPS Freight',
        status: 'In Transit',
        statusDetail: 'Est. Oct 20, 2026',
        carrier: 'UPS Freight',
        trackingNumber: '1Z8887776665554444',
        originWarehouse: 'Trimble DC — Dayton, OH',
        shipTo: OHIO_SHIP,
        items: scaleItemsToTotal(catalogLines(6), 28900),
      },
    ],
  }),
  withShipments({
    id: 'TRM-2026-104112',
    placedDate: '2026-10-08T09:40:00.000Z',
    total: 54760,
    shipTo: `${DENVER_SHIP.label} + ${SEATTLE_SHIP.label}`,
    carrier: 'Multi-carrier',
    dealerPo: 'PO-SEA-9042',
    status: 'Shipped',
    invoiceStatus: 'Paid',
    paymentTerms: PAYMENT_CIA,
    createdByTid: 'procurement@korecgroup.co.uk',
    shippingAddress: DENVER_SHIP,
    billingAddress: AUSTIN_BILL,
    shipments: [
      {
        id: '104112-ship-1',
        methodLabel: 'DHL Express',
        status: 'Delivered',
        statusDetail: 'Delivered Oct 11, 2026',
        carrier: 'DHL Express',
        trackingNumber: '1234567890',
        originWarehouse: 'Trimble DC — Westminster, CO',
        shipTo: DENVER_SHIP,
        items: scaleItemsToTotal(catalogLines(2), 36000),
      },
      {
        id: '104112-ship-2',
        methodLabel: 'DHL Express',
        status: 'In Transit',
        statusDetail: 'Est. Oct 15, 2026',
        carrier: 'DHL Express',
        trackingNumber: '9876543210',
        originWarehouse: 'Trimble DC — Westminster, CO',
        shipTo: SEATTLE_SHIP,
        items: scaleItemsToTotal(catalogLines(1), 18760),
      },
    ],
  }),
  withShipments({
    id: 'TRM-2026-103984',
    placedDate: '2026-09-28T16:00:00.000Z',
    total: 31200,
    shipTo: OHIO_SHIP.label,
    carrier: 'FedEx Ground',
    dealerPo: 'PO-OH-7741',
    status: 'Delivered',
    invoiceStatus: 'Paid',
    paymentTerms: PAYMENT_NET30,
    createdByTid: 'liz.monju@neigps.com',
    shippedAt: '2026-09-29T12:00:00.000Z',
    actualDeliveryDate: '2026-10-02T15:30:00.000Z',
    shippingAddress: OHIO_SHIP,
    billingAddress: AUSTIN_BILL,
    shipments: [
      {
        id: '103984-ship-1',
        methodLabel: 'FedEx Ground',
        status: 'Delivered',
        statusDetail: 'Delivered Oct 2, 2026',
        carrier: 'FedEx Ground',
        trackingNumber: '794611122233',
        originWarehouse: 'Trimble DC — Dayton, OH',
        shipTo: OHIO_SHIP,
        items: scaleItemsToTotal(catalogLines(12), 31200),
      },
    ],
  }),
  withShipments({
    id: 'TRM-2026-103615',
    placedDate: '2026-09-07T17:00:00.000Z',
    total: 37900,
    shipTo: SUNNYVALE_SHIP.label,
    carrier: 'UPS Freight',
    dealerPo: 'PO-CAL-5088',
    status: 'Delivered',
    invoiceStatus: 'Overdue',
    paymentTerms: PAYMENT_NET30,
    createdByTid: 'ap.team@sitech-west.com',
    shippedAt: '2026-09-08T16:00:00.000Z',
    actualDeliveryDate: '2026-09-11T19:00:00.000Z',
    shippingAddress: SUNNYVALE_SHIP,
    billingAddress: AUSTIN_BILL,
    shipments: [
      {
        id: '103615-ship-1',
        methodLabel: 'LTL Palletized Freight',
        status: 'Delivered',
        statusDetail: 'Delivered Sep 11, 2026',
        carrier: 'UPS Freight',
        trackingNumber: '1Z8888888888888888',
        originWarehouse: 'Trimble DC — Sunnyvale, CA',
        shipTo: SUNNYVALE_SHIP,
        items: [
          {
            partNumber: '82758-00',
            title: 'Trimble R780 GNSS Receiver',
            quantity: 2,
            unitPrice: 18950,
          },
        ],
      },
    ],
  }),
  {
    id: 'TRM-2026-103590',
    placedDate: '2026-09-24T08:44:00.000Z',
    total: 20212.5,
    shipTo: SUNNYVALE_SHIP.label,
    carrier: 'UPS Ground',
    dealerPo: 'PO-44192-SP',
    status: 'On Hold',
    holdType: 'CREDIT',
    invoiceStatus: 'Open',
    paymentTerms: PAYMENT_NET30,
    createdByTid: 'dealer.ops@sitech-west.com',
    shippingAddress: SUNNYVALE_SHIP,
    billingAddress: AUSTIN_BILL,
    items: enrichLineItems([
      {
        partNumber: '82758-00',
        title: 'Trimble R780 GNSS Receiver',
        quantity: 1,
        unitPrice: 18950,
      },
      {
        partNumber: '58957-10',
        title: 'Power Cable',
        quantity: 1,
        unitPrice: 1262.5,
      },
    ]),
  },
  {
    id: 'TRM-2026-103280',
    placedDate: '2026-08-10T10:30:00.000Z',
    total: 24300,
    shipTo: DENVER_SHIP.label,
    carrier: 'FedEx International Priority',
    dealerPo: 'PO-EXPORT-7712',
    status: 'On Hold',
    holdType: 'EEUC',
    eeucRequired: true,
    invoiceStatus: 'Paid',
    paymentTerms: PAYMENT_CIA,
    createdByTid: 'export.desk@cansel.ca',
    shippingAddress: DENVER_SHIP,
    billingAddress: AUSTIN_BILL,
    items: enrichLineItems([
      {
        partNumber: '113600-20',
        title: 'Trimble S7 Total Station (Legacy)',
        quantity: 1,
        unitPrice: 24300,
      },
    ]),
  },
  {
    id: 'TRM-2026-103402',
    placedDate: '2026-09-30T17:00:00.000Z',
    total: 14840,
    shipTo: AUSTIN_SHIP.label,
    carrier: 'UPS Freight (Dealer Account)',
    dealerPo: 'PO-44201-VD',
    status: 'On Hold',
    holdType: 'SHIPPING',
    invoiceStatus: 'Cancelled',
    paymentTerms: PAYMENT_NET30,
    createdByTid: 'procurement@alterracentral.com',
    hasSpecialInstructions: true,
    specialInstructionsText: SPECIAL_SHIPPING_REVIEW_INSTRUCTIONS,
    shippingAddress: AUSTIN_SHIP,
    billingAddress: AUSTIN_BILL,
    items: enrichLineItems([
      {
        partNumber: '121760-00',
        title: 'Trimble TSC7 Field Controller',
        quantity: 2,
        unitPrice: 7420,
      },
    ]),
  },
];
