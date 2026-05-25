export type SourceLabel =
  | "Found in document"
  | "System interpreted"
  | "System default"
  | "Needs decision"
  | "Added by user";

export interface Sourced<T> {
  value: T;
  source: SourceLabel;
  evidence?: string;
}

export type ContractStatus = "Draft" | "Published" | "Replaced" | "Archived";

export type Severity = "Blocker" | "Warning" | "Info";

export type ReviewReason =
  | "Missing required value"
  | "Conflicting values"
  | "Ambiguous classification"
  | "Unmapped alias"
  | "Unsupported inference"
  | "Missing downstream behavior"
  | "Broken reference"
  | "Overlapping effective dates"
  | "Missing evidence"
  | "Requires user policy";

export type ReviewFlagStatus = "Open" | "Resolved";

export interface ReviewFlag {
  id: string;
  section: string;
  object: string;
  reason: ReviewReason;
  severity: Severity;
  requiredAction: string;
  evidence?: string;
  /** Defaults to "Open" when undefined. */
  status?: ReviewFlagStatus;
  /** Optional free-text note set when the flag is resolved. */
  resolutionNote?: string;
}

export interface Customer {
  id: string;
  name: string;
  jurisdiction: string;
  edoEntity: string;
  lastActivity: string;
  summary: {
    contractRecords: number;
    activePublished: number;
    drafts: number;
    reviewItems: number;
  };
}

export type CurrencyCode = "USD" | "GYD" | "TTD";

export type RoeSetupKind =
  | "none-required"
  | "customer-default"
  | "selected"
  | "needs-decision";

export type RoeSetupId =
  | "fixed-gyd-usd"
  | "fixed-ttd-usd"
  | "oanda-prior-day-invoice"
  | "oanda-live"
  | "odoo-ap-managed";

/**
 * Contract-level reference to an ROE setup. The contract does NOT own FX
 * conversion logic — it only references the setup downstream modules
 * (ROE/FX, Odoo/AP) should use when conversion is required.
 */
export interface RoeSetup {
  kind: RoeSetupKind;
  /** Required when kind === "selected". */
  setupId?: RoeSetupId;
  /** Friendly label, e.g. "Fixed GYD/USD map", shown to users. */
  setupName?: string;
  /**
   * For fixed maps only. Number of source-currency units per 1 contract-currency
   * unit (e.g. { GYD: 210 } means "210 GYD = 1 USD" when contractCurrency = USD).
   * Rendered as a business-language table, never as raw JSON.
   */
  conversionMap?: Partial<Record<CurrencyCode, number>>;
  /** Optional helper sentence shown beneath the selected setup. */
  helperText?: string;
  /** When kind === "customer-default", the selected default label. */
  customerDefaultLabel?: string;
}

export interface ContractIdentity {
  customerId: string;
  edoEntity: string;
  jurisdiction: string;
  contractName: string;
  contractScope: string;
  references: ContractReference[];
  paymentTerms?: string;
  /** Contract-level currency. Inherited by job roles, rate matrix rows, retainers, components unless explicitly overridden. */
  contractCurrency: CurrencyCode;
  /** Reference to the ROE/FX setup downstream modules should use. */
  roeSetup: RoeSetup;
}

export interface ContractReference {
  type:
    | "Agreement number"
    | "Work order"
    | "Quote number"
    | "Rate sheet reference"
    | "Service order"
    | "PO"
    | "Email approval reference";
  value: string;
  source: SourceLabel;
}

export type BillingModel =
  | "Hourly or weekly manpower"
  | "Daily scheduled"
  | "Hourly capped"
  | "Monthly retainer"
  | "Cost plus"
  | "Fixed fee";

export type OperationalRecord =
  | "STS required"
  | "Schedule confirmation"
  | "Active period only"
  | "Receipt/request required"
  | "Award batch required"
  | "Not required";

export type CurrencyBehavior = "inherit" | "override";

export interface ServiceLine {
  id: string;
  name: string;
  category: string;
  billingModel: BillingModel;
  /**
   * Variant dimensions explicitly applied to this job role.
   * Empty array = no variants apply. Variant applicability is
   * a property of the job role, NOT the dimension.
   */
  appliedVariantDimensions: string[];
  schedulesApply: boolean;
  timeRulesApply: boolean;
  limitsApply: boolean;
  operationalRecord: OperationalRecord;
  /** Defaults to "inherit" (use contract currency). */
  currencyBehavior: CurrencyBehavior;
  /** Required when currencyBehavior === "override". */
  currency?: CurrencyCode;
  source: SourceLabel;
}

export interface JobVariantOption {
  id: string;
  label: string;
}

export interface JobVariantDimension {
  id: string;
  name: string;
  description?: string;
  options: JobVariantOption[];
  source: SourceLabel;
}

export interface RateRow {
  id: string;
  serviceLineId: string;
  variantChips: { dimensionId: string; optionId: string | "ALL" }[];
  scheduleId?: string;
  basis: "Per hour" | "Per day" | "Per week" | "Per month" | "Per item";
  rate: number | null;
  currency: "USD" | "GYD" | "TTD";
  relatedTimePricing?: {
    summary: string;
    tiers: { label: string; multiplier: string }[];
  };
  source: SourceLabel;
}

export interface SchedulePattern {
  id: string;
  serviceLineId: string;
  timeDaySet: string;
  scheduleName: string;
  expectedHours: number;
  start: string;
  end: string;
  source: SourceLabel;
}

export type LimitAttachTarget =
  | "Job role"
  | "Time/day set"
  | "Work condition"
  | "Schedule"
  | "Contract-wide rule";

export interface ContractLimit {
  id: string;
  appliesTo: string;
  attachTarget: LimitAttachTarget;
  period: string;
  maxQuantity: number;
  unit: string;
  ifExceeded: string;
  overrideAllowed: boolean;
  evidenceRequired: string;
  source: SourceLabel;
}

export interface StandardWorkingHoursRule {
  id: string;
  /** Friendly name, e.g. "Offshore crew standard hours". */
  name: string;
  /** Job roles this rule applies to. */
  appliesToServiceLineIds: string[];
  /** Numeric threshold (e.g. 84). */
  standardHours: number;
  period: "Per day" | "Per week" | "Per month";
  /** Free-text exclusions, e.g. ["Public holidays"]. */
  exclusions?: string[];
  description?: string;
  source: SourceLabel;
}

export interface RateTier {
  id: string;
  /** Optional anchor to a Standard Hours rule. Per-day tiers (e.g. holiday) leave this undefined. */
  basedOnStandardHoursId?: string;
  timeDaySet: string;
  period: "Per day" | "Per week" | "Per month";
  rangeLabel: string; // friendly: "First 84 hours"
  fromInclusive: number;
  toExclusive: number | null; // null = remaining
  category: string; // Regular, OT 1, Holiday standard, ...
  multiplier: number;
  source: SourceLabel;
}

export interface TimeDaySet {
  id: string;
  name: string;
  kind:
    | "Weekday"
    | "Weekend"
    | "Day"
    | "Holiday"
    | "Period"
    | "Event"
    | "Shift";
  meaning: string;
  inheritedFrom?: string;
  customerOverride?: string;
  source: SourceLabel;
}

export interface SetOverride {
  id: string;
  setName: string;
  inheritedTreatment: string;
  customerTreatment: string;
  source: SourceLabel;
}

export type WorkConditionPricing =
  | "Replacement"
  | "Additive"
  | "Multiplier"
  | "Explicit rate"
  | "Block";

export interface WorkConditionBand {
  id: string;
  rangeLabel: string;
  pricingValue: string;
}

export interface WorkCondition {
  id: string;
  name: string;
  bands: WorkConditionBand[];
  limit?: string;
  pricingBehavior: WorkConditionPricing;
  source: SourceLabel;
}

export type CombinationOutcome =
  | "Use direct tier"
  | "Override"
  | "Stack"
  | "Additive"
  | "Multiplier"
  | "Explicit"
  | "Block"
  | "Needs decision";

export interface CombinationRule {
  id: string;
  scenario: string;
  priorityOrder: { rule: string; outcome: CombinationOutcome }[];
  note?: string;
}

export type ComponentClass = "Workforce-related" | "Ad hoc" | "Requires review";

export type EntryBehavior =
  | "Included in rate build-up"
  | "Auto-add from work context"
  | "Manual award/adjustment entry"
  | "Award batch import"
  | "Ad hoc request / receipt workflow"
  | "Bonus allocation workflow"
  | "Classification required";

export interface LibraryComponent {
  id: string;
  name: string;
  category: string;
  defaultClass: ComponentClass;
  defaultEntry: EntryBehavior;
}

/**
 * Structured value shape for the Contract Rule Tester. Optional; the
 * descriptive `value` string remains the canonical user-facing display.
 *  - "fixed":  one-off amount (e.g. P2P Award USD 50)
 *  - "rate":   per-unit amount (e.g. COLA USD 5.25 / hour)
 *  - "pool":   pool amount allocated downstream (e.g. Baker pool USD 6,300)
 *  - "markup": % markup applied to a source receipt (e.g. PPE Cost + 5%)
 */
export type ComponentValueShape = "fixed" | "rate" | "pool" | "markup";

export interface ContractComponentConfig {
  id: string;
  componentId: string;
  componentName: string;
  className: ComponentClass;
  entry: EntryBehavior;
  value: string;
  unit: string;
  enabledForDownstream: boolean;
  source: SourceLabel;
  evidence?: string;
  // ---- Optional structured fields (tester + currency drawer) ----
  valueShape?: ComponentValueShape;
  /** Numeric amount for fixed/rate/pool. */
  valueAmount?: number;
  /** Currency for fixed/rate/pool values. Defaults to contract currency at runtime. */
  valueCurrency?: CurrencyCode;
  /** Markup percent for shape === "markup", e.g. 5 means Cost + 5%. */
  markupPercent?: number;
  /**
   * Whether this component can accept receipts/values in a currency other than
   * the contract currency (e.g. PPE receipt in GYD on a USD contract).
   * When true, the component currency drawer offers a source-currency picker
   * and the tester runs the ROE setup conversion.
   */
  sourceCurrencyAllowed?: boolean;
}

export type InvoiceLineSource =
  | "Labor / STS"
  | "Retainer"
  | "Receipt/ad hoc cost"
  | "Award/bonus batch"
  | "Fixed fee";

export type InvoiceOutputCurrency = "Contract currency" | CurrencyCode;

export type InvoiceRoeHandling =
  | "None required"
  | "Use referenced ROE setup"
  | "Odoo/AP managed"
  | "Needs decision";

export interface InvoiceSummaryRule {
  id: string;
  source: InvoiceLineSource;
  trigger: string;
  groupBy: string;
  evidence: string;
  references?: string;
  period?: string;
  proration?: string;
  pricingSource?: string;
  outputCurrency?: InvoiceOutputCurrency;
  roeHandling?: InvoiceRoeHandling;
}

export interface ExtractedRoleHit {
  role:
    | "customer identity"
    | "service descriptions"
    | "customer rates"
    | "schedules"
    | "time rules"
    | "components"
    | "payment terms"
    | "award evidence"
    | "signed timesheet evidence"
    | "receipt evidence";
  document: string;
  excerpt: string;
  routesTo?: string;
}

export interface UploadedFile {
  id: string;
  name: string;
  size: string;
  uploadedAt: string;
  detectedRoles: ExtractedRoleHit["role"][];
}

export interface ContractVersion {
  id: string;
  label: string; // v1.4
  meaning: string; // 2026 March rates
  status: ContractStatus;
  effectiveFrom?: string;
  effectiveTo?: string;
  changeReason?: string;
  replacedByVersionId?: string;
  auditNote?: string;
}

export interface ContractRecord {
  id: string;
  customerId: string;
  name: string;
  scope: string;
  description: string;
  versions: ContractVersion[];
  currentVersionId: string;
  identity: ContractIdentity;
  serviceLines: ServiceLine[];
  jobVariantDimensions: JobVariantDimension[];
  rateRows: RateRow[];
  schedules: SchedulePattern[];
  limits: ContractLimit[];
  standardWorkingHours: StandardWorkingHoursRule[];
  rateTiers: RateTier[];
  timeDaySets: TimeDaySet[];
  setOverrides: SetOverride[];
  workConditions: WorkCondition[];
  combinationRules: CombinationRule[];
  components: ContractComponentConfig[];
  invoiceSummaryRules: InvoiceSummaryRule[];
  reviewFlags: ReviewFlag[];
  uploadedFiles: UploadedFile[];
}

