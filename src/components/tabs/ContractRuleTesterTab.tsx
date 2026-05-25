import { useEffect, useMemo, useState } from "react";
import {
  Play,
  Layers3,
  Tags,
  Banknote,
  CalendarDays,
  Clock,
  CalendarRange,
  HardHat,
  Sigma,
  ShieldCheck,
  Boxes,
  CheckCircle2,
  AlertTriangle,
  Coins,
  ArrowRightLeft,
  FileText,
  Building2,
  Sliders,
  Sparkles,
} from "lucide-react";
import type {
  ContractRecord,
  ContractComponentConfig,
  CurrencyCode,
  RateRow,
  RateTier,
  ServiceLine,
  StandardWorkingHoursRule,
} from "../../types";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { CUSTOMERS } from "../../data/customers";

// =============================================================================
// Public component
// =============================================================================

type Mode = "service" | "component";

export function ContractRuleTesterTab({ contract }: { contract: ContractRecord }) {
  const [mode, setMode] = useState<Mode>(initialMode(contract));
  const [serviceFacts, setServiceFacts] = useState<ServiceFacts>(() =>
    defaultServiceFacts(contract)
  );
  const [componentFacts, setComponentFacts] = useState<ComponentFacts>(() =>
    defaultComponentFacts(contract)
  );

  // When mode flips, ensure the underlying facts are valid for this contract.
  useEffect(() => {
    if (mode === "service" && !contract.serviceLines.some((s) => s.id === serviceFacts.serviceLineId)) {
      setServiceFacts(defaultServiceFacts(contract));
    }
    if (mode === "component" && !contract.components.some((c) => c.id === componentFacts.componentId)) {
      setComponentFacts(defaultComponentFacts(contract));
    }
  }, [mode, contract, serviceFacts.serviceLineId, componentFacts.componentId]);

  const presets = useMemo(() => presetsForContract(contract), [contract]);

  const loadPreset = (p: TesterPreset) => {
    if (p.mode === "service" && p.serviceFacts) {
      setMode("service");
      setServiceFacts(p.serviceFacts);
    } else if (p.mode === "component" && p.componentFacts) {
      setMode("component");
      setComponentFacts(p.componentFacts);
    }
  };

  return (
    <div className="space-y-4">
      <Card
        title={
          <span className="inline-flex items-center gap-2">
            <Play size={16} className="text-brand-700" />
            Contract Rule Tester
          </span>
        }
        description="User-driven tester. Pick a job role or component, edit the test facts, and see how this contract's rules resolve the final classification, amount, and currency."
        actions={<ModeToggle mode={mode} onChange={setMode} />}
      >
        <PresetsRow presets={presets} onPick={loadPreset} mode={mode} />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2 space-y-4">
          {mode === "service" ? (
            <ServiceInputs
              contract={contract}
              facts={serviceFacts}
              onChange={setServiceFacts}
            />
          ) : (
            <ComponentInputs
              contract={contract}
              facts={componentFacts}
              onChange={setComponentFacts}
            />
          )}
        </div>

        <div className="lg:col-span-3 space-y-4">
          {mode === "service" ? (
            <ServiceOutput
              contract={contract}
              result={resolveServiceLine(contract, serviceFacts)}
            />
          ) : (
            <ComponentOutput
              contract={contract}
              result={resolveComponent(contract, componentFacts)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// Mode toggle + presets row
// =============================================================================

function ModeToggle({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  return (
    <div
      role="tablist"
      aria-label="Test type"
      className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 shadow-card"
    >
      {(
        [
          { id: "service", label: "Job role", icon: <Layers3 size={12} /> },
          { id: "component", label: "Component", icon: <Boxes size={12} /> },
        ] as const
      ).map((t) => {
        const isActive = mode === t.id;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(t.id)}
            className={[
              "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors",
              isActive
                ? "bg-brand-700 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100",
            ].join(" ")}
          >
            {t.icon}
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

function PresetsRow({
  presets,
  onPick,
  mode,
}: {
  presets: TesterPreset[];
  onPick: (p: TesterPreset) => void;
  mode: Mode;
}) {
  const visible = presets.filter((p) => p.mode === mode);
  if (visible.length === 0) {
    return (
      <div className="text-xs text-slate-500 italic">
        No quick-fill presets for {mode === "service" ? "job roles" : "components"} on this contract.
        Fill the inputs manually.
      </div>
    );
  }
  return (
    <div>
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2 inline-flex items-center gap-1.5">
        <Sparkles size={11} className="text-brand-500" />
        Quick-fill presets
      </div>
      <div className="flex flex-wrap gap-1.5">
        {visible.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onPick(p)}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white text-slate-700 hover:border-brand-400 hover:text-brand-700 px-2.5 py-1 text-[11px] font-medium"
            title={p.description}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// Job role — inputs
// =============================================================================

interface ServiceFacts {
  serviceLineId: string;
  variantSelections: Record<string, string>; // dimensionId -> optionId
  scheduleId?: string;
  totalHours: number;
  holidayHours: number;
  period: "Per day" | "Per week" | "Per month";
  timeDaySet: string;
  workConditionId?: string;
}

const DEFAULT_TIME_DAY_SETS = [
  "All days",
  "Weekdays",
  "Saturday",
  "Sunday",
  "Trinidad public holidays",
  "Guyana public holidays",
  "Christmas week",
  "Bereavement day",
  "Training day",
  "Sick leave",
  "Vacation day",
  "Customer shutdown day",
];

function ServiceInputs({
  contract,
  facts,
  onChange,
}: {
  contract: ContractRecord;
  facts: ServiceFacts;
  onChange: (f: ServiceFacts) => void;
}) {
  const sl = contract.serviceLines.find((s) => s.id === facts.serviceLineId);
  const appliedDims = (sl?.appliedVariantDimensions ?? [])
    .map((id) => contract.jobVariantDimensions.find((d) => d.id === id))
    .filter((d): d is NonNullable<typeof d> => Boolean(d));
  const slSchedules = sl?.schedulesApply
    ? contract.schedules.filter((s) => s.serviceLineId === sl.id)
    : [];
  const slWorkConditions = sl?.timeRulesApply ? contract.workConditions : [];

  const timeDaySetOptions = unique([
    ...contract.timeDaySets.map((t) => t.name),
    ...DEFAULT_TIME_DAY_SETS,
  ]);

  return (
    <Card
      title={
        <span className="inline-flex items-center gap-2">
          <Sliders size={16} className="text-brand-700" />
          Test inputs
        </span>
      }
      description="Only inputs that apply to the selected job role are shown."
    >
      <div className="space-y-3">
        <Field label="Job role">
          <select
            value={facts.serviceLineId}
            onChange={(e) => onChange(rebuildForServiceLine(contract, e.target.value))}
            className="input h-9 text-sm w-full"
          >
            {contract.serviceLines.length === 0 ? (
              <option value="">No job roles configured</option>
            ) : (
              contract.serviceLines.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))
            )}
          </select>
        </Field>

        {appliedDims.length === 0 ? (
          <Field label="Variants">
            <div className="text-[11px] text-slate-500 italic">No variants apply to this job role.</div>
          </Field>
        ) : (
          appliedDims.map((d) => (
            <Field key={d.id} label={d.name}>
              <select
                value={facts.variantSelections[d.id] ?? d.options[0]?.id ?? ""}
                onChange={(e) =>
                  onChange({
                    ...facts,
                    variantSelections: {
                      ...facts.variantSelections,
                      [d.id]: e.target.value,
                    },
                  })
                }
                className="input h-9 text-sm w-full"
              >
                {d.options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
          ))
        )}

        {slSchedules.length > 0 && (
          <Field label="Schedule">
            <select
              value={facts.scheduleId ?? slSchedules[0].id}
              onChange={(e) => onChange({ ...facts, scheduleId: e.target.value })}
              className="input h-9 text-sm w-full"
            >
              {slSchedules.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.scheduleName} ({s.expectedHours} hrs)
                </option>
              ))}
            </select>
          </Field>
        )}

        <div className="grid grid-cols-3 gap-2">
          <Field label="Total hours">
            <input
              type="number"
              min={0}
              step={0.5}
              value={facts.totalHours}
              onChange={(e) =>
                onChange({ ...facts, totalHours: numberOrZero(e.target.value) })
              }
              className="input h-9 text-sm w-full"
            />
          </Field>
          <Field label="of which holiday hrs">
            <input
              type="number"
              min={0}
              step={0.5}
              value={facts.holidayHours}
              onChange={(e) =>
                onChange({ ...facts, holidayHours: numberOrZero(e.target.value) })
              }
              className="input h-9 text-sm w-full"
            />
          </Field>
          <Field label="Period">
            <select
              value={facts.period}
              onChange={(e) =>
                onChange({ ...facts, period: e.target.value as ServiceFacts["period"] })
              }
              className="input h-9 text-sm w-full"
            >
              <option value="Per day">Per day</option>
              <option value="Per week">Per week</option>
              <option value="Per month">Per month</option>
            </select>
          </Field>
        </div>

        <Field label="Time / day / event set">
          <select
            value={facts.timeDaySet}
            onChange={(e) => onChange({ ...facts, timeDaySet: e.target.value })}
            className="input h-9 text-sm w-full"
          >
            {timeDaySetOptions.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>

        {slWorkConditions.length > 0 && (
          <Field label="Work condition">
            <select
              value={facts.workConditionId ?? ""}
              onChange={(e) =>
                onChange({
                  ...facts,
                  workConditionId: e.target.value || undefined,
                })
              }
              className="input h-9 text-sm w-full"
            >
              <option value="">None</option>
              {slWorkConditions.map((wc) => (
                <option key={wc.id} value={wc.id}>
                  {wc.name}
                </option>
              ))}
            </select>
          </Field>
        )}
      </div>
    </Card>
  );
}

// =============================================================================
// Component — inputs
// =============================================================================

interface ComponentFacts {
  componentId: string;
  amount?: number;
  currency?: CurrencyCode;
  quantity?: number;
  sourceAmount?: number;
  sourceCurrency?: CurrencyCode;
  allocationBasis?: "Man-days" | "Percentage" | "Even split";
  employeeCount?: number;
  serviceLineId?: string;
  hours?: number;
}

function ComponentInputs({
  contract,
  facts,
  onChange,
}: {
  contract: ContractRecord;
  facts: ComponentFacts;
  onChange: (f: ComponentFacts) => void;
}) {
  const c = contract.components.find((x) => x.id === facts.componentId);
  const contractCcy = contract.identity.contractCurrency;
  const supportedCcys: CurrencyCode[] = ["USD", "GYD", "TTD"];

  return (
    <Card
      title={
        <span className="inline-flex items-center gap-2">
          <Sliders size={16} className="text-brand-700" />
          Test inputs
        </span>
      }
      description="Inputs adapt to the selected component's value shape (fixed, rate, pool, markup)."
    >
      <div className="space-y-3">
        <Field label="Component">
          <select
            value={facts.componentId}
            onChange={(e) => onChange(rebuildForComponent(contract, e.target.value))}
            className="input h-9 text-sm w-full"
          >
            {contract.components.length === 0 ? (
              <option value="">No components configured</option>
            ) : (
              contract.components.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.componentName}
                </option>
              ))
            )}
          </select>
        </Field>

        {c && (
          <div className="rounded-md bg-slate-50 border border-slate-200 px-3 py-2 text-[11px] text-slate-600">
            <div>
              <span className="text-slate-500 mr-1">Class:</span>
              <span className="font-medium text-slate-700">{c.className}</span>
            </div>
            <div>
              <span className="text-slate-500 mr-1">Entry:</span>
              <span className="font-medium text-slate-700">{c.entry}</span>
            </div>
            <div>
              <span className="text-slate-500 mr-1">Default value:</span>
              <span className="font-mono text-slate-700">{c.value}</span>
            </div>
          </div>
        )}

        {c?.valueShape === "fixed" && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Amount">
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={facts.amount ?? c.valueAmount ?? 0}
                  onChange={(e) => onChange({ ...facts, amount: numberOrZero(e.target.value) })}
                  className="input h-9 text-sm w-full"
                />
              </Field>
              <Field label="Currency">
                <select
                  value={facts.currency ?? c.valueCurrency ?? contractCcy}
                  onChange={(e) =>
                    onChange({ ...facts, currency: e.target.value as CurrencyCode })
                  }
                  className="input h-9 text-sm w-full"
                >
                  {supportedCcys.map((cc) => (
                    <option key={cc} value={cc}>
                      {cc}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Quantity">
              <input
                type="number"
                min={1}
                step={1}
                value={facts.quantity ?? 1}
                onChange={(e) => onChange({ ...facts, quantity: numberOrZero(e.target.value) })}
                className="input h-9 text-sm w-full"
              />
            </Field>
          </>
        )}

        {c?.valueShape === "pool" && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Pool amount">
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={facts.amount ?? c.valueAmount ?? 0}
                  onChange={(e) => onChange({ ...facts, amount: numberOrZero(e.target.value) })}
                  className="input h-9 text-sm w-full"
                />
              </Field>
              <Field label="Currency">
                <select
                  value={facts.currency ?? c.valueCurrency ?? contractCcy}
                  onChange={(e) =>
                    onChange({ ...facts, currency: e.target.value as CurrencyCode })
                  }
                  className="input h-9 text-sm w-full"
                >
                  {supportedCcys.map((cc) => (
                    <option key={cc} value={cc}>
                      {cc}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Allocation basis">
                <select
                  value={facts.allocationBasis ?? "Man-days"}
                  onChange={(e) =>
                    onChange({
                      ...facts,
                      allocationBasis: e.target.value as ComponentFacts["allocationBasis"],
                    })
                  }
                  className="input h-9 text-sm w-full"
                >
                  <option>Man-days</option>
                  <option>Percentage</option>
                  <option>Even split</option>
                </select>
              </Field>
              <Field label="Employee count">
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={facts.employeeCount ?? 1}
                  onChange={(e) =>
                    onChange({ ...facts, employeeCount: numberOrZero(e.target.value) })
                  }
                  className="input h-9 text-sm w-full"
                />
              </Field>
            </div>
          </>
        )}

        {c?.valueShape === "markup" && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Source receipt amount">
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={facts.sourceAmount ?? 0}
                  onChange={(e) =>
                    onChange({ ...facts, sourceAmount: numberOrZero(e.target.value) })
                  }
                  className="input h-9 text-sm w-full"
                />
              </Field>
              <Field label="Source currency">
                <select
                  value={facts.sourceCurrency ?? contractCcy}
                  onChange={(e) =>
                    onChange({ ...facts, sourceCurrency: e.target.value as CurrencyCode })
                  }
                  className="input h-9 text-sm w-full"
                >
                  {supportedCcys.map((cc) => (
                    <option key={cc} value={cc}>
                      {cc}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Markup (%)">
              <input
                type="number"
                min={0}
                step={0.5}
                value={facts.amount ?? c.markupPercent ?? 0}
                onChange={(e) => onChange({ ...facts, amount: numberOrZero(e.target.value) })}
                className="input h-9 text-sm w-full"
              />
            </Field>
          </>
        )}

        {c?.valueShape === "rate" && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Rate">
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={facts.amount ?? c.valueAmount ?? 0}
                  onChange={(e) => onChange({ ...facts, amount: numberOrZero(e.target.value) })}
                  className="input h-9 text-sm w-full"
                />
              </Field>
              <Field label="Currency">
                <select
                  value={facts.currency ?? c.valueCurrency ?? contractCcy}
                  onChange={(e) =>
                    onChange({ ...facts, currency: e.target.value as CurrencyCode })
                  }
                  className="input h-9 text-sm w-full"
                >
                  {supportedCcys.map((cc) => (
                    <option key={cc} value={cc}>
                      {cc}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Hours">
              <input
                type="number"
                min={0}
                step={0.5}
                value={facts.hours ?? 0}
                onChange={(e) => onChange({ ...facts, hours: numberOrZero(e.target.value) })}
                className="input h-9 text-sm w-full"
              />
            </Field>
          </>
        )}
      </div>
    </Card>
  );
}

// =============================================================================
// Job role — output
// =============================================================================

function ServiceOutput({
  contract,
  result,
}: {
  contract: ContractRecord;
  result: ServiceResolution;
}) {
  return (
    <>
      <ContextCard contract={contract} />

      <Card
        title={
          <span className="inline-flex items-center gap-2">
            <Layers3 size={16} className="text-brand-700" />
            Job role &amp; rate source
          </span>
        }
      >
        {result.notice ? (
          <Notice tone="amber" text={result.notice} />
        ) : (
          <div className="space-y-2 text-sm">
            <KV k="Job role" v={result.serviceLine?.name ?? "—"} />
            <div className="flex items-start gap-3">
              <div className="text-xs text-slate-500 min-w-[140px]">Selected variants</div>
              <div className="flex-1">
                {result.variantChips.length === 0 ? (
                  <span className="text-[11px] text-slate-400 italic">No variants apply</span>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {result.variantChips.map((c, i) => (
                      <Badge key={i} tone="brand">
                        <Tags size={10} className="mr-1" />
                        {c}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {result.rateRow ? (
              <>
                <KV
                  k="Base rate row"
                  v={`${formatMoney(result.rateRow.rate, result.effectiveCurrency)} / ${result.rateRow.basis}`}
                />
                {result.schedule && (
                  <KV
                    k="Schedule"
                    v={`${result.schedule.scheduleName} (${result.schedule.expectedHours} expected hrs)`}
                  />
                )}
              </>
            ) : (
              <Notice tone="amber" text="No matching rate row for this combination. Configure one in Customer Rate Matrix." />
            )}
          </div>
        )}
      </Card>

      <Card
        title={
          <span className="inline-flex items-center gap-2">
            <Clock size={16} className="text-brand-700" />
            Standard Hours
          </span>
        }
      >
        {result.standardHoursRule ? (
          <div className="space-y-1.5 text-sm">
            <div className="font-medium text-slate-800">{result.standardHoursRule.name}</div>
            <div className="text-[12px] text-slate-600">
              {result.standardHoursRule.standardHours} hours {result.standardHoursRule.period.toLowerCase()}
            </div>
            {result.standardHoursRule.exclusions && result.standardHoursRule.exclusions.length > 0 && (
              <div className="text-[11px] text-slate-500">
                Excludes: {result.standardHoursRule.exclusions.join(", ").toLowerCase()}
              </div>
            )}
          </div>
        ) : (
          <div className="text-sm text-slate-500 italic">
            No Standard Hours rule applies to this job role / context.
          </div>
        )}
      </Card>

      <Card
        title={
          <span className="inline-flex items-center gap-2">
            <Sigma size={16} className="text-brand-700" />
            Time Pay Tier breakdown
          </span>
        }
        description="Hours classified per matched tier, with subtotals."
      >
        {result.tierBuckets.length === 0 ? (
          <div className="text-sm text-slate-500 italic">
            No tier rows matched. Output falls back to base rate × hours.
          </div>
        ) : (
          <div className="space-y-3">
            {result.tierBuckets.map((b, i) => (
              <div key={i} className="rounded-md border border-slate-200">
                <div className="px-3 py-2 bg-slate-50 border-b border-slate-200">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {b.label}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">{b.note}</div>
                </div>
                <table className="min-w-full">
                  <thead>
                    <tr>
                      <th className="table-th">Tier</th>
                      <th className="table-th">Category</th>
                      <th className="table-th">Hours</th>
                      <th className="table-th">Multiplier</th>
                      <th className="table-th">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {b.lines.map((l, j) => (
                      <tr key={j} className="row-hover">
                        <td className="table-td">{l.tierLabel}</td>
                        <td className="table-td">{l.category}</td>
                        <td className="table-td font-mono">{l.hours.toFixed(2)}</td>
                        <td className="table-td font-mono">{l.multiplier.toFixed(2)}x</td>
                        <td className="table-td font-mono">
                          {formatMoney(l.subtotal, result.effectiveCurrency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}
      </Card>

      {result.workConditionEffect && (
        <Card
          title={
            <span className="inline-flex items-center gap-2">
              <HardHat size={16} className="text-violet-700" />
              Work condition
            </span>
          }
        >
          <div className="space-y-1.5 text-sm">
            <KV k="Condition" v={result.workConditionEffect.name} />
            <KV k="Pricing behaviour" v={result.workConditionEffect.pricingBehavior} />
            <KV
              k="Effect"
              v={`${formatMoney(result.workConditionEffect.amount, result.effectiveCurrency)} ${
                result.workConditionEffect.amount >= 0 ? "(applied)" : ""
              }`}
            />
            {result.workConditionEffect.note && (
              <div className="text-[11px] text-slate-500 italic">{result.workConditionEffect.note}</div>
            )}
          </div>
        </Card>
      )}

      <Card
        title={
          <span className="inline-flex items-center gap-2">
            <ShieldCheck size={16} className="text-emerald-700" />
            Limit checks
          </span>
        }
      >
        {result.limitChecks.length === 0 ? (
          <div className="text-sm text-slate-500 italic">No limits configured for this job role / context.</div>
        ) : (
          <ul className="space-y-2">
            {result.limitChecks.map((l, i) => (
              <li
                key={i}
                className="flex items-start justify-between gap-3 rounded-md border border-slate-200 px-3 py-2"
              >
                <div>
                  <div className="text-sm font-medium text-slate-800">{l.label}</div>
                  {l.note && <div className="text-[12px] text-slate-500 mt-0.5">{l.note}</div>}
                </div>
                <Badge
                  tone={
                    l.status === "OK"
                      ? "green"
                      : l.status === "Block"
                      ? "red"
                      : l.status === "Review"
                      ? "amber"
                      : "slate"
                  }
                >
                  {l.status}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <CurrencyCard contract={contract} fx={result.fx} />

      <FinalCard
        category={result.finalCategory}
        billable={formatMoney(result.billableAmount, result.effectiveCurrency)}
        held={
          result.heldAmount > 0
            ? formatMoney(result.heldAmount, result.effectiveCurrency)
            : undefined
        }
        flags={result.reviewFlags}
      />
    </>
  );
}

// =============================================================================
// Component — output
// =============================================================================

function ComponentOutput({
  contract,
  result,
}: {
  contract: ContractRecord;
  result: ComponentResolution;
}) {
  return (
    <>
      <ContextCard contract={contract} />

      <Card
        title={
          <span className="inline-flex items-center gap-2">
            <Boxes size={16} className="text-violet-700" />
            Component
          </span>
        }
      >
        {!result.component ? (
          <Notice tone="amber" text="Select a component to test." />
        ) : (
          <div className="space-y-1.5 text-sm">
            <KV k="Name" v={result.component.componentName} />
            <KV k="Class" v={result.component.className} />
            <KV k="Entry" v={result.component.entry} />
            <KV k="Value" v={result.component.value} />
          </div>
        )}
      </Card>

      <Card
        title={
          <span className="inline-flex items-center gap-2">
            <Sigma size={16} className="text-brand-700" />
            Calculation steps
          </span>
        }
      >
        {result.steps.length === 0 ? (
          <div className="text-sm text-slate-500 italic">No calculation steps.</div>
        ) : (
          <ol className="relative border-l-2 border-slate-200 pl-5 space-y-3">
            {result.steps.map((s, i) => (
              <li key={i} className="relative">
                <span className="absolute -left-[27px] top-1 w-4 h-4 rounded-full bg-brand-700 border-2 border-white shadow" />
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  {s.label}
                </div>
                <div className="text-sm text-slate-800">{s.value}</div>
                {s.note && <div className="text-[11px] text-slate-500 italic mt-0.5">{s.note}</div>}
              </li>
            ))}
          </ol>
        )}
      </Card>

      <CurrencyCard contract={contract} fx={result.fx} />

      <FinalCard
        category={result.finalCategory}
        billable={result.finalAmount}
        flags={result.reviewFlags}
      />
    </>
  );
}

// =============================================================================
// Shared output cards
// =============================================================================

function ContextCard({ contract }: { contract: ContractRecord }) {
  const cust = CUSTOMERS.find((c) => c.id === contract.identity.customerId);
  const version = contract.versions.find((v) => v.id === contract.currentVersionId);
  const roe = contract.identity.roeSetup;

  return (
    <Card
      title={
        <span className="inline-flex items-center gap-2">
          <FileText size={16} className="text-brand-700" />
          Contract context
        </span>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
        <KV k="Customer" v={cust?.name ?? "—"} icon={<Building2 size={12} />} />
        <KV k="Contract" v={contract.name} />
        <KV k="Version" v={version ? `${version.label} — ${version.meaning}` : "—"} />
        <KV
          k="Contract currency"
          vNode={
            <Badge tone="brand">
              <Coins size={10} className="mr-1" />
              {contract.identity.contractCurrency}
            </Badge>
          }
        />
        <KV
          k="ROE setup"
          vNode={
            <span className="inline-flex items-center gap-1.5">
              <ArrowRightLeft size={12} className="text-slate-400" />
              <span className="text-slate-700">
                {roe.kind === "selected"
                  ? roe.setupName ?? roe.setupId ?? "Selected"
                  : roeKindLabel(roe.kind)}
              </span>
            </span>
          }
        />
      </div>
    </Card>
  );
}

function CurrencyCard({
  contract,
  fx,
}: {
  contract: ContractRecord;
  fx: FxOutcome | null;
}) {
  const contractCcy = contract.identity.contractCurrency;
  return (
    <Card
      title={
        <span className="inline-flex items-center gap-2">
          <Coins size={16} className="text-brand-700" />
          Currency
        </span>
      }
    >
      <div className="space-y-1.5 text-sm">
        <KV k="Contract currency" v={contractCcy} />
        <KV k="Effective currency" v={fx ? fx.effectiveCurrency : contractCcy} />
        {fx?.conversion && (
          <>
            <KV
              k="Conversion required"
              vNode={
                <Badge tone="amber">
                  {fx.conversion.from} → {fx.conversion.to}
                </Badge>
              }
            />
            <KV k="ROE setup used" v={fx.conversion.setupName} />
            <KV
              k="Rate"
              v={`${fx.conversion.rate.toLocaleString()} ${fx.conversion.from} = 1 ${fx.conversion.to}`}
            />
            <KV
              k="Source amount"
              v={formatMoney(fx.conversion.sourceAmount, fx.conversion.from)}
            />
            <KV
              k="Converted amount"
              v={formatMoney(fx.conversion.convertedAmount, fx.conversion.to)}
            />
          </>
        )}
        {fx && !fx.conversion && fx.effectiveCurrency === contractCcy && (
          <div className="text-[11px] text-slate-500 italic">
            No conversion required for this test.
          </div>
        )}
        {fx && !fx.conversion && fx.placeholderNote && (
          <div className="mt-2 rounded-md bg-sky-50 border border-sky-200 px-2.5 py-1.5 text-[11px] text-sky-900 inline-flex items-start gap-1.5">
            <ArrowRightLeft size={12} className="text-sky-700 mt-0.5 shrink-0" />
            <span>{fx.placeholderNote}</span>
          </div>
        )}
      </div>
    </Card>
  );
}

function FinalCard({
  category,
  billable,
  held,
  flags,
}: {
  category: string;
  billable: string;
  held?: string;
  flags: ReviewFlagOut[];
}) {
  return (
    <Card
      title={
        <span className="inline-flex items-center gap-2">
          <CheckCircle2 size={16} className="text-emerald-700" />
          Final output
        </span>
      }
    >
      <div className="space-y-2">
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3">
          <div className="label text-emerald-700">Invoice category</div>
          <div className="text-sm font-semibold text-emerald-900 mt-1">{category}</div>
        </div>
        <div className="rounded-lg bg-brand-50 border border-brand-200 p-3">
          <div className="label text-brand-700">Billable</div>
          <div className="text-base font-semibold text-brand-900 mt-1">{billable}</div>
        </div>
        {held && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-3">
            <div className="label text-amber-700">Held / blocked</div>
            <div className="text-base font-semibold text-amber-900 mt-1">{held}</div>
          </div>
        )}
        {flags.length > 0 && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-3">
            <div className="text-xs font-semibold text-amber-800 inline-flex items-center gap-1">
              <AlertTriangle size={12} />
              Review flags
            </div>
            <ul className="mt-1 space-y-1 text-sm text-amber-900">
              {flags.map((f, i) => (
                <li key={i}>{f.label}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  );
}

// =============================================================================
// Small primitives
// =============================================================================

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="label mb-1">{label}</div>
      {children}
    </div>
  );
}

function KV({
  k,
  v,
  vNode,
  icon,
}: {
  k: string;
  v?: string;
  vNode?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="text-xs text-slate-500 min-w-[140px] inline-flex items-center gap-1">
        {icon}
        {k}
      </div>
      <div className="flex-1 text-slate-800">{vNode ?? v ?? "—"}</div>
    </div>
  );
}

function Notice({ tone, text }: { tone: "amber" | "slate"; text: string }) {
  const cls =
    tone === "amber"
      ? "bg-amber-50 border-amber-200 text-amber-900"
      : "bg-slate-50 border-slate-200 text-slate-700";
  return (
    <div className={`rounded-md border px-3 py-2 text-xs ${cls}`}>{text}</div>
  );
}

// =============================================================================
// Resolver — job role
// =============================================================================

interface TierLine {
  tierLabel: string;
  category: string;
  hours: number;
  multiplier: number;
  subtotal: number;
}

interface TierBucket {
  label: string;
  note: string;
  lines: TierLine[];
}

interface FxOutcome {
  effectiveCurrency: CurrencyCode;
  /** Human-readable note when conversion is deferred (OANDA, Odoo, default). */
  placeholderNote?: string;
  conversion: null | {
    from: CurrencyCode;
    to: CurrencyCode;
    rate: number;
    setupName: string;
    sourceAmount: number;
    convertedAmount: number;
  };
}

interface ReviewFlagOut {
  label: string;
}

interface ServiceResolution {
  serviceLine?: ServiceLine;
  rateRow?: RateRow;
  variantChips: string[];
  schedule?: ReturnType<ContractRecord["schedules"]["find"]>;
  standardHoursRule?: StandardWorkingHoursRule;
  tierBuckets: TierBucket[];
  workConditionEffect: null | {
    name: string;
    pricingBehavior: string;
    amount: number;
    note?: string;
  };
  limitChecks: { label: string; status: "OK" | "Block" | "Review" | "N/A"; note?: string }[];
  fx: FxOutcome | null;
  effectiveCurrency: CurrencyCode;
  billableAmount: number;
  heldAmount: number;
  finalCategory: string;
  reviewFlags: ReviewFlagOut[];
  notice?: string;
}

function resolveServiceLine(
  contract: ContractRecord,
  facts: ServiceFacts
): ServiceResolution {
  const contractCcy = contract.identity.contractCurrency;
  const sl = contract.serviceLines.find((s) => s.id === facts.serviceLineId);

  if (!sl) {
    return emptyServiceResolution(contractCcy, "Select a job role to begin.");
  }

  // Match rate row
  const chips = (sl.appliedVariantDimensions ?? [])
    .map((dimId) => ({
      dimensionId: dimId,
      optionId: facts.variantSelections[dimId],
    }))
    .filter((c) => c.optionId);

  const rateRow = contract.rateRows.find((r) => {
    if (r.serviceLineId !== sl.id) return false;
    if (sl.schedulesApply) {
      if (r.scheduleId !== facts.scheduleId) return false;
    }
    // chip subset equality
    const a = [...chips].sort((x, y) => x.dimensionId.localeCompare(y.dimensionId));
    const b = [...r.variantChips].sort((x, y) =>
      x.dimensionId.localeCompare(y.dimensionId)
    );
    if (a.length !== b.length) return false;
    return a.every((c, i) => b[i].dimensionId === c.dimensionId && String(b[i].optionId) === c.optionId);
  });

  const variantChipLabels = chips
    .map((c) => {
      const dim = contract.jobVariantDimensions.find((d) => d.id === c.dimensionId);
      const opt = dim?.options.find((o) => o.id === c.optionId);
      return dim && opt ? `${dim.name}: ${opt.label}` : null;
    })
    .filter((s): s is string => Boolean(s));

  const schedule = facts.scheduleId
    ? contract.schedules.find((s) => s.id === facts.scheduleId)
    : undefined;

  // Currency
  const slCurrency = sl.currencyBehavior === "override" && sl.currency ? sl.currency : undefined;
  const rowCurrency = rateRow?.currency;
  const effectiveCurrency: CurrencyCode = slCurrency ?? rowCurrency ?? contractCcy;
  const fx = resolveFx(contract, effectiveCurrency, rateRow?.rate ?? 0);

  // Standard Hours
  const swh = contract.standardWorkingHours.find((r) =>
    r.appliesToServiceLineIds.includes(sl.id)
  );

  // Bucket hours by day/event set
  const baseRate = rateRow?.rate ?? 0;
  const tierBuckets: TierBucket[] = [];
  const reviewFlags: ReviewFlagOut[] = [];

  const directDayTierSet = ["Trinidad public holidays", "Sunday", "Saturday", "Guyana public holidays"];

  if (!sl.timeRulesApply || contract.rateTiers.length === 0) {
    // No tier walk — flat treatment
    if (baseRate > 0 && (facts.totalHours > 0 || schedule)) {
      const hrs = facts.totalHours || schedule?.expectedHours || 0;
      tierBuckets.push({
        label: "Flat treatment",
        note:
          rateRow?.basis === "Per day" || rateRow?.basis === "Per month"
            ? `Schedule-linked ${rateRow.basis.toLowerCase()} rate applied.`
            : `Base rate × hours (no tier rules for this job role).`,
        lines: [
          {
            tierLabel: "Base",
            category: "Base",
            hours: hrs,
            multiplier: 1,
            subtotal: rateRow?.basis === "Per day" || rateRow?.basis === "Per month" ? baseRate : hrs * baseRate,
          },
        ],
      });
    }
  } else {
    // Decide which tier set(s) to use
    const useDirectSet = directDayTierSet.includes(facts.timeDaySet);
    const holidayBucketHours = facts.holidayHours;
    const remainingHours = Math.max(0, facts.totalHours - holidayBucketHours);

    if (useDirectSet) {
      // All hours go through the per-day tiers for that set
      const dayTiers = sortTiers(
        contract.rateTiers.filter((t) => t.timeDaySet === facts.timeDaySet)
      );
      if (dayTiers.length === 0) {
        reviewFlags.push({
          label: `No tiers configured for "${facts.timeDaySet}" — treating as base.`,
        });
        tierBuckets.push(flatBucket(facts.timeDaySet, facts.totalHours, baseRate));
      } else {
        tierBuckets.push(walkTierLadder(facts.timeDaySet, facts.totalHours, dayTiers, baseRate));
      }
    } else {
      // Mixed bucket: holidayHours -> holiday tiers (if available); remaining -> SWH tiers
      if (holidayBucketHours > 0) {
        const holidayTierSet =
          facts.timeDaySet === "Sunday"
            ? "Sunday"
            : facts.timeDaySet === "Saturday"
            ? "Saturday"
            : "Trinidad public holidays";
        const holidayTiers = sortTiers(
          contract.rateTiers.filter((t) => t.timeDaySet === holidayTierSet)
        );
        if (holidayTiers.length === 0) {
          reviewFlags.push({
            label: `Holiday hours specified but no "${holidayTierSet}" tiers configured.`,
          });
        } else {
          tierBuckets.push(
            walkTierLadder(
              `Holiday hours (${holidayTierSet})`,
              holidayBucketHours,
              holidayTiers,
              baseRate
            )
          );
        }
      }
      if (remainingHours > 0) {
        const weeklyTiers = swh
          ? sortTiers(
              contract.rateTiers.filter((t) => t.basedOnStandardHoursId === swh.id)
            )
          : [];
        if (weeklyTiers.length === 0) {
          tierBuckets.push(flatBucket("Standard hours", remainingHours, baseRate));
        } else {
          tierBuckets.push(
            walkTierLadder(
              `Non-holiday hours · ${swh?.name ?? "Standard hours"}`,
              remainingHours,
              weeklyTiers,
              baseRate
            )
          );
        }
      }
    }
  }

  // Work condition
  const workCondition = facts.workConditionId
    ? contract.workConditions.find((wc) => wc.id === facts.workConditionId)
    : undefined;
  const wcEffect = workCondition ? computeWorkConditionEffect(workCondition, facts.totalHours) : null;

  // Limit checks
  const limitChecks = computeLimitChecks(contract, sl, facts, workCondition);

  // Sum bucket subtotals
  let bucketTotal = tierBuckets.reduce(
    (acc, b) => acc + b.lines.reduce((s, l) => s + l.subtotal, 0),
    0
  );
  if (wcEffect) bucketTotal += wcEffect.amount;

  // Handle hard caps that reduce billable
  let heldAmount = 0;
  const cap = limitChecks.find((l) => l.status === "Block" || l.status === "Review");
  if (cap && cap.note && sl.limitsApply) {
    // Approximate held amount: any hours beyond the limit at base rate
    const limit = contract.limits.find((l) =>
      [l.appliesTo, "Contract-wide"].some((target) =>
        target.includes(sl.name)
      )
    ) ?? contract.limits.find((l) => l.attachTarget === "Job role");
    if (limit) {
      const excessHours = Math.max(0, facts.totalHours - limit.maxQuantity);
      if (excessHours > 0) {
        heldAmount = excessHours * baseRate;
        bucketTotal = Math.max(0, bucketTotal - heldAmount);
        reviewFlags.push({
          label: `${excessHours.toFixed(2)} ${limit.unit.toLowerCase()} held pending exception approval.`,
        });
      }
    }
  }

  // Build final category summary
  const finalCategory = buildCategorySummary(tierBuckets, wcEffect);

  return {
    serviceLine: sl,
    rateRow,
    variantChips: variantChipLabels,
    schedule,
    standardHoursRule: swh,
    tierBuckets,
    workConditionEffect: wcEffect,
    limitChecks,
    fx,
    effectiveCurrency,
    billableAmount: bucketTotal,
    heldAmount,
    finalCategory,
    reviewFlags,
  };
}

function emptyServiceResolution(ccy: CurrencyCode, notice: string): ServiceResolution {
  return {
    variantChips: [],
    tierBuckets: [],
    workConditionEffect: null,
    limitChecks: [],
    fx: { effectiveCurrency: ccy, conversion: null },
    effectiveCurrency: ccy,
    billableAmount: 0,
    heldAmount: 0,
    finalCategory: "—",
    reviewFlags: [],
    notice,
  };
}

function sortTiers(tiers: RateTier[]): RateTier[] {
  return [...tiers].sort((a, b) => a.fromInclusive - b.fromInclusive);
}

function walkTierLadder(
  label: string,
  hours: number,
  tiers: RateTier[],
  baseRate: number
): TierBucket {
  const lines: TierLine[] = [];
  let remaining = hours;
  let cursor = 0;

  for (const t of tiers) {
    if (remaining <= 0) break;
    const tierStart = t.fromInclusive;
    const tierEnd = t.toExclusive ?? Infinity;
    if (cursor < tierStart) {
      // jump forward to tier start (shouldn't happen with contiguous ladder)
      cursor = tierStart;
    }
    const tierCapacity = tierEnd - cursor;
    const take = Math.max(0, Math.min(remaining, tierCapacity));
    if (take > 0) {
      lines.push({
        tierLabel: t.rangeLabel,
        category: t.category,
        hours: take,
        multiplier: t.multiplier,
        subtotal: take * t.multiplier * baseRate,
      });
      remaining -= take;
      cursor += take;
    }
  }
  if (remaining > 0) {
    // No further tier — apply at base (1.0x)
    lines.push({
      tierLabel: "Beyond configured tiers",
      category: "Unmapped",
      hours: remaining,
      multiplier: 1,
      subtotal: remaining * baseRate,
    });
  }
  return { label, note: `${hours.toFixed(2)} hrs distributed across the tier ladder.`, lines };
}

function flatBucket(label: string, hours: number, baseRate: number): TierBucket {
  return {
    label,
    note: "No tier rules matched — applied at base rate (1.0x).",
    lines: [
      { tierLabel: "Base", category: "Base", hours, multiplier: 1, subtotal: hours * baseRate },
    ],
  };
}

function computeWorkConditionEffect(
  wc: ContractRecord["workConditions"][number],
  hours: number
) {
  // Best-effort: parse additive USD bands, otherwise return descriptive note
  let amount = 0;
  const notes: string[] = [];
  let cursor = 0;
  let remaining = hours;
  for (const band of wc.bands) {
    if (remaining <= 0) break;
    const match = /Additive\s+(?:USD|GYD|TTD)?\s*([\d.]+)/i.exec(band.pricingValue);
    if (!match) {
      notes.push(`${band.rangeLabel}: ${band.pricingValue}`);
      continue;
    }
    const perHour = parseFloat(match[1]);
    const rangeMatch = /First\s+(\d+)|Hours\s+(\d+)\D+(\d+)/i.exec(band.rangeLabel);
    let capacity = remaining;
    if (rangeMatch) {
      if (rangeMatch[1]) capacity = parseInt(rangeMatch[1], 10) - cursor;
      else if (rangeMatch[2] && rangeMatch[3]) {
        capacity = parseInt(rangeMatch[3], 10) - Math.max(cursor, parseInt(rangeMatch[2], 10));
      }
    }
    const take = Math.max(0, Math.min(remaining, capacity));
    amount += take * perHour;
    notes.push(`${band.rangeLabel}: ${take.toFixed(2)} × ${perHour.toFixed(2)} = ${(take * perHour).toFixed(2)}`);
    remaining -= take;
    cursor += take;
  }
  return {
    name: wc.name,
    pricingBehavior: wc.pricingBehavior,
    amount,
    note: notes.join(" · "),
  };
}

function computeLimitChecks(
  contract: ContractRecord,
  sl: ServiceLine,
  facts: ServiceFacts,
  wc?: ContractRecord["workConditions"][number]
) {
  const out: { label: string; status: "OK" | "Block" | "Review" | "N/A"; note?: string }[] = [];

  if (sl.limitsApply || contract.limits.some((l) => l.attachTarget === "Contract-wide rule")) {
    for (const l of contract.limits) {
      const appliesToSl =
        l.attachTarget === "Job role" && l.appliesTo.includes(sl.name);
      const isContractWide = l.attachTarget === "Contract-wide rule";
      if (!appliesToSl && !isContractWide) continue;

      const input = facts.totalHours;
      const exceeds = input > l.maxQuantity;
      const status: "OK" | "Block" | "Review" = exceeds
        ? l.overrideAllowed
          ? "Review"
          : "Block"
        : "OK";

      out.push({
        label: `${l.period} cap: ${l.maxQuantity} ${l.unit}`,
        status,
        note: exceeds
          ? `Input ${input} ${l.unit.toLowerCase()} exceeds by ${(input - l.maxQuantity).toFixed(2)}. ${l.ifExceeded}`
          : `Input ${input} ${l.unit.toLowerCase()} within bound.`,
      });
    }
  }

  if (wc?.limit) {
    const limitMatch = /max\s+(\d+)/i.exec(wc.limit);
    if (limitMatch) {
      const maxHrs = parseInt(limitMatch[1], 10);
      const exceeds = facts.totalHours > maxHrs;
      out.push({
        label: `${wc.name}: ${wc.limit}`,
        status: exceeds ? "Block" : "OK",
        note: exceeds
          ? `Input ${facts.totalHours} hrs exceeds by ${(facts.totalHours - maxHrs).toFixed(2)}.`
          : `Within bound.`,
      });
    }
  }

  if (out.length === 0) {
    out.push({ label: "No limits configured for this job role / context.", status: "N/A" });
  }
  return out;
}

function buildCategorySummary(buckets: TierBucket[], wc: ReturnType<typeof computeWorkConditionEffect> | null): string {
  if (buckets.length === 0) return wc ? `${wc.name} only` : "—";
  const parts = buckets.flatMap((b) =>
    b.lines
      .filter((l) => l.hours > 0)
      .map((l) => `${l.hours.toFixed(2)} hrs ${l.category} ${l.multiplier.toFixed(1)}x`)
  );
  if (wc && wc.amount !== 0) parts.push(`${wc.name} ${wc.pricingBehavior.toLowerCase()}`);
  return parts.join(" + ") || "—";
}

// =============================================================================
// Resolver — component
// =============================================================================

interface ComponentResolution {
  component?: ContractComponentConfig;
  steps: { label: string; value: string; note?: string }[];
  fx: FxOutcome | null;
  finalCategory: string;
  finalAmount: string;
  reviewFlags: ReviewFlagOut[];
}

function resolveComponent(
  contract: ContractRecord,
  facts: ComponentFacts
): ComponentResolution {
  const contractCcy = contract.identity.contractCurrency;
  const c = contract.components.find((x) => x.id === facts.componentId);

  if (!c) {
    return {
      steps: [],
      fx: { effectiveCurrency: contractCcy, conversion: null },
      finalCategory: "—",
      finalAmount: "—",
      reviewFlags: [],
    };
  }

  switch (c.valueShape) {
    case "fixed": {
      const amount = facts.amount ?? c.valueAmount ?? 0;
      const ccy = (facts.currency ?? c.valueCurrency ?? contractCcy) as CurrencyCode;
      const qty = facts.quantity ?? 1;
      const total = amount * qty;
      const fx = resolveFx(contract, ccy, total);
      const display = fx?.conversion ? fx.conversion.convertedAmount : total;
      const displayCcy = fx?.conversion ? fx.conversion.to : ccy;
      return {
        component: c,
        steps: [
          { label: "Identify component", value: `${c.componentName} (fixed amount)` },
          { label: "Amount × quantity", value: `${formatMoney(amount, ccy)} × ${qty} = ${formatMoney(total, ccy)}` },
          ...(fx?.conversion
            ? [
                {
                  label: "Convert to contract currency",
                  value: `${formatMoney(total, ccy)} → ${formatMoney(
                    fx.conversion.convertedAmount,
                    fx.conversion.to
                  )}`,
                  note: `${fx.conversion.setupName} · ${fx.conversion.rate} ${ccy} = 1 ${fx.conversion.to}`,
                },
              ]
            : []),
          { label: "Routing", value: `${c.entry} → downstream module` },
        ],
        fx,
        finalCategory: c.componentName,
        finalAmount: formatMoney(display, displayCcy),
        reviewFlags: [],
      };
    }
    case "rate": {
      const rate = facts.amount ?? c.valueAmount ?? 0;
      const ccy = (facts.currency ?? c.valueCurrency ?? contractCcy) as CurrencyCode;
      const hrs = facts.hours ?? 0;
      const total = rate * hrs;
      const fx = resolveFx(contract, ccy, total);
      const display = fx?.conversion ? fx.conversion.convertedAmount : total;
      const displayCcy = fx?.conversion ? fx.conversion.to : ccy;
      return {
        component: c,
        steps: [
          { label: "Identify component", value: `${c.componentName} (rate / hour)` },
          { label: "Rate × hours", value: `${formatMoney(rate, ccy)} × ${hrs} = ${formatMoney(total, ccy)}` },
          ...(fx?.conversion
            ? [
                {
                  label: "Convert to contract currency",
                  value: `${formatMoney(total, ccy)} → ${formatMoney(
                    fx.conversion.convertedAmount,
                    fx.conversion.to
                  )}`,
                  note: `${fx.conversion.setupName} · ${fx.conversion.rate} ${ccy} = 1 ${fx.conversion.to}`,
                },
              ]
            : []),
          { label: "Application", value: c.entry },
        ],
        fx,
        finalCategory: c.componentName,
        finalAmount: formatMoney(display, displayCcy),
        reviewFlags: [],
      };
    }
    case "pool": {
      const pool = facts.amount ?? c.valueAmount ?? 0;
      const ccy = (facts.currency ?? c.valueCurrency ?? contractCcy) as CurrencyCode;
      const basis = facts.allocationBasis ?? "Man-days";
      const employees = Math.max(1, facts.employeeCount ?? 1);
      const fx = resolveFx(contract, ccy, pool);
      const display = fx?.conversion ? fx.conversion.convertedAmount : pool;
      const displayCcy = fx?.conversion ? fx.conversion.to : ccy;
      const perEmployee = pool / employees;
      return {
        component: c,
        steps: [
          { label: "Identify pool", value: `${c.componentName} — ${formatMoney(pool, ccy)} pool` },
          { label: "Allocation basis", value: basis },
          {
            label: "Per-employee share (illustrative)",
            value: `${formatMoney(perEmployee, ccy)} across ${employees} employees`,
            note:
              basis === "Even split"
                ? "Even split shown; man-days / percentage allocations are computed downstream."
                : "Even-share illustration; actual man-days / percentage allocations resolved by the Bonus Allocation workflow.",
          },
          ...(fx?.conversion
            ? [
                {
                  label: "Convert pool to contract currency",
                  value: `${formatMoney(pool, ccy)} → ${formatMoney(
                    fx.conversion.convertedAmount,
                    fx.conversion.to
                  )}`,
                  note: `${fx.conversion.setupName} · ${fx.conversion.rate} ${ccy} = 1 ${fx.conversion.to}`,
                },
              ]
            : []),
          { label: "Routing", value: `${c.entry} → Bonus Allocation workflow` },
        ],
        fx,
        finalCategory: `${c.componentName} (pool allocation)`,
        finalAmount: `${formatMoney(display, displayCcy)} distributed`,
        reviewFlags: [],
      };
    }
    case "markup": {
      const markupPct = facts.amount ?? c.markupPercent ?? 0;
      const srcAmt = facts.sourceAmount ?? 0;
      const srcCcy = (facts.sourceCurrency ?? contractCcy) as CurrencyCode;
      // Convert receipt to contract currency first
      const fx = resolveFx(contract, srcCcy, srcAmt);
      const convertedSrc = fx?.conversion ? fx.conversion.convertedAmount : srcAmt;
      const targetCcy: CurrencyCode = fx?.conversion ? fx.conversion.to : srcCcy;
      const markupAmt = convertedSrc * (markupPct / 100);
      const total = convertedSrc + markupAmt;
      return {
        component: c,
        steps: [
          { label: "Identify component", value: `${c.componentName} (markup ${markupPct}%)` },
          {
            label: "Source receipt",
            value: `${formatMoney(srcAmt, srcCcy)} (${srcCcy})`,
          },
          ...(fx?.conversion
            ? [
                {
                  label: "Convert receipt to contract currency",
                  value: `${formatMoney(srcAmt, srcCcy)} → ${formatMoney(
                    convertedSrc,
                    targetCcy
                  )}`,
                  note: `${fx.conversion.setupName} · ${fx.conversion.rate} ${srcCcy} = 1 ${targetCcy}`,
                },
              ]
            : srcCcy !== contractCcy && fx?.placeholderNote
            ? [
                {
                  label: "Conversion (deferred)",
                  value: fx.placeholderNote,
                },
              ]
            : [
                {
                  label: "Conversion",
                  value: "No conversion required — source currency matches contract currency.",
                },
              ]),
          {
            label: "Apply markup",
            value: `${formatMoney(convertedSrc, targetCcy)} × ${markupPct}% = ${formatMoney(markupAmt, targetCcy)}`,
          },
          {
            label: "Final invoice amount",
            value: `${formatMoney(convertedSrc, targetCcy)} + ${formatMoney(markupAmt, targetCcy)} = ${formatMoney(total, targetCcy)}`,
          },
        ],
        fx,
        finalCategory: `${c.componentName} reimbursable + markup`,
        finalAmount: formatMoney(total, targetCcy),
        reviewFlags: [],
      };
    }
    default:
      return {
        component: c,
        steps: [
          {
            label: "Note",
            value:
              "This component has no structured value shape. Configure valueShape, valueAmount, and valueCurrency in Components to test it interactively.",
          },
        ],
        fx: { effectiveCurrency: contractCcy, conversion: null },
        finalCategory: c.componentName,
        finalAmount: c.value,
        reviewFlags: [{ label: "Component lacks structured value shape — display only." }],
      };
  }
}

// =============================================================================
// FX helper
// =============================================================================

function resolveFx(
  contract: ContractRecord,
  effectiveCcy: CurrencyCode,
  amount: number
): FxOutcome {
  const contractCcy = contract.identity.contractCurrency;
  if (effectiveCcy === contractCcy) {
    return { effectiveCurrency: effectiveCcy, conversion: null };
  }
  const roe = contract.identity.roeSetup;
  if (roe.kind === "selected" && roe.conversionMap) {
    const units = roe.conversionMap[effectiveCcy];
    if (typeof units === "number" && units > 0) {
      return {
        effectiveCurrency: contractCcy,
        conversion: {
          from: effectiveCcy,
          to: contractCcy,
          rate: units,
          setupName: roe.setupName ?? "Referenced ROE setup",
          sourceAmount: amount,
          convertedAmount: amount / units,
        },
      };
    }
  }
  // Conversion is deferred to downstream — surface a clear placeholder note
  // that matches the contract's ROE setup mode.
  let placeholderNote: string | undefined;
  if (roe.kind === "selected") {
    const id = roe.setupId ?? "";
    if (id.startsWith("oanda")) {
      placeholderNote =
        "ROE module resolves the applicable OANDA rate during downstream processing.";
    } else if (id.startsWith("odoo")) {
      placeholderNote =
        "Source amount and currency passed to Odoo / AP configuration.";
    } else {
      placeholderNote =
        "Referenced ROE setup has no fixed map for this currency — resolved downstream.";
    }
  } else if (roe.kind === "customer-default") {
    placeholderNote = `Conversion handled by ${roe.customerDefaultLabel ?? "customer / accounting default"} downstream.`;
  } else if (roe.kind === "needs-decision") {
    placeholderNote = "ROE setup needs decision — conversion cannot be resolved yet.";
  } else if (roe.kind === "none-required") {
    placeholderNote = `Contract marks no conversion required, but ${effectiveCcy} differs from contract currency. Review ROE setup.`;
  }
  return {
    effectiveCurrency: effectiveCcy,
    conversion: null,
    placeholderNote,
  };
}

// =============================================================================
// Defaults + utilities
// =============================================================================

function initialMode(contract: ContractRecord): Mode {
  if (contract.serviceLines.length === 0 && contract.components.length > 0) return "component";
  return "service";
}

function defaultServiceFacts(contract: ContractRecord): ServiceFacts {
  const first = contract.serviceLines[0];
  if (!first) {
    return {
      serviceLineId: "",
      variantSelections: {},
      totalHours: 0,
      holidayHours: 0,
      period: "Per week",
      timeDaySet: "All days",
    };
  }
  return rebuildForServiceLine(contract, first.id);
}

function rebuildForServiceLine(contract: ContractRecord, slId: string): ServiceFacts {
  const sl = contract.serviceLines.find((s) => s.id === slId);
  const variantSelections: Record<string, string> = {};
  (sl?.appliedVariantDimensions ?? []).forEach((dimId) => {
    const dim = contract.jobVariantDimensions.find((d) => d.id === dimId);
    if (dim && dim.options[0]) variantSelections[dimId] = dim.options[0].id;
  });
  const schedules = sl?.schedulesApply
    ? contract.schedules.filter((s) => s.serviceLineId === sl.id)
    : [];
  return {
    serviceLineId: slId,
    variantSelections,
    scheduleId: schedules[0]?.id,
    totalHours: defaultHoursForSl(sl),
    holidayHours: 0,
    period: "Per week",
    timeDaySet: "All days",
  };
}

function defaultHoursForSl(sl?: ServiceLine): number {
  if (!sl) return 0;
  if (sl.billingModel === "Monthly retainer") return 0;
  if (sl.billingModel === "Daily scheduled") return 10;
  if (sl.billingModel === "Hourly capped") return 8;
  if (sl.billingModel === "Cost plus") return 1;
  return 40;
}

function defaultComponentFacts(contract: ContractRecord): ComponentFacts {
  const first = contract.components[0];
  if (!first) return { componentId: "" };
  return rebuildForComponent(contract, first.id);
}

function rebuildForComponent(contract: ContractRecord, componentId: string): ComponentFacts {
  const c = contract.components.find((x) => x.id === componentId);
  if (!c) return { componentId };
  const contractCcy = contract.identity.contractCurrency;
  switch (c.valueShape) {
    case "fixed":
      return {
        componentId,
        amount: c.valueAmount ?? 0,
        currency: c.valueCurrency ?? contractCcy,
        quantity: 1,
      };
    case "rate":
      return {
        componentId,
        amount: c.valueAmount ?? 0,
        currency: c.valueCurrency ?? contractCcy,
        hours: 8,
      };
    case "pool":
      return {
        componentId,
        amount: c.valueAmount ?? 0,
        currency: c.valueCurrency ?? contractCcy,
        allocationBasis: "Man-days",
        employeeCount: 10,
      };
    case "markup":
      return {
        componentId,
        amount: c.markupPercent ?? 0,
        sourceAmount: 0,
        sourceCurrency: contractCcy,
      };
    default:
      return { componentId };
  }
}

function formatMoney(amount: number | null | undefined, ccy: CurrencyCode): string {
  if (amount == null) return "—";
  const decimals = ccy === "GYD" ? 0 : 2;
  return `${ccy} ${amount.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

function numberOrZero(v: string): number {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

function unique<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

function roeKindLabel(k: ContractRecord["identity"]["roeSetup"]["kind"]): string {
  switch (k) {
    case "none-required":
      return "None required";
    case "customer-default":
      return "Customer / accounting default";
    case "selected":
      return "Selected setup";
    case "needs-decision":
      return "Needs decision";
  }
}

// =============================================================================
// Presets (existing scenarios become quick-fill buttons)
// =============================================================================

interface TesterPreset {
  id: string;
  contractId: string; // contract this preset is meaningful on
  mode: Mode;
  label: string;
  description: string;
  serviceFacts?: ServiceFacts;
  componentFacts?: ComponentFacts;
}

const ALL_PRESETS: TesterPreset[] = [
  // ---- Job role presets ----
  {
    id: "p-val-radio-88-12",
    contractId: "contract-valaris-v249",
    mode: "service",
    label: "Radio Op · 88h, 12 holiday",
    description: "Tenure 13+ months. Mixed holiday/standard week.",
    serviceFacts: {
      serviceLineId: "sl-radio-op",
      variantSelections: { "dim-tenure": "tenure-13" },
      totalHours: 88,
      holidayHours: 12,
      period: "Per week",
      timeDaySet: "All days",
    },
  },
  {
    id: "p-val-radio-88-0",
    contractId: "contract-valaris-v249",
    mode: "service",
    label: "Radio Op · 88h, no holiday",
    description: "Tenure 0–12 months. Standard week to test OT 1 bucket.",
    serviceFacts: {
      serviceLineId: "sl-radio-op",
      variantSelections: { "dim-tenure": "tenure-0-12" },
      totalHours: 88,
      holidayHours: 0,
      period: "Per week",
      timeDaySet: "All days",
    },
  },
  {
    id: "p-val-floor-24",
    contractId: "contract-valaris-v249",
    mode: "service",
    label: "Floorman · Tenure 24+",
    description: "Floorman with 24+ months tenure.",
    serviceFacts: {
      serviceLineId: "sl-floorman",
      variantSelections: { "dim-tenure": "tenure-24" },
      totalHours: 80,
      holidayHours: 0,
      period: "Per week",
      timeDaySet: "All days",
    },
  },
  {
    id: "p-val-driller-cert",
    contractId: "contract-valaris-v249",
    mode: "service",
    label: "Driller · Certified",
    description: "Driller, 13+ months, Certified qualification.",
    serviceFacts: {
      serviceLineId: "sl-driller",
      variantSelections: { "dim-tenure": "tenure-13", "dim-qual": "qual-cert" },
      totalHours: 84,
      holidayHours: 0,
      period: "Per week",
      timeDaySet: "All days",
    },
  },
  {
    id: "p-val-holiday-14",
    contractId: "contract-valaris-v249",
    mode: "service",
    label: "Public holiday · 14h day",
    description: "Holiday standard + extended tiers.",
    serviceFacts: {
      serviceLineId: "sl-radio-op",
      variantSelections: { "dim-tenure": "tenure-13" },
      totalHours: 14,
      holidayHours: 14,
      period: "Per day",
      timeDaySet: "Trinidad public holidays",
    },
  },
  {
    id: "p-val-sun-16",
    contractId: "contract-valaris-v249",
    mode: "service",
    label: "Sunday · 16h day",
    description: "Sunday standard + extended tiers.",
    serviceFacts: {
      serviceLineId: "sl-radio-op",
      variantSelections: { "dim-tenure": "tenure-13" },
      totalHours: 16,
      holidayHours: 0,
      period: "Per day",
      timeDaySet: "Sunday",
    },
  },
  {
    id: "p-val-bereave",
    contractId: "contract-valaris-v249",
    mode: "service",
    label: "Bereavement day",
    description: "Event-type bereavement (base rate, no tier walk).",
    serviceFacts: {
      serviceLineId: "sl-radio-op",
      variantSelections: { "dim-tenure": "tenure-13" },
      totalHours: 12,
      holidayHours: 0,
      period: "Per day",
      timeDaySet: "Bereavement day",
    },
  },
  {
    id: "p-val-train",
    contractId: "contract-valaris-v249",
    mode: "service",
    label: "Training day",
    description: "Training event treatment.",
    serviceFacts: {
      serviceLineId: "sl-radio-op",
      variantSelections: { "dim-tenure": "tenure-13" },
      totalHours: 8,
      holidayHours: 0,
      period: "Per day",
      timeDaySet: "Training day",
    },
  },
  {
    id: "p-val-xmas",
    contractId: "contract-valaris-v249",
    mode: "service",
    label: "Christmas week",
    description: "Customer-added period.",
    serviceFacts: {
      serviceLineId: "sl-radio-op",
      variantSelections: { "dim-tenure": "tenure-13" },
      totalHours: 12,
      holidayHours: 0,
      period: "Per day",
      timeDaySet: "Christmas week",
    },
  },
  {
    id: "p-val-confined-6",
    contractId: "contract-valaris-v249",
    mode: "service",
    label: "Confined space · 6h holiday",
    description: "Holiday tier + confined space additive.",
    serviceFacts: {
      serviceLineId: "sl-radio-op",
      variantSelections: { "dim-tenure": "tenure-13" },
      totalHours: 6,
      holidayHours: 6,
      period: "Per day",
      timeDaySet: "Trinidad public holidays",
      workConditionId: "wc-confined",
    },
  },
  {
    id: "p-val-confined-9",
    contractId: "contract-valaris-v249",
    mode: "service",
    label: "Confined space · 9h (limit)",
    description: "Demonstrates 8h/24h confined-space limit.",
    serviceFacts: {
      serviceLineId: "sl-radio-op",
      variantSelections: { "dim-tenure": "tenure-13" },
      totalHours: 9,
      holidayHours: 0,
      period: "Per day",
      timeDaySet: "All days",
      workConditionId: "wc-confined",
    },
  },
  {
    id: "p-ten-yard-sat",
    contractId: "contract-tenaris-yard",
    mode: "service",
    label: "Yard Auxiliary · Saturday",
    description: "Schedule-linked daily rate.",
    serviceFacts: {
      serviceLineId: "sl-yard-aux",
      variantSelections: {},
      scheduleId: "sch-sat",
      totalHours: 10,
      holidayHours: 0,
      period: "Per day",
      timeDaySet: "Saturday",
    },
  },
  {
    id: "p-ten-yard-sun",
    contractId: "contract-tenaris-yard",
    mode: "service",
    label: "Yard Auxiliary · Sunday",
    description: "Sunday schedule-linked daily rate.",
    serviceFacts: {
      serviceLineId: "sl-yard-aux",
      variantSelections: {},
      scheduleId: "sch-sun",
      totalHours: 10,
      holidayHours: 0,
      period: "Per day",
      timeDaySet: "Sunday",
    },
  },
  {
    id: "p-xod-12",
    contractId: "contract-xodus-bdc",
    mode: "service",
    label: "BDC · 12h vs 10h cap",
    description: "Weekly cap enforcement.",
    serviceFacts: {
      serviceLineId: "sl-xod-bdc",
      variantSelections: {},
      totalHours: 12,
      holidayHours: 0,
      period: "Per week",
      timeDaySet: "All days",
    },
  },
  {
    id: "p-gdo-tas",
    contractId: "contract-gdo-tas",
    mode: "service",
    label: "TAS · Monthly retainer",
    description: "Active-period flat monthly retainer.",
    serviceFacts: {
      serviceLineId: "sl-gdo-tas",
      variantSelections: {},
      totalHours: 0,
      holidayHours: 0,
      period: "Per month",
      timeDaySet: "All days",
    },
  },

  // ---- Component presets ----
  {
    id: "p-comp-p2p",
    contractId: "contract-valaris-v249",
    mode: "component",
    label: "P2P Award · USD 50",
    description: "Manual award entry routed to Award module.",
    componentFacts: {
      componentId: "ccc-p2p",
      amount: 50,
      currency: "USD",
      quantity: 1,
    },
  },
  {
    id: "p-comp-value",
    contractId: "contract-valaris-v249",
    mode: "component",
    label: "Value Award · USD 200",
    description: "Manual award entry, USD 200.",
    componentFacts: {
      componentId: "ccc-value",
      amount: 200,
      currency: "USD",
      quantity: 1,
    },
  },
  {
    id: "p-comp-baker",
    contractId: "contract-valaris-v249",
    mode: "component",
    label: "Baker Bonus · USD 6,300 pool",
    description: "Pool allocation by man-days.",
    componentFacts: {
      componentId: "ccc-baker",
      amount: 6300,
      currency: "USD",
      allocationBasis: "Man-days",
      employeeCount: 14,
    },
  },
  {
    id: "p-comp-roq",
    contractId: "contract-valaris-v249",
    mode: "component",
    label: "Rig of the Quarter · USD 500",
    description: "Fixed award per listed employee.",
    componentFacts: {
      componentId: "ccc-roq",
      amount: 500,
      currency: "USD",
      quantity: 1,
    },
  },
  {
    id: "p-comp-roy",
    contractId: "contract-valaris-v249",
    mode: "component",
    label: "Rig of the Year · USD 1,000",
    description: "Fixed award per listed employee.",
    componentFacts: {
      componentId: "ccc-roy",
      amount: 1000,
      currency: "USD",
      quantity: 1,
    },
  },
  {
    id: "p-comp-cola",
    contractId: "contract-valaris-v249",
    mode: "component",
    label: "COLA · USD 4.50/hr × 8h",
    description: "Workforce-related hourly component.",
    componentFacts: {
      componentId: "ccc-cola",
      amount: 4.5,
      currency: "USD",
      hours: 8,
    },
  },
  {
    id: "p-comp-shift",
    contractId: "contract-valaris-v249",
    mode: "component",
    label: "Shift Pay · USD 25 × 1",
    description: "Per night shift.",
    componentFacts: {
      componentId: "ccc-shift",
      amount: 25,
      currency: "USD",
      hours: 1,
    },
  },
  {
    id: "p-comp-ppe-gyd",
    contractId: "contract-tenaris-yard",
    mode: "component",
    label: "PPE · 42,000 GYD receipt",
    description: "GYD receipt + 10% markup → USD via Fixed GYD/USD map.",
    componentFacts: {
      componentId: "ccc-ten-ppe",
      amount: 10,
      sourceAmount: 42000,
      sourceCurrency: "GYD",
    },
  },
  {
    id: "p-comp-permit-ttd",
    contractId: "contract-valaris-adhoc",
    mode: "component",
    label: "Work Permit · 3,400 TTD",
    description: "TTD receipt + 5% markup → USD via Fixed TTD/USD map.",
    componentFacts: {
      componentId: "ccc-vad-permit",
      amount: 5,
      sourceAmount: 3400,
      sourceCurrency: "TTD",
    },
  },
];

function presetsForContract(contract: ContractRecord): TesterPreset[] {
  return ALL_PRESETS.filter((p) => p.contractId === contract.id);
}
