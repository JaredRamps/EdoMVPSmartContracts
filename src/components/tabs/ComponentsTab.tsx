import { Fragment, useState } from "react";
import {
  Plus,
  BookOpen,
  X,
  Coins,
  ArrowRightLeft,
  Info,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import type {
  ContractRecord,
  ComponentClass,
  ComponentValueShape,
  ContractComponentConfig,
  CurrencyCode,
  EntryBehavior,
  LibraryComponent,
  SourceLabel,
} from "../../types";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { SourceBadge } from "../ui/SourceBadge";
import { Modal } from "../ui/Modal";
import { Popover } from "../ui/Popover";
import { Tip } from "../ui/Tip";
import { COMPONENT_LIBRARY } from "../../data/library";

const classTone: Record<ComponentClass, "brand" | "violet" | "amber"> = {
  "Workforce-related": "brand",
  "Ad hoc": "violet",
  "Requires review": "amber",
};

const CURRENCIES: CurrencyCode[] = ["USD", "GYD", "TTD"];

const COMPONENT_CLASSES: ComponentClass[] = [
  "Workforce-related",
  "Ad hoc",
  "Requires review",
];

const ENTRY_BEHAVIORS: EntryBehavior[] = [
  "Included in rate build-up",
  "Auto-add from work context",
  "Manual award/adjustment entry",
  "Award batch import",
  "Ad hoc request / receipt workflow",
  "Bonus allocation workflow",
  "Classification required",
];

const SHAPES: ComponentValueShape[] = ["fixed", "rate", "pool", "markup"];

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

export function ComponentsTab({ contract, onUpdate, readOnly }: Props) {
  const [libOpen, setLibOpen] = useState(false);
  const [editor, setEditor] = useState<ContractComponentConfig | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const contractCcy = contract.identity.contractCurrency;

  const grouped: Record<ComponentClass, ContractComponentConfig[]> = {
    "Workforce-related": [],
    "Ad hoc": [],
    "Requires review": [],
  };
  contract.components.forEach((c) => grouped[c.className].push(c));

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const startCreateNew = () => {
    setEditor({
      id: `comp-${Date.now()}`,
      componentId: "custom",
      componentName: "",
      className: "Workforce-related",
      entry: "Included in rate build-up",
      value: "",
      unit: "",
      enabledForDownstream: true,
      source: "Added by user",
      valueShape: "fixed",
      valueAmount: undefined,
      valueCurrency: contractCcy,
    });
  };

  const addFromLibrary = (lib: LibraryComponent) => {
    const config: ContractComponentConfig = {
      id: `comp-${Date.now()}`,
      componentId: lib.id,
      componentName: lib.name,
      className: lib.defaultClass,
      entry: lib.defaultEntry,
      value: "",
      unit: "",
      enabledForDownstream: true,
      source: "Added by user",
      valueShape: defaultShapeForLibrary(lib),
      valueCurrency: contractCcy,
    };
    onUpdate({ ...contract, components: [...contract.components, config] });
    setLibOpen(false);
    // open the editor immediately so the user can fill in value
    setEditor(config);
  };

  const saveComponent = () => {
    if (!editor || !editor.componentName.trim()) return;
    const exists = contract.components.some((c) => c.id === editor.id);
    const next = exists
      ? contract.components.map((c) => (c.id === editor.id ? editor : c))
      : [...contract.components, editor];
    onUpdate({ ...contract, components: next });
    setEditor(null);
  };

  const deleteComponent = (c: ContractComponentConfig) => {
    onUpdate({ ...contract, components: contract.components.filter((x) => x.id !== c.id) });
  };

  return (
    <div className="space-y-5">
      <Card
        title={
          <span className="inline-flex items-center gap-2">
            Components
            <Tip>
              Values inherit the contract currency unless set explicitly.
              Receipt/markup components convert via the referenced ROE setup.
            </Tip>
          </span>
        }
        description={`Configured from the shared library. Default currency: ${contractCcy}.`}
        actions={
          <div className="flex items-center gap-2">
            <Button size="sm" leftIcon={<BookOpen size={12} />} onClick={() => setLibOpen(true)}>
              Add from library
            </Button>
            <Button
              size="sm"
              variant="primary"
              leftIcon={<Plus size={12} />}
              onClick={startCreateNew}
              disabled={readOnly}
            >
              Create new
            </Button>
          </div>
        }
        noPadding
      >
        {contract.components.length === 0 ? (
          <div className="p-5 text-sm text-slate-500 italic">
            No components configured.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr>
                  <th className="table-th w-8"></th>
                  <th className="table-th">Component</th>
                  <th className="table-th">Class</th>
                  <th className="table-th">Entry behavior</th>
                  <th className="table-th">Value</th>
                  <th className="table-th">Unit</th>
                  <th className="table-th">Downstream</th>
                  <th className="table-th">Source</th>
                  <th className="table-th"></th>
                </tr>
              </thead>
              <tbody>
                {COMPONENT_CLASSES.map((klass) =>
                  grouped[klass].length === 0 ? null : (
                    <Fragment key={`group-${klass}`}>
                      <tr>
                        <td
                          colSpan={9}
                          className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 bg-slate-50 border-y border-slate-200"
                        >
                          {klass}
                        </td>
                      </tr>
                      {grouped[klass].map((c) => {
                        const isExpanded = expanded.has(c.id);
                        return (
                          <Fragment key={c.id}>
                            <tr className="row-hover">
                              <td className="table-td">
                                <button
                                  type="button"
                                  onClick={() => toggleExpand(c.id)}
                                  className="text-slate-400 hover:text-slate-700"
                                  title={isExpanded ? "Collapse details" : "Expand details"}
                                >
                                  {isExpanded ? (
                                    <ChevronDown size={14} />
                                  ) : (
                                    <ChevronRight size={14} />
                                  )}
                                </button>
                              </td>
                              <td className="table-td font-medium text-slate-800">
                                {c.componentName}
                              </td>
                              <td className="table-td">
                                <Badge tone={classTone[c.className]}>{c.className}</Badge>
                              </td>
                              <td className="table-td">
                                <Badge tone="slate">{c.entry}</Badge>
                              </td>
                              <td className="table-td">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono">{c.value || "—"}</span>
                                  <ComponentCurrencyAffordance
                                    c={c}
                                    contractCcy={contractCcy}
                                    roeSetupName={contract.identity.roeSetup.setupName}
                                  />
                                </div>
                              </td>
                              <td className="table-td">{c.unit}</td>
                              <td className="table-td">
                                <Badge tone={c.enabledForDownstream ? "green" : "slate"}>
                                  {c.enabledForDownstream ? "Enabled" : "Disabled"}
                                </Badge>
                              </td>
                              <td className="table-td">
                                <SourceBadge source={c.source} evidence={c.evidence} />
                              </td>
                              <td className="table-td text-right">
                                {!readOnly && (
                                  <div className="inline-flex items-center gap-1">
                                    <IconBtn title="Edit" onClick={() => setEditor({ ...c })}>
                                      <Pencil size={12} />
                                    </IconBtn>
                                    <IconBtn title="Delete" onClick={() => deleteComponent(c)}>
                                      <Trash2 size={12} />
                                    </IconBtn>
                                  </div>
                                )}
                              </td>
                            </tr>
                            {isExpanded && (
                              <tr>
                                <td colSpan={9} className="px-4 py-3 bg-slate-50/40 border-b border-slate-100">
                                  <ExpandedDetails c={c} contractCcy={contractCcy} />
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </Fragment>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Library modal */}
      <Modal
        open={libOpen}
        onClose={() => setLibOpen(false)}
        title="Component library"
        description="Selecting a component adds it to this contract with its defaults."
        width="lg"
        footer={
          <Button variant="ghost" leftIcon={<X size={14} />} onClick={() => setLibOpen(false)}>
            Close
          </Button>
        }
      >
        <div className="overflow-x-auto -mx-1">
          <table className="min-w-full">
            <thead>
              <tr>
                <th className="table-th">Component</th>
                <th className="table-th">Category</th>
                <th className="table-th">Default class</th>
                <th className="table-th">Default entry</th>
                <th className="table-th">Action</th>
              </tr>
            </thead>
            <tbody>
              {COMPONENT_LIBRARY.map((c) => (
                <tr key={c.id} className="row-hover">
                  <td className="table-td font-medium text-slate-800">{c.name}</td>
                  <td className="table-td">{c.category}</td>
                  <td className="table-td">
                    <Badge tone={classTone[c.defaultClass]}>{c.defaultClass}</Badge>
                  </td>
                  <td className="table-td">
                    <Badge tone="slate">{c.defaultEntry}</Badge>
                  </td>
                  <td className="table-td">
                    <Button
                      size="sm"
                      variant="primary"
                      leftIcon={<Plus size={12} />}
                      onClick={() => addFromLibrary(c)}
                      disabled={readOnly}
                    >
                      Add
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>

      <ComponentEditor
        draft={editor}
        contract={contract}
        onChange={setEditor}
        onCancel={() => setEditor(null)}
        onSave={saveComponent}
      />
    </div>
  );
}

// =============================================================================
// Expanded details (per row)
// =============================================================================

function ExpandedDetails({
  c,
  contractCcy,
}: {
  c: ContractComponentConfig;
  contractCcy: CurrencyCode;
}) {
  return (
    <dl className="grid grid-cols-1 md:grid-cols-4 gap-x-6 gap-y-2 text-[12px]">
      <KV label="Shape" value={c.valueShape ?? "—"} />
      <KV label="Amount" value={typeof c.valueAmount === "number" ? c.valueAmount : "—"} />
      <KV
        label="Value currency"
        value={c.valueCurrency ?? `(inherits ${contractCcy})`}
      />
      <KV label="Markup %" value={typeof c.markupPercent === "number" ? `${c.markupPercent}%` : "—"} />
      <KV
        label="Source-currency receipts allowed"
        value={c.sourceCurrencyAllowed ? "Yes" : "No"}
      />
      <KV label="Evidence" value={c.evidence ?? "—"} />
      <KV label="Component ID" value={c.componentId} />
      <KV
        label="Downstream"
        value={c.enabledForDownstream ? "Enabled" : "Disabled"}
      />
    </dl>
  );
}

function KV({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </div>
      <div className="text-sm text-slate-800 mt-0.5">{value}</div>
    </div>
  );
}

// =============================================================================
// Component editor modal
// =============================================================================

function ComponentEditor({
  draft,
  contract,
  onChange,
  onCancel,
  onSave,
}: {
  draft: ContractComponentConfig | null;
  contract: ContractRecord;
  onChange: (d: ContractComponentConfig) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  if (!draft) return null;
  const isNew = !contract.components.some((c) => c.id === draft.id);
  const contractCcy = contract.identity.contractCurrency;

  const showAmount =
    draft.valueShape === "fixed" ||
    draft.valueShape === "rate" ||
    draft.valueShape === "pool";

  return (
    <Modal
      open
      onClose={onCancel}
      title={isNew ? "Create new component" : `Edit · ${draft.componentName}`}
      width="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={onSave}
            disabled={!draft.componentName.trim()}
          >
            Save
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <LabeledField label="Component name">
          <input
            value={draft.componentName}
            onChange={(e) => onChange({ ...draft, componentName: e.target.value })}
            placeholder="e.g. P2P Award"
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="Class">
          <select
            value={draft.className}
            onChange={(e) =>
              onChange({ ...draft, className: e.target.value as ComponentClass })
            }
            className="input h-9 text-sm"
          >
            {COMPONENT_CLASSES.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </LabeledField>
        <LabeledField label="Entry behavior">
          <select
            value={draft.entry}
            onChange={(e) => onChange({ ...draft, entry: e.target.value as EntryBehavior })}
            className="input h-9 text-sm"
          >
            {ENTRY_BEHAVIORS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </LabeledField>
        <LabeledField
          label={
            <span className="inline-flex items-center gap-1">
              Shape
              <Tip>
                fixed = one-off amount · rate = per-unit · pool = allocated
                downstream · markup = % over a receipt
              </Tip>
            </span>
          }
        >
          <select
            value={draft.valueShape ?? "fixed"}
            onChange={(e) =>
              onChange({ ...draft, valueShape: e.target.value as ComponentValueShape })
            }
            className="input h-9 text-sm"
          >
            {SHAPES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </LabeledField>

        {showAmount && (
          <>
            <LabeledField label="Amount">
              <input
                type="number"
                min={0}
                step={0.01}
                value={draft.valueAmount ?? ""}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    valueAmount:
                      e.target.value === "" ? undefined : parseFloat(e.target.value),
                  })
                }
                className="input h-9 text-sm"
              />
            </LabeledField>
            <LabeledField label={`Value currency (default ${contractCcy})`}>
              <select
                value={draft.valueCurrency ?? contractCcy}
                onChange={(e) =>
                  onChange({ ...draft, valueCurrency: e.target.value as CurrencyCode })
                }
                className="input h-9 text-sm"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </LabeledField>
          </>
        )}

        {draft.valueShape === "markup" && (
          <>
            <LabeledField label="Markup %">
              <input
                type="number"
                min={0}
                step={0.1}
                value={draft.markupPercent ?? ""}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    markupPercent:
                      e.target.value === "" ? undefined : parseFloat(e.target.value),
                  })
                }
                className="input h-9 text-sm"
              />
            </LabeledField>
            <LabeledField label="Source-currency receipts allowed">
              <select
                value={draft.sourceCurrencyAllowed ? "yes" : "no"}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    sourceCurrencyAllowed: e.target.value === "yes",
                  })
                }
                className="input h-9 text-sm"
              >
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            </LabeledField>
          </>
        )}

        <LabeledField label="Display value (free text)">
          <input
            value={draft.value}
            onChange={(e) => onChange({ ...draft, value: e.target.value })}
            placeholder='e.g. "USD 50", "Cost +5%", "USD 6,300 pool"'
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="Unit">
          <input
            value={draft.unit}
            onChange={(e) => onChange({ ...draft, unit: e.target.value })}
            placeholder='e.g. "per item", "per hour", "% markup"'
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="Downstream enabled">
          <select
            value={draft.enabledForDownstream ? "yes" : "no"}
            onChange={(e) =>
              onChange({ ...draft, enabledForDownstream: e.target.value === "yes" })
            }
            className="input h-9 text-sm"
          >
            <option value="yes">Yes</option>
            <option value="no">No</option>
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

        <div className="md:col-span-2">
          <LabeledField label="Review / evidence note">
            <input
              value={draft.evidence ?? ""}
              onChange={(e) =>
                onChange({ ...draft, evidence: e.target.value || undefined })
              }
              placeholder="Optional note linking evidence or clarifying treatment"
              className="input h-9 text-sm w-full"
            />
          </LabeledField>
        </div>
      </div>
    </Modal>
  );
}

// =============================================================================
// Helpers
// =============================================================================

function defaultShapeForLibrary(lib: LibraryComponent): ComponentValueShape {
  if (lib.category === "Bonus pool") return "pool";
  if (lib.defaultEntry === "Ad hoc request / receipt workflow") return "markup";
  if (lib.category === "Pay component") return "rate";
  return "fixed";
}

function ComponentCurrencyAffordance({
  c,
  contractCcy,
  roeSetupName,
}: {
  c: ContractComponentConfig;
  contractCcy: string;
  roeSetupName?: string;
}) {
  const isReceiptMarkup = c.valueShape === "markup" && c.sourceCurrencyAllowed;

  if (isReceiptMarkup) {
    return (
      <Popover
        width={320}
        trigger={
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 text-slate-500 hover:border-brand-300 hover:text-brand-700 px-1.5 py-0.5 text-[11px] font-medium"
            title="Source-currency and ROE handling"
          >
            <ArrowRightLeft size={10} />
            Source / ROE
          </button>
        }
      >
        <div className="space-y-2 text-[12px] text-slate-700">
          <div className="font-semibold text-slate-800 inline-flex items-center gap-1">
            <Info size={12} className="text-brand-700" />
            Source currency &amp; conversion
          </div>
          <div>
            Receipt amount and source currency are entered at request/receipt
            time. If they differ from the contract currency (
            <span className="font-medium text-slate-800">{contractCcy}</span>),
            the referenced ROE setup converts the amount before the markup is
            applied.
          </div>
          <div className="rounded-md bg-slate-50 border border-slate-200 p-2 text-[11px] leading-snug">
            <div>
              Markup: <span className="font-mono">+{c.markupPercent ?? 0}%</span>
            </div>
            <div className="mt-0.5">
              ROE setup:{" "}
              <span className="font-medium text-slate-800">
                {roeSetupName ?? "—"}
              </span>
            </div>
          </div>
          <div className="text-[11px] text-slate-500 italic">
            Try it in the Contract Rule Tester.
          </div>
        </div>
      </Popover>
    );
  }

  if (c.valueCurrency) {
    const isOverride = c.valueCurrency !== contractCcy;
    return isOverride ? (
      <Badge tone="amber" title="Value uses a non-contract currency">
        <Coins size={10} className="mr-1" />
        {c.valueCurrency} override
      </Badge>
    ) : (
      <span
        className="inline-flex items-center gap-1 text-[11px] text-slate-500"
        title={`Value in contract currency (${contractCcy})`}
      >
        <Coins size={10} />
        {c.valueCurrency} inherited
      </span>
    );
  }

  return null;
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
