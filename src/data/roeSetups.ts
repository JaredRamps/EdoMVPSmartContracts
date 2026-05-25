import type { CurrencyCode, RoeSetupId } from "../types";

/** Available ROE setups for the contract to reference. */
export interface RoeSetupCatalogEntry {
  id: RoeSetupId;
  name: string;
  kind: "fixed-map" | "oanda" | "odoo";
  /** For fixed maps only. */
  conversionMap?: Partial<Record<CurrencyCode, number>>;
}

export const ROE_SETUP_CATALOG: RoeSetupCatalogEntry[] = [
  {
    id: "fixed-gyd-usd",
    name: "Fixed GYD/USD map",
    kind: "fixed-map",
    conversionMap: { GYD: 210 },
  },
  {
    id: "fixed-ttd-usd",
    name: "Fixed TTD/USD map",
    kind: "fixed-map",
    conversionMap: { TTD: 6.8 },
  },
  {
    id: "oanda-prior-day-invoice",
    name: "OANDA prior-day invoice rate",
    kind: "oanda",
  },
  {
    id: "oanda-live",
    name: "OANDA live rate",
    kind: "oanda",
  },
  {
    id: "odoo-ap-managed",
    name: "Odoo/AP managed conversion",
    kind: "odoo",
  },
];

/** Customer / accounting default options shown when ROE mode = customer-default. */
export const CUSTOMER_ACCOUNTING_DEFAULTS = [
  "Customer GYD accounting default",
  "Customer TTD accounting default",
  "Generic 1:1 accounting default",
] as const;
