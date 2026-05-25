import { useState } from "react";
import { Plus, Check, Minus, Tags, Coins, Pencil, Trash2 } from "lucide-react";
import type {
  ContractRecord,
  ServiceLine,
  BillingModel,
  OperationalRecord,
  CurrencyBehavior,
  CurrencyCode,
  SourceLabel,
} from "../../types";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { SourceBadge } from "../ui/SourceBadge";
import { Modal } from "../ui/Modal";
import { Tip } from "../ui/Tip";

const BILLING_MODELS: BillingModel[] = [
  "Hourly or weekly manpower",
  "Daily scheduled",
  "Hourly capped",
  "Monthly retainer",
  "Cost plus",
  "Fixed fee",
];

const OPERATIONAL_RECORDS: OperationalRecord[] = [
  "STS required",
  "Schedule confirmation",
  "Active period only",
  "Receipt/request required",
  "Award batch required",
  "Not required",
];

const CURRENCIES: CurrencyCode[] = ["USD", "GYD", "TTD"];

const SOURCE_LABELS: SourceLabel[] = [
  "Found in document",
  "System interpreted",
  "System default",
  "Needs decision",
  "Added by user",
];

interface Props {
  contract: ContractRecord;
  onUpdate: (next: ContractRecord) => void;
  readOnly?: boolean;
}

export function ServiceLinesTab({ contract, onUpdate, readOnly }: Props) {
  const contractCcy = contract.identity.contractCurrency;
  const anyOverride = contract.serviceLines.some((s) => s.currencyBehavior === "override");

  const [editorOpen, setEditorOpen] = useState(false);
  const [editorDraft, setEditorDraft] = useState<ServiceLine | null>(null);
  const [variantEditor, setVariantEditor] = useState<ServiceLine | null>(null);

  const startAdd = () => {
    setEditorDraft({
      id: `sl-${Date.now()}`,
      name: "",
      category: "",
      billingModel: "Hourly or weekly manpower",
      appliedVariantDimensions: [],
      schedulesApply: false,
      timeRulesApply: true,
      limitsApply: false,
      operationalRecord: "STS required",
      currencyBehavior: "inherit",
      source: "Added by user",
    });
    setEditorOpen(true);
  };

  const startEdit = (sl: ServiceLine) => {
    setEditorDraft({ ...sl });
    setEditorOpen(true);
  };

  const saveServiceLine = () => {
    if (!editorDraft || !editorDraft.name.trim()) return;
    const exists = contract.serviceLines.some((s) => s.id === editorDraft.id);
    const next = exists
      ? contract.serviceLines.map((s) => (s.id === editorDraft.id ? editorDraft : s))
      : [...contract.serviceLines, editorDraft];
    onUpdate({ ...contract, serviceLines: next });
    setEditorOpen(false);
    setEditorDraft(null);
  };

  const deleteServiceLine = (sl: ServiceLine) => {
    onUpdate({
      ...contract,
      serviceLines: contract.serviceLines.filter((s) => s.id !== sl.id),
    });
  };

  const toggleVariantOnLine = (sl: ServiceLine, dimensionId: string) => {
    const has = sl.appliedVariantDimensions.includes(dimensionId);
    const next = has
      ? sl.appliedVariantDimensions.filter((id) => id !== dimensionId)
      : [...sl.appliedVariantDimensions, dimensionId];
    onUpdate({
      ...contract,
      serviceLines: contract.serviceLines.map((s) =>
        s.id === sl.id ? { ...s, appliedVariantDimensions: next } : s
      ),
    });
    // Reflect the change in the open editor too
    setVariantEditor((prev) =>
      prev && prev.id === sl.id ? { ...prev, appliedVariantDimensions: next } : prev
    );
  };

  return (
    <div className="space-y-5">
      <Card
        title={
          <span className="inline-flex items-center gap-2">
            Job roles
            <Tip>
              Normalized roles. Each job role selects which variant dimensions
              apply — variants are not assumed global.
            </Tip>
          </span>
        }
        description={
          anyOverride
            ? `Some roles override currency; others inherit ${contractCcy}.`
            : `All job roles inherit contract currency: ${contractCcy}.`
        }
        actions={
          <Button
            size="sm"
            variant="primary"
            leftIcon={<Plus size={12} />}
            onClick={startAdd}
            disabled={readOnly}
          >
            Add job role
          </Button>
        }
        noPadding
      >
        {contract.serviceLines.length === 0 ? (
          <div className="p-5 text-sm text-slate-500 italic">
            No job roles configured.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr>
                  <th className="table-th">Job role</th>
                  <th className="table-th">Billing model</th>
                  <th className="table-th">Variant dimensions applied</th>
                  <th className="table-th">Schedules</th>
                  <th className="table-th">Time rules</th>
                  <th className="table-th">Limits</th>
                  {anyOverride && <th className="table-th">Currency</th>}
                  <th className="table-th">Operational record</th>
                  <th className="table-th">Source</th>
                  <th className="table-th"></th>
                </tr>
              </thead>
              <tbody>
                {contract.serviceLines.map((s) => {
                  const appliedDims = s.appliedVariantDimensions
                    .map((id) => contract.jobVariantDimensions.find((d) => d.id === id))
                    .filter((d): d is NonNullable<typeof d> => Boolean(d));
                  return (
                    <tr key={s.id} className="row-hover">
                      <td className="table-td">
                        <div className="font-medium text-slate-800">{s.name}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{s.category}</div>
                      </td>
                      <td className="table-td">
                        <Badge tone="brand">{s.billingModel}</Badge>
                      </td>
                      <td className="table-td">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {appliedDims.length === 0 ? (
                            <span className="text-[11px] text-slate-400 italic">No variants</span>
                          ) : (
                            appliedDims.map((d) => (
                              <Badge key={d.id} tone="brand" title={d.description}>
                                <Tags size={10} className="mr-1" />
                                {d.name}
                              </Badge>
                            ))
                          )}
                          {!readOnly && (
                            <button
                              type="button"
                              onClick={() => setVariantEditor({ ...s })}
                              className="inline-flex items-center gap-1 rounded-full border border-dashed border-slate-300 text-slate-500 hover:text-brand-700 hover:border-brand-400 px-1.5 py-0.5 text-[11px] font-medium"
                              title="Edit applied variant dimensions"
                            >
                              <Plus size={10} />
                              Edit variants
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="table-td"><YesNo on={s.schedulesApply} /></td>
                      <td className="table-td"><YesNo on={s.timeRulesApply} /></td>
                      <td className="table-td"><YesNo on={s.limitsApply} /></td>
                      {anyOverride && (
                        <td className="table-td">
                          {s.currencyBehavior === "override" && s.currency ? (
                            <Badge tone="amber" title="Overrides contract currency">
                              <Coins size={10} className="mr-1" />
                              {s.currency} override
                            </Badge>
                          ) : (
                            <span
                              className="inline-flex items-center gap-1 text-[11px] text-slate-500"
                              title={`Inherits contract currency (${contractCcy})`}
                            >
                              <Coins size={10} />
                              {contractCcy} inherited
                            </span>
                          )}
                        </td>
                      )}
                      <td className="table-td">
                        <Badge tone={s.operationalRecord === "Not required" ? "slate" : "violet"}>
                          {s.operationalRecord}
                        </Badge>
                      </td>
                      <td className="table-td">
                        <SourceBadge source={s.source} />
                      </td>
                      <td className="table-td text-right">
                        {!readOnly && (
                          <div className="inline-flex items-center gap-1">
                            <IconBtn title="Edit" onClick={() => startEdit(s)}>
                              <Pencil size={12} />
                            </IconBtn>
                            <IconBtn title="Delete" onClick={() => deleteServiceLine(s)}>
                              <Trash2 size={12} />
                            </IconBtn>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ServiceLineEditorModal
        open={editorOpen}
        draft={editorDraft}
        contract={contract}
        onChange={setEditorDraft}
        onCancel={() => {
          setEditorOpen(false);
          setEditorDraft(null);
        }}
        onSave={saveServiceLine}
      />

      <VariantPickerModal
        sl={variantEditor}
        contract={contract}
        onClose={() => setVariantEditor(null)}
        onToggle={toggleVariantOnLine}
      />
    </div>
  );
}

// =============================================================================
// Editor modal
// =============================================================================

function ServiceLineEditorModal({
  open,
  draft,
  contract,
  onChange,
  onCancel,
  onSave,
}: {
  open: boolean;
  draft: ServiceLine | null;
  contract: ContractRecord;
  onChange: (d: ServiceLine) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  if (!draft) return null;
  const isNew = !contract.serviceLines.some((s) => s.id === draft.id);
  const contractCcy = contract.identity.contractCurrency;

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={isNew ? "Add job role" : `Edit · ${draft.name || "Job role"}`}
      width="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onSave} disabled={!draft.name.trim()}>
            {isNew ? "Add job role" : "Save changes"}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <LabeledField label="Job role name">
          <input
            value={draft.name}
            onChange={(e) => onChange({ ...draft, name: e.target.value })}
            placeholder="e.g. Radio Operator"
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="Service category">
          <input
            value={draft.category}
            onChange={(e) => onChange({ ...draft, category: e.target.value })}
            placeholder="e.g. Offshore crew"
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="Billing model">
          <select
            value={draft.billingModel}
            onChange={(e) => onChange({ ...draft, billingModel: e.target.value as BillingModel })}
            className="input h-9 text-sm"
          >
            {BILLING_MODELS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </LabeledField>
        <LabeledField label="Operational record">
          <select
            value={draft.operationalRecord}
            onChange={(e) =>
              onChange({ ...draft, operationalRecord: e.target.value as OperationalRecord })
            }
            className="input h-9 text-sm"
          >
            {OPERATIONAL_RECORDS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </LabeledField>

        <div className="md:col-span-2 grid grid-cols-3 gap-3">
          <ToggleField
            label="Schedules apply"
            on={draft.schedulesApply}
            onChange={(v) => onChange({ ...draft, schedulesApply: v })}
          />
          <ToggleField
            label="Time rules apply"
            on={draft.timeRulesApply}
            onChange={(v) => onChange({ ...draft, timeRulesApply: v })}
          />
          <ToggleField
            label="Limits apply"
            on={draft.limitsApply}
            onChange={(v) => onChange({ ...draft, limitsApply: v })}
          />
        </div>

        <div className="md:col-span-2 rounded-md border border-slate-200 p-3 space-y-2">
          <div className="label inline-flex items-center gap-1">
            Currency behavior
            <Tip>
              Inherit uses the contract currency ({contractCcy}). Override picks
              a different currency for this job role.
            </Tip>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <RadioOption
              checked={draft.currencyBehavior === "inherit"}
              onChange={() =>
                onChange({ ...draft, currencyBehavior: "inherit", currency: undefined })
              }
              label={`Inherits contract currency (${contractCcy})`}
            />
            <RadioOption
              checked={draft.currencyBehavior === "override"}
              onChange={() =>
                onChange({
                  ...draft,
                  currencyBehavior: "override",
                  currency:
                    draft.currency ?? (CURRENCIES.find((c) => c !== contractCcy) ?? "GYD"),
                })
              }
              label="Overrides contract currency"
            />
            {draft.currencyBehavior === "override" && (
              <select
                value={draft.currency ?? CURRENCIES[0]}
                onChange={(e) =>
                  onChange({ ...draft, currency: e.target.value as CurrencyCode })
                }
                className="input h-8 text-xs w-24"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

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

      <div className="mt-3 text-[11px] text-slate-500">
        Variant dimensions are managed via the <em>Edit variants</em> button on each row.
      </div>
    </Modal>
  );
}

// =============================================================================
// Variant picker modal
// =============================================================================

function VariantPickerModal({
  sl,
  contract,
  onClose,
  onToggle,
}: {
  sl: ServiceLine | null;
  contract: ContractRecord;
  onClose: () => void;
  onToggle: (sl: ServiceLine, dimensionId: string) => void;
}) {
  if (!sl) return null;
  return (
    <Modal
      open={Boolean(sl)}
      onClose={onClose}
      title={`Variant dimensions · ${sl.name}`}
      description="Select the dimensions that differentiate base pay for this line."
      width="md"
      footer={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      {contract.jobVariantDimensions.length === 0 ? (
        <div className="text-sm text-slate-500 italic">
          No variant dimensions defined for this contract yet. Add them in the Job
          Variants tab.
        </div>
      ) : (
        <ul className="space-y-2">
          {contract.jobVariantDimensions.map((d) => {
            const checked = sl.appliedVariantDimensions.includes(d.id);
            return (
              <li
                key={d.id}
                className="flex items-start justify-between gap-3 rounded-md border border-slate-200 p-2.5"
              >
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggle(sl, d.id)}
                    className="mt-1"
                  />
                  <div>
                    <div className="text-sm font-medium text-slate-800">{d.name}</div>
                    {d.description && (
                      <div className="text-[11px] text-slate-500">{d.description}</div>
                    )}
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {d.options.length} option{d.options.length === 1 ? "" : "s"}
                    </div>
                  </div>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}

// =============================================================================
// Small primitives
// =============================================================================

function YesNo({ on }: { on: boolean }) {
  return on ? (
    <span className="inline-flex items-center gap-1 text-emerald-700 text-xs font-medium">
      <Check size={12} /> Yes
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-slate-400 text-xs">
      <Minus size={12} /> No
    </span>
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
      className="inline-flex items-center justify-center w-7 h-7 rounded-md text-slate-500 hover:text-brand-700 hover:bg-slate-100"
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

function ToggleField({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 rounded-md border border-slate-200 px-2.5 py-2 text-sm">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span className="text-slate-700">{label}</span>
    </label>
  );
}

function RadioOption({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
      <input type="radio" checked={checked} onChange={onChange} />
      {label}
    </label>
  );
}
