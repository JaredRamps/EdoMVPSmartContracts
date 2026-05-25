import type { Customer } from "../types";

export const CUSTOMERS: Customer[] = [
  {
    id: "cust-valaris",
    name: "Valaris / Rowan Trinidad",
    jurisdiction: "Trinidad & Tobago",
    edoEntity: "EDO Trinidad Ltd.",
    lastActivity: "2026-04-22",
    summary: { contractRecords: 3, activePublished: 2, drafts: 1, reviewItems: 4 },
  },
  {
    id: "cust-tenaris",
    name: "Tenaris Guyana",
    jurisdiction: "Guyana",
    edoEntity: "EDO Guyana Inc.",
    lastActivity: "2026-04-18",
    summary: { contractRecords: 2, activePublished: 1, drafts: 1, reviewItems: 3 },
  },
  {
    id: "cust-xodus",
    name: "Xodus",
    jurisdiction: "Guyana",
    edoEntity: "EDO Guyana Inc.",
    lastActivity: "2026-04-09",
    summary: { contractRecords: 1, activePublished: 1, drafts: 0, reviewItems: 1 },
  },
  {
    id: "cust-gdo",
    name: "GDO Guyana",
    jurisdiction: "Guyana",
    edoEntity: "EDO Guyana Inc.",
    lastActivity: "2026-03-30",
    summary: { contractRecords: 1, activePublished: 1, drafts: 0, reviewItems: 0 },
  },
  {
    id: "cust-shell",
    name: "Shell",
    jurisdiction: "Trinidad & Tobago",
    edoEntity: "EDO Trinidad Ltd.",
    lastActivity: "2026-04-12",
    summary: { contractRecords: 1, activePublished: 1, drafts: 0, reviewItems: 1 },
  },
];
