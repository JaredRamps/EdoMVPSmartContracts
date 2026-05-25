import type { LibraryComponent } from "../types";

export const COMPONENT_LIBRARY: LibraryComponent[] = [
  { id: "lib-ppe", name: "PPE", category: "Equipment", defaultClass: "Ad hoc", defaultEntry: "Ad hoc request / receipt workflow" },
  { id: "lib-travel", name: "Travel", category: "Logistics", defaultClass: "Ad hoc", defaultEntry: "Ad hoc request / receipt workflow" },
  { id: "lib-training", name: "Training", category: "HR", defaultClass: "Ad hoc", defaultEntry: "Ad hoc request / receipt workflow" },
  { id: "lib-cola", name: "COLA", category: "Pay component", defaultClass: "Workforce-related", defaultEntry: "Included in rate build-up" },
  { id: "lib-offshore", name: "Offshore Bonus", category: "Pay component", defaultClass: "Workforce-related", defaultEntry: "Included in rate build-up" },
  { id: "lib-shift", name: "Shift Pay", category: "Pay component", defaultClass: "Workforce-related", defaultEntry: "Auto-add from work context" },
  { id: "lib-p2p", name: "P2P Award", category: "Recognition", defaultClass: "Ad hoc", defaultEntry: "Manual award/adjustment entry" },
  { id: "lib-value", name: "Value Award", category: "Recognition", defaultClass: "Ad hoc", defaultEntry: "Manual award/adjustment entry" },
  { id: "lib-roq", name: "Rig of the Quarter", category: "Recognition", defaultClass: "Ad hoc", defaultEntry: "Award batch import" },
  { id: "lib-roy", name: "Rig of the Year", category: "Recognition", defaultClass: "Ad hoc", defaultEntry: "Award batch import" },
  { id: "lib-baker", name: "Baker Incentive Bonus", category: "Bonus pool", defaultClass: "Ad hoc", defaultEntry: "Bonus allocation workflow" },
  { id: "lib-permit", name: "Work Permit", category: "Compliance", defaultClass: "Ad hoc", defaultEntry: "Ad hoc request / receipt workflow" },
  { id: "lib-medicals", name: "Medicals", category: "Compliance", defaultClass: "Ad hoc", defaultEntry: "Ad hoc request / receipt workflow" },
  { id: "lib-accom", name: "Accommodation", category: "Logistics", defaultClass: "Ad hoc", defaultEntry: "Ad hoc request / receipt workflow" },
];

export interface StandardHoursTemplate {
  id: string;
  buttonLabel: string;
  defaultName: string;
  hint: string;
  standardHours: number;
  period: "Per day" | "Per week" | "Per month";
}

export const STANDARD_HOURS_TEMPLATES: StandardHoursTemplate[] = [
  {
    id: "tpl-12d",
    buttonLabel: "Add 12 hours/day",
    defaultName: "Daily standard hours",
    hint: "Per-shift base regular threshold.",
    standardHours: 12,
    period: "Per day",
  },
  {
    id: "tpl-40w",
    buttonLabel: "Add 40 hours/week",
    defaultName: "Onshore weekly standard hours",
    hint: "Standard onshore weekly threshold.",
    standardHours: 40,
    period: "Per week",
  },
  {
    id: "tpl-84w",
    buttonLabel: "Add 84 hours/week",
    defaultName: "Offshore crew standard hours",
    hint: "Common offshore weekly threshold (12 hrs/day × 7).",
    standardHours: 84,
    period: "Per week",
  },
  {
    id: "tpl-r7",
    buttonLabel: "Add 84 hours rolling 7 days",
    defaultName: "Rolling 7-day standard hours",
    hint: "Rolling-window weekly threshold (any 7 consecutive days).",
    standardHours: 84,
    period: "Per week",
  },
  {
    id: "tpl-month",
    buttonLabel: "Add monthly threshold",
    defaultName: "Monthly standard hours",
    hint: "Monthly regular-hour cap before extended pay tiers.",
    standardHours: 160,
    period: "Per month",
  },
];

export const STANDARD_TIME_DAY_SET_LIBRARY = [
  { name: "Weekdays", meaning: "Mon–Fri working days" },
  { name: "Weekend", meaning: "Sat + Sun" },
  { name: "Saturday", meaning: "Saturday only" },
  { name: "Sunday", meaning: "Sunday only" },
  { name: "Trinidad public holidays", meaning: "Inherited country calendar; customer override allowed" },
  { name: "Guyana public holidays", meaning: "Inherited country calendar; customer override allowed" },
  { name: "Christmas week", meaning: "Dec 24 – Dec 31" },
  { name: "Customer shutdown day", meaning: "Customer-declared shutdown" },
  { name: "Training day", meaning: "Activity-type from STS/event input" },
  { name: "Bereavement day", meaning: "Event-type selected on STS/activity" },
  { name: "Sick leave", meaning: "Approved sick day" },
  { name: "Vacation day", meaning: "Approved vacation day" },
  { name: "Rest day", meaning: "Roster-defined rest day" },
  { name: "Standby day", meaning: "Roster standby" },
  { name: "Travel day", meaning: "Mobilisation/demobilisation travel" },
  { name: "Night shift", meaning: "Shift window 18:00–06:00" },
  { name: "Day shift", meaning: "Shift window 06:00–18:00" },
];
