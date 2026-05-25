import { useMemo, useState } from "react";
import { Plus, Filter, Layers, Coins, Pencil, Trash2 } from "lucide-react";
import type {
  ContractRecord,
  CurrencyCode,
  RateRow,
  SourceLabel,
} from "../../types";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { Popover } from "../ui/Popover";
import { SourceBadge } from "../ui/SourceBadge";
import { Modal } from "../ui/Modal";
import { Tip } from "../ui/Tip";
import { VariantChips } from "../contract/VariantChips";
import { buildMatrix, type MatrixRow } from "../contract/rateMatrixModel";

const BASIS: RateRow["basis"][] = [
  "Per hour",
  "Per day",
  "Per week",
  "Per month",
  "Per item",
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

export function RateMatrixTab({ contract, onUpdate, readOnly }: Props) {
  const [filterSL, setFilterSL] = useState<string>("__all__");
  const [showMissing, setShowMissing] = useState(true);
  const [editor, setEditor] = useState<{
    draft: RateRow;
    isNew: boolean;
  } | null>(null);

  const matrix = useMemo(() => buildMatrix(contract, showMissing), [contract, showMissing]);
  const filtered = useMemo(
    () => matrix.filter((m) => filterSL === "__all__" || m.expected.serviceLineId === filterSL),
    [matrix, filterSL]
  );

  const configuredCount = filtered.filter((m) => m.rate).length;
  const placeholderCount = filtered.length - configuredCount;

  const contractCcy = contract.identity.contractCurrency;
  const anyOverride = contract.serviceLines.some((s) => s.currencyBehavior === "override");

  const startAddRate = () => {
    const sl = contract.serviceLines[0];
    if (!sl) return;
    setEditor({
      isNew: true,
      draft: {
        id: `rate-${Date.now()}`,
        serviceLineId: sl.id,
        variantChips: [],
        scheduleId: undefined,
        basis: "Per hour",
        rate: null,
        currency:
          sl.currencyBehavior === "override" && sl.currency
            ? sl.currency
            : contractCcy,
        source: "Added by user",
      },
    });
  };

  const startConfigurePlaceholder = (row: MatrixRow) => {
    const sl = contract.serviceLines.find((s) => s.id === row.expected.serviceLineId);
    setEditor({
      isNew: true,
      draft: {
        id: `rate-${Date.now()}`,
        serviceLineId: row.expected.serviceLineId,
        variantChips: row.expected.chips,
        scheduleId: row.expected.scheduleId,
        basis: "Per hour",
        rate: null,
        currency:
          sl?.currencyBehavior === "override" && sl.currency
            ? sl.currency
            : contractCcy,
        source: "Added by user",
      },
    });
  };

  const startEditRate = (rate: RateRow) => {
    setEditor({ isNew: false, draft: { ...rate, variantChips: [...rate.variantChips] } });
  };

  const saveRate = () => {
    if (!editor) return;
    const exists = contract.rateRows.some((r) => r.id === editor.draft.id);
    const nextRows = exists
      ? contract.rateRows.map((r) => (r.id === editor.draft.id ? editor.draft : r))
      : [...contract.rateRows, editor.draft];
    onUpdate({ ...contract, rateRows: nextRows });
    setEditor(null);
  };

  const deleteRate = (rate: RateRow) => {
    onUpdate({ ...contract, rateRows: contract.rateRows.filter((r) => r.id !== rate.id) });
  };

  return (
    <div className="space-y-4">
      <Card
        title={
          <span className="inline-flex items-center gap-2">
            Customer Rate Matrix
            <Tip>
              Rows are derived from each job role's variant + schedule
              selections. Rates inherit the contract currency unless a job role
              overrides it.
            </Tip>
          </span>
        }
        description={
          anyOverride
            ? `${configuredCount} configured · ${placeholderCount} not yet priced.`
            : `${configuredCount} configured · ${placeholderCount} not yet priced. All rows inherit ${contractCcy}.`
        }
        actions={
          <div className="flex items-center gap-2">
            <div className="relative">
              <Filter
                size={12}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <select
                value={filterSL}
                onChange={(e) => setFilterSL(e.target.value)}
                className="input pl-7 pr-2 h-8 text-xs w-56"
              >
                <option value="__all__">All job roles</option>
                {contract.serviceLines.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 select-none">
              <input
                type="checkbox"
                checked={showMissing}
                onChange={(e) => setShowMissing(e.target.checked)}
                className="rounded border-slate-300 text-brand-700 focus:ring-brand-500/30"
              />
              Show missing combinations
            </label>
            <Button
              size="sm"
              variant="primary"
              leftIcon={<Plus size={12} />}
              onClick={startAddRate}
              disabled={readOnly || contract.serviceLines.length === 0}
            >
              Add rate
            </Button>
          </div>
        }
        noPadding
      >
        {filtered.length === 0 ? (
          <div className="p-5 text-sm text-slate-500 italic">No rows for this filter.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr>
                  <th className="table-th">Job role</th>
                  <th className="table-th">Variant chips</th>
                  <th className="table-th">Schedule</th>
                  <th className="table-th">Basis</th>
                  <th className="table-th">Rate</th>
                  {anyOverride && <th className="table-th">Currency</th>}
                  <th className="table-th">Time pricing</th>
                  <th className="table-th">Source</th>
                  <th className="table-th"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <MatrixRowView
                    key={row.expected.key}
                    row={row}
                    contract={contract}
                    showCurrencyColumn={anyOverride}
                    readOnly={readOnly}
                    onAddPlaceholder={() => startConfigurePlaceholder(row)}
                    onEdit={(r) => startEditRate(r)}
                    onDelete={(r) => deleteRate(r)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <RateEditor
        editor={editor}
        contract={contract}
        onChange={(d) => setEditor((prev) => (prev ? { ...prev, draft: d } : prev))}
        onCancel={() => setEditor(null)}
        onSave={saveRate}
      />
    </div>
  );
}

function MatrixRowView({
  row,
  contract,
  showCurrencyColumn,
  readOnly,
  onAddPlaceholder,
  onEdit,
  onDelete,
}: {
  row: MatrixRow;
  contract: ContractRecord;
  showCurrencyColumn: boolean;
  readOnly?: boolean;
  onAddPlaceholder: () => void;
  onEdit: (r: RateRow) => void;
  onDelete: (r: RateRow) => void;
}) {
  const sl = contract.serviceLines.find((s) => s.id === row.expected.serviceLineId);
  const sched = row.expected.scheduleId
    ? contract.schedules.find((s) => s.id === row.expected.scheduleId)
    : undefined;
  const isPlaceholder = !row.rate;
  const contractCcy = contract.identity.contractCurrency;

  const slCurrency =
    sl?.currencyBehavior === "override" && sl.currency ? sl.currency : undefined;
  const effectiveCcy = slCurrency ?? row.rate?.currency ?? contractCcy;
  const isOverride = effectiveCcy !== contractCcy;

  return (
    <tr className={["row-hover", isPlaceholder ? "bg-slate-50/40" : ""].join(" ")}>
      <td className="table-td font-medium text-slate-800">{sl?.name ?? "—"}</td>
      <td className="table-td">
        <VariantChips
          chips={row.expected.chips}
          dimensions={contract.jobVariantDimensions}
          serviceLine={sl}
        />
      </td>
      <td className="table-td">
        {sched ? (
          <Badge tone="sky">{sched.scheduleName}</Badge>
        ) : (
          <span className="text-[11px] text-slate-400">No schedule</span>
        )}
      </td>
      <td className="table-td">
        {row.rate?.basis ?? <span className="text-[11px] text-slate-400">—</span>}
      </td>
      <td className="table-td">
        {row.rate ? (
          <span className="font-mono text-slate-800">
            {row.rate.rate == null ? (
              <span className="text-slate-400">—</span>
            ) : (
              row.rate.rate.toLocaleString(undefined, {
                minimumFractionDigits: effectiveCcy === "GYD" ? 0 : 2,
                maximumFractionDigits: 2,
              })
            )}
          </span>
        ) : (
          !readOnly && (
            <button
              type="button"
              onClick={onAddPlaceholder}
              className="inline-flex items-center gap-1 text-[11px] text-brand-700 hover:underline font-medium"
            >
              <Plus size={10} />
              Add missing rate
            </button>
          )
        )}
      </td>
      {showCurrencyColumn && (
        <td className="table-td">
          {isOverride ? (
            <Badge
              tone="amber"
              title={`Job role overrides contract currency (${contractCcy})`}
            >
              <Coins size={10} className="mr-1" />
              {effectiveCcy} override
            </Badge>
          ) : (
            <span
              className="inline-flex items-center gap-1 text-[11px] text-slate-500"
              title={`Inherits contract currency (${contractCcy})`}
            >
              <Coins size={10} />
              {effectiveCcy} inherited
            </span>
          )}
        </td>
      )}
      <td className="table-td">
        {row.rate?.relatedTimePricing ? (
          <Popover
            width={300}
            trigger={
              <Badge tone="violet">
                <Layers size={10} className="mr-1" />
                {row.rate.relatedTimePricing.summary}
              </Badge>
            }
          >
            <div className="space-y-1.5">
              <div className="font-semibold text-slate-800 text-[12px]">
                Related time pricing
              </div>
              <ul className="space-y-1">
                {row.rate.relatedTimePricing.tiers.map((t, i) => (
                  <li key={i} className="flex items-center justify-between gap-3">
                    <span>{t.label}</span>
                    <span className="font-mono text-slate-700">{t.multiplier}</span>
                  </li>
                ))}
              </ul>
              <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                Defined in <em>Time Rules &amp; Work Conditions</em>.
              </div>
            </div>
          </Popover>
        ) : (
          <span className="text-[11px] text-slate-400">No tiers</span>
        )}
      </td>
      <td className="table-td">
        {row.rate ? (
          <SourceBadge source={row.rate.source} />
        ) : (
          <Badge
            tone="slate"
            title="Row derived from service-line variant + schedule selections; not yet priced"
          >
            Derived placeholder
          </Badge>
        )}
      </td>
      <td className="table-td text-right">
        {!readOnly && row.rate && (
          <div className="inline-flex items-center gap-1">
            <IconBtn title="Edit rate" onClick={() => onEdit(row.rate!)}>
              <Pencil size={12} />
            </IconBtn>
            <IconBtn title="Delete rate" onClick={() => onDelete(row.rate!)}>
              <Trash2 size={12} />
            </IconBtn>
          </div>
        )}
      </td>
    </tr>
  );
}

// =============================================================================
// Rate editor modal
// =============================================================================

function RateEditor({
  editor,
  contract,
  onChange,
  onCancel,
  onSave,
}: {
  editor: { draft: RateRow; isNew: boolean } | null;
  contract: ContractRecord;
  onChange: (d: RateRow) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  if (!editor) return null;
  const { draft, isNew } = editor;
  const sl = contract.serviceLines.find((s) => s.id === draft.serviceLineId);
  const appliedDims = sl?.appliedVariantDimensions ?? [];
  const slSchedules = sl?.schedulesApply
    ? contract.schedules.filter((s) => s.serviceLineId === sl.id)
    : [];

  const setVariantOption = (dimensionId: string, optionId: string) => {
    const next = draft.variantChips.filter((c) => c.dimensionId !== dimensionId);
    if (optionId) next.push({ dimensionId, optionId });
    onChange({ ...draft, variantChips: next });
  };

  return (
    <Modal
      open
      onClose={onCancel}
      title={isNew ? "Add rate row" : "Edit rate row"}
      width="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onSave}>
            {isNew ? "Add rate" : "Save changes"}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <LabeledField label="Job role">
          <select
            value={draft.serviceLineId}
            onChange={(e) =>
              onChange({ ...draft, serviceLineId: e.target.value, variantChips: [] })
            }
            className="input h-9 text-sm"
          >
            {contract.serviceLines.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </LabeledField>
        <LabeledField label="Schedule">
          {slSchedules.length === 0 ? (
            <div className="text-xs text-slate-500 italic h-9 flex items-center">
              No schedules apply to this job role.
            </div>
          ) : (
            <select
              value={draft.scheduleId ?? ""}
              onChange={(e) =>
                onChange({ ...draft, scheduleId: e.target.value || undefined })
              }
              className="input h-9 text-sm"
            >
              <option value="">(none)</option>
              {slSchedules.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.scheduleName}
                </option>
              ))}
            </select>
          )}
        </LabeledField>

        {appliedDims.length > 0 && (
          <div className="md:col-span-2 rounded-md border border-slate-200 p-3">
            <div className="label mb-2">Variant options for this row</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {appliedDims.map((dimId) => {
                const dim = contract.jobVariantDimensions.find((d) => d.id === dimId);
                if (!dim) return null;
                const sel = draft.variantChips.find((c) => c.dimensionId === dimId);
                return (
                  <div key={dim.id}>
                    <div className="text-[11px] text-slate-500 mb-1">{dim.name}</div>
                    <select
                      value={(sel?.optionId as string | undefined) ?? ""}
                      onChange={(e) => setVariantOption(dim.id, e.target.value)}
                      className="input h-8 text-xs w-full"
                    >
                      <option value="">(any)</option>
                      {dim.options.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <LabeledField label="Basis">
          <select
            value={draft.basis}
            onChange={(e) => onChange({ ...draft, basis: e.target.value as RateRow["basis"] })}
            className="input h-9 text-sm"
          >
            {BASIS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </LabeledField>
        <LabeledField label="Rate (numeric)">
          <input
            type="number"
            min={0}
            step={0.01}
            value={draft.rate ?? ""}
            onChange={(e) =>
              onChange({
                ...draft,
                rate: e.target.value === "" ? null : parseFloat(e.target.value),
              })
            }
            placeholder="e.g. 32.75"
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField
          label={
            <span className="inline-flex items-center gap-1">
              Currency
              <Tip>
                If the job role inherits the contract currency, this defaults to
                the contract currency.
              </Tip>
            </span>
          }
        >
          <select
            value={draft.currency}
            onChange={(e) => onChange({ ...draft, currency: e.target.value as CurrencyCode })}
            className="input h-9 text-sm"
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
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
