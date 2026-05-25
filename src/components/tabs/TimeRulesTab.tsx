import { useMemo, useState } from "react";
import {
  Plus,
  Clock,
  CalendarRange,
  ShieldCheck,
  Workflow,
  ChevronDown,
  ChevronRight,
  Layers3,
  HardHat,
  Sigma,
  CheckCircle2,
  Pencil,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import type {
  ContractRecord,
  StandardWorkingHoursRule,
  RateTier,
  TimeDaySet,
  SetOverride,
  WorkCondition,
  WorkConditionBand,
  WorkConditionPricing,
  CombinationRule,
  CombinationOutcome,
  SourceLabel,
} from "../../types";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { SourceBadge } from "../ui/SourceBadge";
import { Modal } from "../ui/Modal";
import { Tip } from "../ui/Tip";
import { STANDARD_HOURS_TEMPLATES } from "../../data/library";

type SubTabId =
  | "standard-hours"
  | "time-pay-tiers"
  | "day-event-sets"
  | "work-conditions"
  | "combinations";

interface SubTabDef {
  id: SubTabId;
  label: string;
  icon: React.ReactNode;
  count?: number;
  hint?: string;
}

const SOURCE_LABELS: SourceLabel[] = [
  "Found in document",
  "System interpreted",
  "System default",
  "Needs decision",
  "Added by user",
];

const PERIODS: ("Per day" | "Per week" | "Per month")[] = [
  "Per day",
  "Per week",
  "Per month",
];

const WC_PRICINGS: WorkConditionPricing[] = [
  "Replacement",
  "Additive",
  "Multiplier",
  "Explicit rate",
  "Block",
];

const COMBO_OUTCOMES: CombinationOutcome[] = [
  "Use direct tier",
  "Override",
  "Stack",
  "Additive",
  "Multiplier",
  "Explicit",
  "Block",
  "Needs decision",
];

const DAY_SET_KINDS: TimeDaySet["kind"][] = [
  "Weekday",
  "Weekend",
  "Day",
  "Holiday",
  "Period",
  "Event",
  "Shift",
];

interface PanelProps {
  contract: ContractRecord;
  onUpdate: (next: ContractRecord) => void;
  readOnly?: boolean;
}

export function TimeRulesTab(props: PanelProps) {
  const { contract } = props;
  const [active, setActive] = useState<SubTabId>("time-pay-tiers");

  const subTabs: SubTabDef[] = useMemo(
    () => [
      {
        id: "standard-hours",
        label: "Standard Hours",
        icon: <Clock size={14} />,
        count: contract.standardWorkingHours.length,
        hint: "Named regular-hour thresholds. Time Pay Tier rows reference these directly.",
      },
      {
        id: "time-pay-tiers",
        label: "Time Pay Tiers",
        icon: <Sigma size={14} />,
        count: contract.rateTiers.length,
        hint: "Primary screen for time-based classification and pricing.",
      },
      {
        id: "day-event-sets",
        label: "Day/Event Sets",
        icon: <CalendarRange size={14} />,
        count: contract.timeDaySets.length,
        hint: "Reusable named sets that Time Pay Tier rows select against.",
      },
      {
        id: "work-conditions",
        label: "Work Conditions",
        icon: <HardHat size={14} />,
        count: contract.workConditions.length,
        hint: "Non-day-specific conditions (confined space, tank cleaning, etc.).",
      },
      {
        id: "combinations",
        label: "Combination Rules",
        icon: <Workflow size={14} />,
        count: contract.combinationRules.length,
        hint: "Advanced. Use only when independent rules overlap and no direct tier exists.",
      },
    ],
    [contract]
  );

  const activeDef = subTabs.find((t) => t.id === active)!;

  return (
    <div className="space-y-4">
      <SegmentedControl tabs={subTabs} active={active} onChange={setActive} />

      {activeDef.hint && (
        <div className="text-xs text-slate-500 px-1 -mt-1">{activeDef.hint}</div>
      )}

      {active === "standard-hours" && <StandardHoursPanel {...props} />}
      {active === "time-pay-tiers" && <TimePayTiersPanel {...props} />}
      {active === "day-event-sets" && <DayEventSetsPanel {...props} />}
      {active === "work-conditions" && <WorkConditionsPanel {...props} />}
      {active === "combinations" && <CombinationsPanel {...props} />}
    </div>
  );
}

// =============================================================================
// Segmented control
// =============================================================================
function SegmentedControl({
  tabs,
  active,
  onChange,
}: {
  tabs: SubTabDef[];
  active: SubTabId;
  onChange: (id: SubTabId) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Time rules sub-sections"
      className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-card"
    >
      {tabs.map((t) => {
        const isActive = t.id === active;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(t.id)}
            className={[
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap",
              isActive
                ? "bg-brand-700 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100",
            ].join(" ")}
          >
            {t.icon}
            {t.label}
            {typeof t.count === "number" && (
              <span
                className={[
                  "ml-0.5 inline-flex items-center justify-center rounded-full text-[10px] font-semibold px-1.5 py-0.5 min-w-[18px]",
                  isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600",
                ].join(" ")}
              >
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// =============================================================================
// Time Pay Tiers
// =============================================================================

function formatExactRange(from: number, to: number | null): string {
  if (to === null) return `${from}+ hours`;
  return `${from} to ${to} hours`;
}

function buildSwhSubtitle(swh: StandardWorkingHoursRule, contract: ContractRecord): string {
  const parts: string[] = [`${swh.standardHours} hours ${swh.period.toLowerCase()}`];
  const names = swh.appliesToServiceLineIds
    .map((id) => contract.serviceLines.find((s) => s.id === id)?.name)
    .filter((n): n is string => Boolean(n));
  if (names.length > 0) parts.push(`Applies to ${names.join(", ")}`);
  if (swh.exclusions && swh.exclusions.length > 0) {
    parts.push(`Excludes ${swh.exclusions.join(", ").toLowerCase()}`);
  }
  return parts.join(" · ");
}

function TimePayTiersPanel({ contract, onUpdate, readOnly }: PanelProps) {
  const [showExactRanges, setShowExactRanges] = useState(false);
  const [editor, setEditor] = useState<RateTier | null>(null);

  const tiersBySwh = new Map<string, RateTier[]>();
  const directTiers: RateTier[] = [];
  for (const t of contract.rateTiers) {
    const swhExists =
      t.basedOnStandardHoursId &&
      contract.standardWorkingHours.some((s) => s.id === t.basedOnStandardHoursId);
    if (swhExists && t.basedOnStandardHoursId) {
      const list = tiersBySwh.get(t.basedOnStandardHoursId) ?? [];
      list.push(t);
      tiersBySwh.set(t.basedOnStandardHoursId, list);
    } else {
      directTiers.push(t);
    }
  }

  const sectionCount =
    contract.standardWorkingHours.filter((s) => (tiersBySwh.get(s.id) ?? []).length > 0)
      .length + (directTiers.length > 0 ? 1 : 0);

  const isEmpty = contract.rateTiers.length === 0;

  const startAdd = () => {
    const anchor = contract.standardWorkingHours[0];
    setEditor({
      id: `tier-${Date.now()}`,
      basedOnStandardHoursId: anchor?.id,
      timeDaySet: "All days",
      period: anchor?.period ?? "Per week",
      rangeLabel: "First 40 hours",
      fromInclusive: 0,
      toExclusive: 40,
      category: "Regular",
      multiplier: 1.0,
      source: "Added by user",
    });
  };

  const saveTier = () => {
    if (!editor) return;
    const exists = contract.rateTiers.some((t) => t.id === editor.id);
    const next = exists
      ? contract.rateTiers.map((t) => (t.id === editor.id ? editor : t))
      : [...contract.rateTiers, editor];
    onUpdate({ ...contract, rateTiers: next });
    setEditor(null);
  };

  const deleteTier = (t: RateTier) => {
    onUpdate({ ...contract, rateTiers: contract.rateTiers.filter((x) => x.id !== t.id) });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="text-xs text-slate-500">
          {contract.rateTiers.length} tier{contract.rateTiers.length === 1 ? "" : "s"} across{" "}
          {sectionCount} section{sectionCount === 1 ? "" : "s"}
        </div>
        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 select-none">
            <input
              type="checkbox"
              checked={showExactRanges}
              onChange={(e) => setShowExactRanges(e.target.checked)}
              className="rounded border-slate-300 text-brand-700 focus:ring-brand-500/30"
            />
            Show exact ranges
            <Tip>
              Exact ranges show how the tier is stored for calculation. Lower number
              included; upper number starts the next tier.
            </Tip>
          </label>
          <Button
            size="sm"
            variant="primary"
            leftIcon={<Plus size={12} />}
            onClick={startAdd}
            disabled={readOnly}
          >
            Add pay tier
          </Button>
        </div>
      </div>

      {isEmpty ? (
        <Card>
          <Empty />
        </Card>
      ) : (
        <div className="space-y-4">
          {contract.standardWorkingHours.map((swh) => {
            const tiers = tiersBySwh.get(swh.id) ?? [];
            if (tiers.length === 0) return null;
            return (
              <TierSection
                key={swh.id}
                kind="anchored"
                eyebrow="Standard Hours"
                title={swh.name}
                subtitle={buildSwhSubtitle(swh, contract)}
                tiers={tiers}
                showExactRanges={showExactRanges}
                readOnly={readOnly}
                onEdit={(t) => setEditor({ ...t })}
                onDelete={deleteTier}
              />
            );
          })}

          {directTiers.length > 0 && (
            <TierSection
              kind="direct"
              eyebrow="Direct day/event tiers"
              title="Direct day/event tiers"
              subtitle="These tiers apply directly to selected day/event sets and do not require a Standard Hours anchor."
              tiers={directTiers}
              showExactRanges={showExactRanges}
              readOnly={readOnly}
              onEdit={(t) => setEditor({ ...t })}
              onDelete={deleteTier}
            />
          )}
        </div>
      )}

      <TierEditorModal
        draft={editor}
        contract={contract}
        onChange={setEditor}
        onCancel={() => setEditor(null)}
        onSave={saveTier}
      />
    </div>
  );
}

function TierSection({
  kind,
  eyebrow,
  title,
  subtitle,
  tiers,
  showExactRanges,
  readOnly,
  onEdit,
  onDelete,
}: {
  kind: "anchored" | "direct";
  eyebrow: string;
  title: string;
  subtitle: string;
  tiers: RateTier[];
  showExactRanges: boolean;
  readOnly?: boolean;
  onEdit: (t: RateTier) => void;
  onDelete: (t: RateTier) => void;
}) {
  const isDirect = kind === "direct";
  return (
    <section className="panel">
      <header
        className={`px-4 sm:px-5 py-3 border-b border-slate-200 rounded-t-xl ${
          isDirect ? "bg-slate-50/60" : "bg-emerald-50/40"
        }`}
      >
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <div
              className={`text-[10px] font-semibold uppercase tracking-wider ${
                isDirect ? "text-slate-500" : "text-emerald-700"
              }`}
            >
              {eyebrow}
            </div>
            <div className="text-[15px] font-semibold text-slate-900 mt-0.5 inline-flex items-center gap-2">
              {isDirect ? (
                <CalendarRange size={14} className="text-slate-500" />
              ) : (
                <Clock size={14} className="text-emerald-700" />
              )}
              {title}
            </div>
            <div className="text-[12px] text-slate-600 mt-1">{subtitle}</div>
          </div>
          <div className="shrink-0">
            <Badge tone={isDirect ? "slate" : "green"}>
              {tiers.length} tier{tiers.length === 1 ? "" : "s"}
            </Badge>
          </div>
        </div>
      </header>

      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead>
            <tr>
              <th className="table-th">Time/day set</th>
              <th className="table-th">Period</th>
              <th className="table-th">Range</th>
              <th className="table-th">Category</th>
              <th className="table-th">Multiplier / pricing</th>
              {showExactRanges && <th className="table-th">Exact range</th>}
              <th className="table-th">Source</th>
              <th className="table-th"></th>
            </tr>
          </thead>
          <tbody>
            {tiers.map((t) => (
              <tr key={t.id} className="row-hover">
                <td className="table-td font-medium text-slate-800">{t.timeDaySet}</td>
                <td className="table-td">{t.period}</td>
                <td className="table-td">
                  <Badge tone="brand">{t.rangeLabel}</Badge>
                </td>
                <td className="table-td">{t.category}</td>
                <td className="table-td font-mono">{t.multiplier.toFixed(1)}x</td>
                {showExactRanges && (
                  <td className="table-td text-slate-600">
                    {formatExactRange(t.fromInclusive, t.toExclusive)}
                  </td>
                )}
                <td className="table-td">
                  <SourceBadge source={t.source} />
                </td>
                <td className="table-td text-right">
                  {!readOnly && (
                    <div className="inline-flex items-center gap-1">
                      <IconBtn title="Edit" onClick={() => onEdit(t)}>
                        <Pencil size={12} />
                      </IconBtn>
                      <IconBtn title="Delete" onClick={() => onDelete(t)}>
                        <Trash2 size={12} />
                      </IconBtn>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function TierEditorModal({
  draft,
  contract,
  onChange,
  onCancel,
  onSave,
}: {
  draft: RateTier | null;
  contract: ContractRecord;
  onChange: (d: RateTier) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  if (!draft) return null;
  const isNew = !contract.rateTiers.some((t) => t.id === draft.id);

  return (
    <Modal
      open
      onClose={onCancel}
      title={isNew ? "Add pay tier" : "Edit pay tier"}
      width="md"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onSave}>
            Save
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <LabeledField label="Anchored to Standard Hours">
          <select
            value={draft.basedOnStandardHoursId ?? ""}
            onChange={(e) =>
              onChange({ ...draft, basedOnStandardHoursId: e.target.value || undefined })
            }
            className="input h-9 text-sm"
          >
            <option value="">(direct day/event tier — no anchor)</option>
            {contract.standardWorkingHours.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.standardHours} {s.period.toLowerCase()}
              </option>
            ))}
          </select>
        </LabeledField>
        <LabeledField label="Time/day set">
          <input
            value={draft.timeDaySet}
            onChange={(e) => onChange({ ...draft, timeDaySet: e.target.value })}
            placeholder="e.g. All days, Sunday, Public holidays"
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="Period">
          <select
            value={draft.period}
            onChange={(e) =>
              onChange({ ...draft, period: e.target.value as RateTier["period"] })
            }
            className="input h-9 text-sm"
          >
            {PERIODS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </LabeledField>
        <LabeledField label="Range label (business)">
          <input
            value={draft.rangeLabel}
            onChange={(e) => onChange({ ...draft, rangeLabel: e.target.value })}
            placeholder='e.g. "First 84 hours" or "92+ hours"'
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="From (inclusive)">
          <input
            type="number"
            min={0}
            step={0.5}
            value={draft.fromInclusive}
            onChange={(e) =>
              onChange({ ...draft, fromInclusive: parseFloat(e.target.value) || 0 })
            }
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="To (exclusive — leave blank for open-ended)">
          <input
            type="number"
            min={0}
            step={0.5}
            value={draft.toExclusive ?? ""}
            onChange={(e) =>
              onChange({
                ...draft,
                toExclusive: e.target.value === "" ? null : parseFloat(e.target.value),
              })
            }
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="Category">
          <input
            value={draft.category}
            onChange={(e) => onChange({ ...draft, category: e.target.value })}
            placeholder="Regular, OT 1, Holiday standard, …"
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="Multiplier">
          <input
            type="number"
            min={0}
            step={0.1}
            value={draft.multiplier}
            onChange={(e) =>
              onChange({ ...draft, multiplier: parseFloat(e.target.value) || 0 })
            }
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="Source">
          <select
            value={draft.source}
            onChange={(e) => onChange({ ...draft, source: e.target.value as SourceLabel })}
            className="input h-9 text-sm"
          >
            {SOURCE_LABELS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </LabeledField>
      </div>
    </Modal>
  );
}

// =============================================================================
// Standard Hours
// =============================================================================

function StandardHoursPanel({ contract, onUpdate, readOnly }: PanelProps) {
  const [editor, setEditor] = useState<StandardWorkingHoursRule | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const startAdd = () => {
    setEditor({
      id: `swh-${Date.now()}`,
      name: "",
      appliesToServiceLineIds: [],
      standardHours: 40,
      period: "Per week",
      exclusions: [],
      source: "Added by user",
    });
  };

  const startAddFromTemplate = (templateId: string) => {
    const tpl = STANDARD_HOURS_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setEditor({
      id: `swh-${Date.now()}`,
      name: tpl.defaultName,
      appliesToServiceLineIds: [],
      standardHours: tpl.standardHours,
      period: tpl.period,
      exclusions: [],
      source: "Added by user",
    });
  };

  const saveRule = () => {
    if (!editor || !editor.name.trim()) return;
    const exists = contract.standardWorkingHours.some((r) => r.id === editor.id);
    const next = exists
      ? contract.standardWorkingHours.map((r) => (r.id === editor.id ? editor : r))
      : [...contract.standardWorkingHours, editor];
    onUpdate({ ...contract, standardWorkingHours: next });
    setEditor(null);
  };

  const deleteRule = (r: StandardWorkingHoursRule) => {
    const linked = contract.rateTiers.filter((t) => t.basedOnStandardHoursId === r.id);
    if (linked.length > 0 && confirmingId !== r.id) {
      setConfirmingId(r.id);
      return;
    }
    // Detach tier references (kept as direct tiers) and remove rule.
    onUpdate({
      ...contract,
      standardWorkingHours: contract.standardWorkingHours.filter((x) => x.id !== r.id),
      rateTiers: contract.rateTiers.map((t) =>
        t.basedOnStandardHoursId === r.id ? { ...t, basedOnStandardHoursId: undefined } : t
      ),
    });
    setConfirmingId(null);
  };

  return (
    <div className="space-y-4">
      <Card
        title={
          <span className="inline-flex items-center gap-2">
            Active rules
            <Tip>
              Each rule scopes to specific job roles. Time Pay Tier rows
              reference these directly — no tier groups required.
            </Tip>
          </span>
        }
        description="Standard Hours scoped to specific job roles."
        actions={
          <Button
            size="sm"
            variant="primary"
            leftIcon={<Plus size={12} />}
            onClick={startAdd}
            disabled={readOnly}
          >
            Add Standard Hours
          </Button>
        }
      >
        {contract.standardWorkingHours.length === 0 ? (
          <Empty />
        ) : (
          <ul className="space-y-2">
            {contract.standardWorkingHours.map((r) => {
              const usedInTiers = contract.rateTiers.filter(
                (t) => t.basedOnStandardHoursId === r.id
              );
              const appliesToNames = r.appliesToServiceLineIds
                .map((id) => contract.serviceLines.find((s) => s.id === id)?.name)
                .filter((n): n is string => Boolean(n));
              const confirming = confirmingId === r.id;
              return (
                <li
                  key={r.id}
                  className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3.5"
                >
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="mt-0.5 text-emerald-600">
                        <CheckCircle2 size={16} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 inline-flex items-center gap-2">
                          <Clock size={14} className="text-brand-700" />
                          {r.name}
                        </div>
                        {r.description && (
                          <div className="text-[12px] text-slate-600 mt-1">{r.description}</div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <SourceBadge source={r.source} compact />
                      <Badge tone="green">Active</Badge>
                      {!readOnly && (
                        <>
                          <IconBtn title="Edit" onClick={() => setEditor({ ...r })}>
                            <Pencil size={12} />
                          </IconBtn>
                          <IconBtn title="Delete" onClick={() => deleteRule(r)}>
                            <Trash2 size={12} />
                          </IconBtn>
                        </>
                      )}
                    </div>
                  </div>

                  {confirming && (
                    <div className="mt-2 inline-flex items-start gap-2 text-[12px] bg-amber-50 border border-amber-200 text-amber-900 rounded-md px-2.5 py-1.5">
                      <AlertTriangle size={14} className="text-amber-600 mt-0.5 shrink-0" />
                      <div className="flex-1">
                        Changing or deleting this rule will detach{" "}
                        <strong>{usedInTiers.length}</strong> linked Time Pay Tier
                        row{usedInTiers.length === 1 ? "" : "s"} and may change
                        overtime classification. Click <em>Delete</em> again to
                        confirm.
                      </div>
                    </div>
                  )}

                  <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-2.5 text-[12px]">
                    <div className="lg:col-span-2">
                      <dt className="label text-emerald-800">Applies to</dt>
                      <dd className="mt-0.5">
                        {appliesToNames.length === 0 ? (
                          <span className="text-slate-500 italic">No job roles</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {appliesToNames.map((n, i) => (
                              <Badge key={i} tone="slate">
                                {n}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="label text-emerald-800">Standard hours</dt>
                      <dd className="mt-0.5 font-mono text-slate-800">{r.standardHours}</dd>
                    </div>
                    <div>
                      <dt className="label text-emerald-800">Period</dt>
                      <dd className="mt-0.5 text-slate-800">{r.period}</dd>
                    </div>
                    <div>
                      <dt className="label text-emerald-800">Used in Time Pay Tiers</dt>
                      <dd className="mt-0.5 text-slate-800">
                        <Badge tone="brand">
                          {usedInTiers.length} row{usedInTiers.length === 1 ? "" : "s"}
                        </Badge>
                      </dd>
                    </div>
                    <div className="sm:col-span-2 lg:col-span-2">
                      <dt className="label text-emerald-800">Exclusions</dt>
                      <dd className="mt-0.5">
                        {!r.exclusions || r.exclusions.length === 0 ? (
                          <span className="text-slate-400">—</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {r.exclusions.map((e, i) => (
                              <Badge key={i} tone="amber">
                                {e}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </dd>
                    </div>
                  </dl>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card
        title="Add from template"
        description="One-click thresholds. The template seeds a new rule — set its scope (applies to) in the editor."
      >
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {STANDARD_HOURS_TEMPLATES.map((t) => (
            <li
              key={t.id}
              className="flex items-start justify-between gap-3 rounded-md border border-slate-200 bg-white p-3"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-800 inline-flex items-center gap-2">
                  <Clock size={14} className="text-slate-400" />
                  {t.standardHours} hours {t.period.toLowerCase()}
                </div>
                <div className="text-[12px] text-slate-500 mt-0.5">{t.hint}</div>
              </div>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<Plus size={12} />}
                onClick={() => startAddFromTemplate(t.id)}
                disabled={readOnly}
              >
                {t.buttonLabel}
              </Button>
            </li>
          ))}
        </ul>
      </Card>

      <StandardHoursEditor
        draft={editor}
        contract={contract}
        onChange={setEditor}
        onCancel={() => setEditor(null)}
        onSave={saveRule}
      />
    </div>
  );
}

function StandardHoursEditor({
  draft,
  contract,
  onChange,
  onCancel,
  onSave,
}: {
  draft: StandardWorkingHoursRule | null;
  contract: ContractRecord;
  onChange: (d: StandardWorkingHoursRule) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  if (!draft) return null;
  const isNew = !contract.standardWorkingHours.some((r) => r.id === draft.id);
  const linkedTierCount = contract.rateTiers.filter(
    (t) => t.basedOnStandardHoursId === draft.id
  ).length;

  const toggleAppliesTo = (slId: string) => {
    const set = new Set(draft.appliesToServiceLineIds);
    set.has(slId) ? set.delete(slId) : set.add(slId);
    onChange({ ...draft, appliesToServiceLineIds: Array.from(set) });
  };

  return (
    <Modal
      open
      onClose={onCancel}
      title={isNew ? "Add Standard Hours" : `Edit · ${draft.name || "Standard Hours"}`}
      width="md"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onSave} disabled={!draft.name.trim()}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {!isNew && linkedTierCount > 0 && (
          <div className="rounded-md border border-amber-200 bg-amber-50 text-amber-900 text-[12px] px-3 py-2 inline-flex items-start gap-2">
            <AlertTriangle size={14} className="text-amber-600 mt-0.5 shrink-0" />
            <span>
              Changing Standard Hours will affect <strong>{linkedTierCount}</strong>{" "}
              linked Time Pay Tier row{linkedTierCount === 1 ? "" : "s"} and may
              change overtime classification.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <LabeledField label="Rule name">
            <input
              value={draft.name}
              onChange={(e) => onChange({ ...draft, name: e.target.value })}
              placeholder="e.g. Offshore crew standard hours"
              className="input h-9 text-sm"
            />
          </LabeledField>
          <LabeledField label="Source">
            <select
              value={draft.source}
              onChange={(e) => onChange({ ...draft, source: e.target.value as SourceLabel })}
              className="input h-9 text-sm"
            >
              {SOURCE_LABELS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </LabeledField>
          <LabeledField label="Standard hours">
            <input
              type="number"
              min={0}
              step={0.5}
              value={draft.standardHours}
              onChange={(e) =>
                onChange({ ...draft, standardHours: parseFloat(e.target.value) || 0 })
              }
              className="input h-9 text-sm"
            />
          </LabeledField>
          <LabeledField label="Period">
            <select
              value={draft.period}
              onChange={(e) =>
                onChange({ ...draft, period: e.target.value as StandardWorkingHoursRule["period"] })
              }
              className="input h-9 text-sm"
            >
              {PERIODS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </LabeledField>
        </div>

        <LabeledField label="Applies to job roles">
          {contract.serviceLines.length === 0 ? (
            <div className="text-xs text-slate-500 italic">
              No job roles defined yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {contract.serviceLines.map((s) => {
                const checked = draft.appliesToServiceLineIds.includes(s.id);
                return (
                  <label
                    key={s.id}
                    className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAppliesTo(s.id)}
                    />
                    {s.name}
                  </label>
                );
              })}
            </div>
          )}
        </LabeledField>

        <LabeledField label="Exclusions (comma-separated)">
          <input
            value={(draft.exclusions ?? []).join(", ")}
            onChange={(e) =>
              onChange({
                ...draft,
                exclusions: e.target.value
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            placeholder="e.g. Public holidays"
            className="input h-9 text-sm"
          />
        </LabeledField>
      </div>
    </Modal>
  );
}

// =============================================================================
// Day/Event Sets + Set Overrides
// =============================================================================

function DayEventSetsPanel({ contract, onUpdate, readOnly }: PanelProps) {
  const [overridesOpen, setOverridesOpen] = useState(false);
  const [setEditor, setSetEditor] = useState<TimeDaySet | null>(null);
  const [ovEditor, setOvEditor] = useState<SetOverride | null>(null);

  const startAddSet = () => {
    setSetEditor({
      id: `tds-${Date.now()}`,
      name: "",
      kind: "Day",
      meaning: "",
      source: "Added by user",
    });
  };

  const saveSet = () => {
    if (!setEditor || !setEditor.name.trim()) return;
    const exists = contract.timeDaySets.some((s) => s.id === setEditor.id);
    const next = exists
      ? contract.timeDaySets.map((s) => (s.id === setEditor.id ? setEditor : s))
      : [...contract.timeDaySets, setEditor];
    onUpdate({ ...contract, timeDaySets: next });
    setSetEditor(null);
  };

  const deleteSet = (s: TimeDaySet) => {
    onUpdate({ ...contract, timeDaySets: contract.timeDaySets.filter((x) => x.id !== s.id) });
  };

  const startAddOverride = () => {
    setOvEditor({
      id: `ov-${Date.now()}`,
      setName: contract.timeDaySets[0]?.name ?? "",
      inheritedTreatment: "",
      customerTreatment: "",
      source: "Added by user",
    });
  };

  const saveOverride = () => {
    if (!ovEditor) return;
    const exists = contract.setOverrides.some((o) => o.id === ovEditor.id);
    const next = exists
      ? contract.setOverrides.map((o) => (o.id === ovEditor.id ? ovEditor : o))
      : [...contract.setOverrides, ovEditor];
    onUpdate({ ...contract, setOverrides: next });
    setOvEditor(null);
  };

  const deleteOverride = (o: SetOverride) => {
    onUpdate({ ...contract, setOverrides: contract.setOverrides.filter((x) => x.id !== o.id) });
  };

  return (
    <div className="space-y-4">
      <Card
        title={
          <span className="inline-flex items-center gap-2">
            Day / event sets
            <Tip>
              Reusable named sets — weekdays, weekend, Sunday, public holidays,
              training, sick leave, shutdown days, night shift, etc.
            </Tip>
          </span>
        }
        description="Tiers select against these."
        actions={
          <Button
            size="sm"
            leftIcon={<Plus size={12} />}
            onClick={startAddSet}
            disabled={readOnly}
          >
            Add set
          </Button>
        }
      >
        {contract.timeDaySets.length === 0 ? (
          <Empty />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
            {contract.timeDaySets.map((s) => (
              <div
                key={s.id}
                className="rounded-md border border-slate-200 bg-white p-3 group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-800 inline-flex items-center gap-2">
                      <CalendarRange size={14} className="text-brand-700 shrink-0" />
                      <span className="truncate">{s.name}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1 line-clamp-2">{s.meaning}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Badge tone="slate">{s.kind}</Badge>
                    {!readOnly && (
                      <>
                        <IconBtn title="Edit" onClick={() => setSetEditor({ ...s })}>
                          <Pencil size={12} />
                        </IconBtn>
                        <IconBtn title="Delete" onClick={() => deleteSet(s)}>
                          <Trash2 size={12} />
                        </IconBtn>
                      </>
                    )}
                  </div>
                </div>
                {(s.inheritedFrom || s.customerOverride) && (
                  <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600 space-y-0.5">
                    {s.inheritedFrom && <div>Inherited from: {s.inheritedFrom}</div>}
                    {s.customerOverride && (
                      <div className="text-amber-700">Override: {s.customerOverride}</div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <ExpandableDetail
        title="Customer set overrides"
        description="Customer-specific extensions or exclusions."
        count={contract.setOverrides.length}
        open={overridesOpen}
        onToggle={() => setOverridesOpen((v) => !v)}
        actions={
          <Button
            size="sm"
            leftIcon={<Plus size={12} />}
            onClick={startAddOverride}
            disabled={readOnly}
          >
            Add override
          </Button>
        }
      >
        {contract.setOverrides.length === 0 ? (
          <Empty />
        ) : (
          <div className="overflow-x-auto -mx-4 sm:-mx-5">
            <table className="min-w-full">
              <thead>
                <tr>
                  <th className="table-th">Set</th>
                  <th className="table-th">Inherited treatment</th>
                  <th className="table-th">Customer treatment</th>
                  <th className="table-th">Source</th>
                  <th className="table-th"></th>
                </tr>
              </thead>
              <tbody>
                {contract.setOverrides.map((o) => (
                  <tr key={o.id} className="row-hover">
                    <td className="table-td font-medium text-slate-800">{o.setName}</td>
                    <td className="table-td">{o.inheritedTreatment}</td>
                    <td className="table-td font-medium text-amber-800">{o.customerTreatment}</td>
                    <td className="table-td">
                      <SourceBadge source={o.source} />
                    </td>
                    <td className="table-td text-right">
                      {!readOnly && (
                        <div className="inline-flex items-center gap-1">
                          <IconBtn title="Edit" onClick={() => setOvEditor({ ...o })}>
                            <Pencil size={12} />
                          </IconBtn>
                          <IconBtn title="Delete" onClick={() => deleteOverride(o)}>
                            <Trash2 size={12} />
                          </IconBtn>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ExpandableDetail>

      {/* set editor */}
      <Modal
        open={Boolean(setEditor)}
        onClose={() => setSetEditor(null)}
        title={
          setEditor && contract.timeDaySets.some((s) => s.id === setEditor.id)
            ? "Edit set"
            : "Add set"
        }
        width="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSetEditor(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={saveSet}
              disabled={!setEditor?.name.trim()}
            >
              Save
            </Button>
          </>
        }
      >
        {setEditor && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <LabeledField label="Set name">
              <input
                value={setEditor.name}
                onChange={(e) => setSetEditor({ ...setEditor, name: e.target.value })}
                placeholder="e.g. Trinidad public holidays"
                className="input h-9 text-sm"
              />
            </LabeledField>
            <LabeledField label="Type">
              <select
                value={setEditor.kind}
                onChange={(e) =>
                  setSetEditor({ ...setEditor, kind: e.target.value as TimeDaySet["kind"] })
                }
                className="input h-9 text-sm"
              >
                {DAY_SET_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </LabeledField>
            <div className="md:col-span-2">
              <LabeledField label="Included days / dates / events">
                <input
                  value={setEditor.meaning}
                  onChange={(e) => setSetEditor({ ...setEditor, meaning: e.target.value })}
                  placeholder="e.g. Mon–Fri, gazetted holidays, named events"
                  className="input h-9 text-sm w-full"
                />
              </LabeledField>
            </div>
            <LabeledField label="Inherited from">
              <input
                value={setEditor.inheritedFrom ?? ""}
                onChange={(e) =>
                  setSetEditor({ ...setEditor, inheritedFrom: e.target.value || undefined })
                }
                placeholder="e.g. Standard library"
                className="input h-9 text-sm"
              />
            </LabeledField>
            <LabeledField label="Customer override">
              <input
                value={setEditor.customerOverride ?? ""}
                onChange={(e) =>
                  setSetEditor({
                    ...setEditor,
                    customerOverride: e.target.value || undefined,
                  })
                }
                placeholder="Optional override description"
                className="input h-9 text-sm"
              />
            </LabeledField>
            <LabeledField label="Source">
              <select
                value={setEditor.source}
                onChange={(e) =>
                  setSetEditor({ ...setEditor, source: e.target.value as SourceLabel })
                }
                className="input h-9 text-sm"
              >
                {SOURCE_LABELS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </LabeledField>
          </div>
        )}
      </Modal>

      {/* override editor */}
      <Modal
        open={Boolean(ovEditor)}
        onClose={() => setOvEditor(null)}
        title={
          ovEditor && contract.setOverrides.some((o) => o.id === ovEditor.id)
            ? "Edit override"
            : "Add override"
        }
        width="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOvEditor(null)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={saveOverride}>
              Save
            </Button>
          </>
        }
      >
        {ovEditor && (
          <div className="space-y-3">
            <LabeledField label="Set">
              <select
                value={ovEditor.setName}
                onChange={(e) => setOvEditor({ ...ovEditor, setName: e.target.value })}
                className="input h-9 text-sm w-full"
              >
                {contract.timeDaySets.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </LabeledField>
            <LabeledField label="Inherited treatment">
              <input
                value={ovEditor.inheritedTreatment}
                onChange={(e) =>
                  setOvEditor({ ...ovEditor, inheritedTreatment: e.target.value })
                }
                placeholder="e.g. Public holidays"
                className="input h-9 text-sm w-full"
              />
            </LabeledField>
            <LabeledField label="Customer treatment">
              <input
                value={ovEditor.customerTreatment}
                onChange={(e) =>
                  setOvEditor({ ...ovEditor, customerTreatment: e.target.value })
                }
                placeholder="e.g. + Christmas eve"
                className="input h-9 text-sm w-full"
              />
            </LabeledField>
            <LabeledField label="Source">
              <select
                value={ovEditor.source}
                onChange={(e) =>
                  setOvEditor({ ...ovEditor, source: e.target.value as SourceLabel })
                }
                className="input h-9 text-sm w-full"
              >
                {SOURCE_LABELS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </LabeledField>
          </div>
        )}
      </Modal>
    </div>
  );
}

// =============================================================================
// Work Conditions
// =============================================================================

function WorkConditionsPanel({ contract, onUpdate, readOnly }: PanelProps) {
  const [editor, setEditor] = useState<WorkCondition | null>(null);

  const startAdd = () => {
    setEditor({
      id: `wc-${Date.now()}`,
      name: "",
      bands: [],
      pricingBehavior: "Additive",
      source: "Added by user",
    });
  };

  const save = () => {
    if (!editor || !editor.name.trim()) return;
    const exists = contract.workConditions.some((w) => w.id === editor.id);
    const next = exists
      ? contract.workConditions.map((w) => (w.id === editor.id ? editor : w))
      : [...contract.workConditions, editor];
    onUpdate({ ...contract, workConditions: next });
    setEditor(null);
  };

  const del = (wc: WorkCondition) => {
    onUpdate({
      ...contract,
      workConditions: contract.workConditions.filter((x) => x.id !== wc.id),
    });
  };

  return (
    <Card
      title={
        <span className="inline-flex items-center gap-2">
          Work conditions
          <Tip>
            Each has bands, an optional limit, and a pricing behavior
            (Additive / Multiplier / Replacement / Explicit rate / Block).
          </Tip>
        </span>
      }
      description="Non-day-specific conditions."
      actions={
        <Button
          size="sm"
          variant="primary"
          leftIcon={<Plus size={12} />}
          onClick={startAdd}
          disabled={readOnly}
        >
          Add condition
        </Button>
      }
    >
      {contract.workConditions.length === 0 ? (
        <Empty />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {contract.workConditions.map((wc) => (
            <div key={wc.id} className="rounded-lg border border-slate-200 bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-slate-800 inline-flex items-center gap-2">
                  <Layers3 size={14} className="text-rose-600" />
                  {wc.name}
                </div>
                <div className="flex items-center gap-1">
                  <Badge tone="rose">{wc.pricingBehavior}</Badge>
                  {!readOnly && (
                    <>
                      <IconBtn title="Edit" onClick={() => setEditor({ ...wc, bands: wc.bands.map((b) => ({ ...b })) })}>
                        <Pencil size={12} />
                      </IconBtn>
                      <IconBtn title="Delete" onClick={() => del(wc)}>
                        <Trash2 size={12} />
                      </IconBtn>
                    </>
                  )}
                </div>
              </div>
              <div className="mt-2 space-y-1.5">
                {wc.bands.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between text-xs gap-2"
                  >
                    <span className="text-slate-600">{b.rangeLabel}</span>
                    <span className="font-mono text-slate-800">{b.pricingValue}</span>
                  </div>
                ))}
                {wc.bands.length === 0 && (
                  <div className="text-[11px] text-slate-400 italic">No bands configured.</div>
                )}
              </div>
              {wc.limit && (
                <div className="mt-2 text-[11px] text-amber-800 inline-flex items-center gap-1">
                  <ShieldCheck size={12} />
                  {wc.limit}
                </div>
              )}
              <div className="mt-2 pt-2 border-t border-slate-100">
                <SourceBadge source={wc.source} compact />
              </div>
            </div>
          ))}
        </div>
      )}

      <WorkConditionEditor
        draft={editor}
        contract={contract}
        onChange={setEditor}
        onCancel={() => setEditor(null)}
        onSave={save}
      />
    </Card>
  );
}

function WorkConditionEditor({
  draft,
  contract,
  onChange,
  onCancel,
  onSave,
}: {
  draft: WorkCondition | null;
  contract: ContractRecord;
  onChange: (d: WorkCondition) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  if (!draft) return null;
  const isNew = !contract.workConditions.some((w) => w.id === draft.id);

  const addBand = () => {
    const next: WorkConditionBand = {
      id: `wcb-${Date.now()}-${draft.bands.length}`,
      rangeLabel: "First 4 hours",
      pricingValue: "+ USD 5.00 / hour",
    };
    onChange({ ...draft, bands: [...draft.bands, next] });
  };

  const updateBand = (id: string, patch: Partial<WorkConditionBand>) => {
    onChange({
      ...draft,
      bands: draft.bands.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    });
  };

  const removeBand = (id: string) => {
    onChange({ ...draft, bands: draft.bands.filter((b) => b.id !== id) });
  };

  return (
    <Modal
      open
      onClose={onCancel}
      title={isNew ? "Add work condition" : `Edit · ${draft.name || "Condition"}`}
      width="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onSave} disabled={!draft.name.trim()}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <LabeledField label="Name">
            <input
              value={draft.name}
              onChange={(e) => onChange({ ...draft, name: e.target.value })}
              placeholder="e.g. Confined space"
              className="input h-9 text-sm"
            />
          </LabeledField>
          <LabeledField label="Pricing behavior">
            <select
              value={draft.pricingBehavior}
              onChange={(e) =>
                onChange({ ...draft, pricingBehavior: e.target.value as WorkConditionPricing })
              }
              className="input h-9 text-sm"
            >
              {WC_PRICINGS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </LabeledField>
          <LabeledField label="Limit (optional)">
            <input
              value={draft.limit ?? ""}
              onChange={(e) => onChange({ ...draft, limit: e.target.value || undefined })}
              placeholder="e.g. Max 8 hours per 24 hours"
              className="input h-9 text-sm"
            />
          </LabeledField>
          <LabeledField label="Source">
            <select
              value={draft.source}
              onChange={(e) => onChange({ ...draft, source: e.target.value as SourceLabel })}
              className="input h-9 text-sm"
            >
              {SOURCE_LABELS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </LabeledField>
        </div>

        <div className="rounded-md border border-slate-200 p-3">
          <div className="flex items-center justify-between">
            <div className="label">Bands</div>
            <Button size="sm" leftIcon={<Plus size={12} />} onClick={addBand}>
              Add band
            </Button>
          </div>
          {draft.bands.length === 0 ? (
            <div className="text-xs text-slate-500 italic mt-2">No bands yet.</div>
          ) : (
            <ul className="mt-2 space-y-2">
              {draft.bands.map((b) => (
                <li key={b.id} className="grid grid-cols-1 md:grid-cols-5 gap-2 items-center">
                  <input
                    value={b.rangeLabel}
                    onChange={(e) => updateBand(b.id, { rangeLabel: e.target.value })}
                    placeholder="Range label"
                    className="input h-8 text-xs md:col-span-2"
                  />
                  <input
                    value={b.pricingValue}
                    onChange={(e) => updateBand(b.id, { pricingValue: e.target.value })}
                    placeholder="Pricing value (e.g. + USD 5/hr or 1.5x)"
                    className="input h-8 text-xs md:col-span-2"
                  />
                  <div className="text-right">
                    <button
                      type="button"
                      onClick={() => removeBand(b.id)}
                      className="inline-flex items-center justify-center w-7 h-7 rounded-md text-slate-400 hover:text-red-600"
                      title="Remove band"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  );
}

// =============================================================================
// Combination Rules
// =============================================================================

function CombinationsPanel({ contract, onUpdate, readOnly }: PanelProps) {
  const [editor, setEditor] = useState<CombinationRule | null>(null);

  const startAdd = () => {
    setEditor({
      id: `comb-${Date.now()}`,
      scenario: "",
      priorityOrder: [],
      note: "",
    });
  };

  const save = () => {
    if (!editor || !editor.scenario.trim()) return;
    const exists = contract.combinationRules.some((c) => c.id === editor.id);
    const next = exists
      ? contract.combinationRules.map((c) => (c.id === editor.id ? editor : c))
      : [...contract.combinationRules, editor];
    onUpdate({ ...contract, combinationRules: next });
    setEditor(null);
  };

  const del = (cr: CombinationRule) => {
    onUpdate({
      ...contract,
      combinationRules: contract.combinationRules.filter((x) => x.id !== cr.id),
    });
  };

  return (
    <div className="space-y-3">
      <Card
        title={
          <span className="inline-flex items-center gap-2">
            Combination / priority rules
            <Tip>
              Advanced. Use only when independent rules overlap and no direct
              tier exists. If a scenario fits a tier on a day/event set, configure
              it there instead.
            </Tip>
          </span>
        }
        description="Tie-breaking when multiple rules apply."
        actions={
          <Button
            size="sm"
            leftIcon={<Plus size={12} />}
            onClick={startAdd}
            disabled={readOnly}
          >
            Add combination rule
          </Button>
        }
      >
        {contract.combinationRules.length === 0 ? (
          <Empty />
        ) : (
          <ul className="space-y-2">
            {contract.combinationRules.map((cr) => (
              <li key={cr.id} className="rounded-md border border-slate-200 bg-white p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-800">{cr.scenario}</div>
                  {!readOnly && (
                    <div className="inline-flex items-center gap-1 shrink-0">
                      <IconBtn
                        title="Edit"
                        onClick={() =>
                          setEditor({
                            ...cr,
                            priorityOrder: cr.priorityOrder.map((p) => ({ ...p })),
                          })
                        }
                      >
                        <Pencil size={12} />
                      </IconBtn>
                      <IconBtn title="Delete" onClick={() => del(cr)}>
                        <Trash2 size={12} />
                      </IconBtn>
                    </div>
                  )}
                </div>
                <ol className="mt-2 space-y-1 list-decimal pl-5 text-xs text-slate-700">
                  {cr.priorityOrder.map((p, i) => (
                    <li key={i} className="flex justify-between gap-3">
                      <span>{p.rule}</span>
                      <Badge tone="brand">{p.outcome}</Badge>
                    </li>
                  ))}
                </ol>
                {cr.note && (
                  <div className="mt-2 text-[11px] text-slate-500 italic">{cr.note}</div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <CombinationEditor
        draft={editor}
        contract={contract}
        onChange={setEditor}
        onCancel={() => setEditor(null)}
        onSave={save}
      />
    </div>
  );
}

function CombinationEditor({
  draft,
  contract,
  onChange,
  onCancel,
  onSave,
}: {
  draft: CombinationRule | null;
  contract: ContractRecord;
  onChange: (d: CombinationRule) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  if (!draft) return null;
  const isNew = !contract.combinationRules.some((c) => c.id === draft.id);

  const addRow = () => {
    onChange({
      ...draft,
      priorityOrder: [...draft.priorityOrder, { rule: "", outcome: "Use direct tier" }],
    });
  };

  const updateRow = (i: number, patch: Partial<{ rule: string; outcome: CombinationOutcome }>) => {
    onChange({
      ...draft,
      priorityOrder: draft.priorityOrder.map((p, idx) =>
        idx === i ? { ...p, ...patch } : p
      ),
    });
  };

  const removeRow = (i: number) => {
    onChange({
      ...draft,
      priorityOrder: draft.priorityOrder.filter((_, idx) => idx !== i),
    });
  };

  return (
    <Modal
      open
      onClose={onCancel}
      title={isNew ? "Add combination rule" : "Edit combination rule"}
      width="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onSave} disabled={!draft.scenario.trim()}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <LabeledField label="Scenario">
          <input
            value={draft.scenario}
            onChange={(e) => onChange({ ...draft, scenario: e.target.value })}
            placeholder="e.g. Public holiday + OT"
            className="input h-9 text-sm w-full"
          />
        </LabeledField>

        <div className="rounded-md border border-slate-200 p-3">
          <div className="flex items-center justify-between">
            <div className="label">Priority order</div>
            <Button size="sm" leftIcon={<Plus size={12} />} onClick={addRow}>
              Add row
            </Button>
          </div>
          {draft.priorityOrder.length === 0 ? (
            <div className="text-xs text-slate-500 italic mt-2">No rows yet.</div>
          ) : (
            <ul className="mt-2 space-y-2">
              {draft.priorityOrder.map((p, i) => (
                <li key={i} className="grid grid-cols-1 md:grid-cols-5 gap-2 items-center">
                  <input
                    value={p.rule}
                    onChange={(e) => updateRow(i, { rule: e.target.value })}
                    placeholder="Rule"
                    className="input h-8 text-xs md:col-span-3"
                  />
                  <select
                    value={p.outcome}
                    onChange={(e) =>
                      updateRow(i, { outcome: e.target.value as CombinationOutcome })
                    }
                    className="input h-8 text-xs md:col-span-1"
                  >
                    {COMBO_OUTCOMES.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                  <div className="text-right">
                    <button
                      type="button"
                      onClick={() => removeRow(i)}
                      className="inline-flex items-center justify-center w-7 h-7 rounded-md text-slate-400 hover:text-red-600"
                      title="Remove row"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <LabeledField label="Note">
          <input
            value={draft.note ?? ""}
            onChange={(e) => onChange({ ...draft, note: e.target.value })}
            placeholder="Optional note"
            className="input h-9 text-sm w-full"
          />
        </LabeledField>
      </div>
    </Modal>
  );
}

// =============================================================================
// Local helpers
// =============================================================================

function ExpandableDetail({
  title,
  description,
  count,
  open,
  onToggle,
  actions,
  children,
}: {
  title: string;
  description?: string;
  count?: number;
  open: boolean;
  onToggle: () => void;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="panel">
      <header className="flex items-start justify-between gap-3 px-4 sm:px-5 py-3 border-b border-slate-200">
        <button onClick={onToggle} className="flex items-start gap-2 min-w-0 text-left">
          <span className="mt-0.5 text-slate-400">
            {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </span>
          <span>
            <span className="text-[14px] font-semibold text-slate-800 inline-flex items-center gap-2">
              {title}
              {typeof count === "number" && (
                <span className="inline-flex items-center justify-center rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold px-1.5 py-0.5 min-w-[18px]">
                  {count}
                </span>
              )}
            </span>
            {description && (
              <span className="block text-xs text-slate-500 mt-0.5">{description}</span>
            )}
          </span>
        </button>
        {actions && open && <div className="shrink-0">{actions}</div>}
      </header>
      {open && <div className="p-4 sm:p-5">{children}</div>}
    </section>
  );
}

function IconBtn({
  children,
  onClick,
  title,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className="inline-flex items-center justify-center w-6 h-6 rounded-md text-slate-400 hover:text-brand-700 hover:bg-slate-100"
    >
      {children}
    </button>
  );
}

function LabeledField({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="label mb-1">{label}</div>
      {children}
    </div>
  );
}

function Empty() {
  return <div className="text-sm text-slate-500 italic">Nothing configured.</div>;
}
