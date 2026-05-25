import { useState } from "react";
import {
  Building2,
  Globe,
  FileText,
  Banknote,
  Scroll,
  Plus,
  Coins,
  ArrowRightLeft,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import type {
  ContractRecord,
  ContractReference,
  CurrencyCode,
  ReviewFlag,
  RoeSetup,
  RoeSetupId,
  RoeSetupKind,
  SourceLabel,
} from "../../types";
import { Card } from "../ui/Card";
import { SourceBadge } from "../ui/SourceBadge";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Tip } from "../ui/Tip";
import { CUSTOMERS } from "../../data/customers";
import {
  ROE_SETUP_CATALOG,
  CUSTOMER_ACCOUNTING_DEFAULTS,
} from "../../data/roeSetups";

const ROE_KIND_LABEL: Record<RoeSetupKind, string> = {
  "none-required": "None required",
  "customer-default": "Use customer / accounting default",
  selected: "Use selected ROE setup",
  "needs-decision": "Needs decision",
};

const REFERENCE_TYPES: ContractReference["type"][] = [
  "Agreement number",
  "Work order",
  "Quote number",
  "Rate sheet reference",
  "Service order",
  "PO",
  "Email approval reference",
];

const SOURCE_LABELS: SourceLabel[] = [
  "Found in document",
  "System interpreted",
  "System default",
  "Needs decision",
  "Added by user",
];

const CURRENCIES: CurrencyCode[] = ["USD", "GYD", "TTD"];

interface Props {
  contract: ContractRecord;
  onUpdate: (next: ContractRecord) => void;
  readOnly?: boolean;
}

export function IdentityReferencesTab({ contract, onUpdate, readOnly }: Props) {
  const cust = CUSTOMERS.find((c) => c.id === contract.identity.customerId);
  const currentVersion = contract.versions.find((v) => v.id === contract.currentVersionId);

  const [refModalOpen, setRefModalOpen] = useState(false);
  const [refDraft, setRefDraft] = useState<ContractReference | null>(null);

  const openAddRef = () => {
    setRefDraft({ type: "Agreement number", value: "", source: "Added by user" });
    setRefModalOpen(true);
  };

  const saveRef = () => {
    if (!refDraft || !refDraft.value.trim()) return;
    onUpdate({
      ...contract,
      identity: {
        ...contract.identity,
        references: [...contract.identity.references, refDraft],
      },
    });
    setRefModalOpen(false);
    setRefDraft(null);
  };

  const deleteRef = (idx: number) => {
    onUpdate({
      ...contract,
      identity: {
        ...contract.identity,
        references: contract.identity.references.filter((_, i) => i !== idx),
      },
    });
  };

  const setContractCurrency = (c: CurrencyCode) => {
    onUpdate({ ...contract, identity: { ...contract.identity, contractCurrency: c } });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <Card
          title={
            <span className="inline-flex items-center gap-2">
              Contract identity
              <Tip>
                Quote, agreement, work order, PO and email approvals all coexist as
                references. None is hardcoded as the canonical identifier.
              </Tip>
            </span>
          }
          description="Core attributes and contract currency."
        >
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            <Field label="Customer" icon={<Building2 size={14} />} value={cust?.name ?? "—"} />
            <Field label="EDO entity" icon={<Building2 size={14} />} value={contract.identity.edoEntity} />
            <Field
              label="Country / jurisdiction"
              icon={<Globe size={14} />}
              value={contract.identity.jurisdiction}
            />
            <Field
              label="Effective version"
              icon={<Scroll size={14} />}
              value={`${currentVersion?.label} — ${currentVersion?.meaning ?? ""}`}
            />
            <Field
              label="Contract name"
              icon={<FileText size={14} />}
              value={contract.identity.contractName}
            />
            <Field
              label="Contract scope"
              icon={<FileText size={14} />}
              value={contract.identity.contractScope}
            />
            <Field
              label="Payment terms"
              icon={<Banknote size={14} />}
              value={contract.identity.paymentTerms ?? "—"}
            />
            <Field
              label={
                <span className="inline-flex items-center gap-1">
                  Contract currency
                  <Tip>
                    The single contract-level currency. Job roles and components
                    inherit this unless they explicitly override.
                  </Tip>
                </span>
              }
              icon={<Coins size={14} />}
              valueNode={
                readOnly ? (
                  <Badge tone="brand">
                    <Coins size={10} className="mr-1" />
                    {contract.identity.contractCurrency}
                  </Badge>
                ) : (
                  <select
                    value={contract.identity.contractCurrency}
                    onChange={(e) => setContractCurrency(e.target.value as CurrencyCode)}
                    className="input h-8 text-xs w-28"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                )
              }
            />
          </dl>
        </Card>

        <RoeSetupCard
          contract={contract}
          onUpdate={onUpdate}
          readOnly={readOnly}
        />

        <Card
          title={
            <span className="inline-flex items-center gap-2">
              References
              <Tip>
                A contract can carry multiple identifiers. Add as many as the source
                documents require.
              </Tip>
            </span>
          }
          description="Identifiers attached to this contract."
          actions={
            <Button
              size="sm"
              leftIcon={<Plus size={12} />}
              onClick={openAddRef}
              disabled={readOnly}
            >
              Add reference
            </Button>
          }
          noPadding
        >
          {contract.identity.references.length === 0 ? (
            <Empty text="No references attached." />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr>
                    <th className="table-th">Type</th>
                    <th className="table-th">Value</th>
                    <th className="table-th">Source</th>
                    <th className="table-th"></th>
                  </tr>
                </thead>
                <tbody>
                  {contract.identity.references.map((r, i) => (
                    <tr key={i} className="row-hover">
                      <td className="table-td font-medium text-slate-800">{r.type}</td>
                      <td className="table-td">{r.value}</td>
                      <td className="table-td">
                        <SourceBadge source={r.source} />
                      </td>
                      <td className="table-td text-right">
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() => deleteRef(i)}
                            className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-red-600"
                            title="Remove reference"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <div className="space-y-6">
        <Card title="Version metadata" description="Status and effective dates.">
          <dl className="space-y-3 text-sm">
            <SmallField label="Version" value={`${currentVersion?.label} — ${currentVersion?.meaning ?? ""}`} />
            <SmallField label="Status" value={currentVersion?.status ?? "—"} />
            <SmallField label="Effective from" value={currentVersion?.effectiveFrom ?? "—"} />
            <SmallField label="Effective to" value={currentVersion?.effectiveTo ?? "Open-ended"} />
            <SmallField label="Change reason" value={currentVersion?.changeReason ?? "—"} />
            <SmallField label="Audit note" value={currentVersion?.auditNote ?? "—"} />
          </dl>
        </Card>

        <Card title="Linked files" description="Files attached at this contract scope.">
          {contract.uploadedFiles.length === 0 ? (
            <Empty text="No files attached at this scope." />
          ) : (
            <ul className="space-y-2">
              {contract.uploadedFiles.map((f) => (
                <li key={f.id} className="flex items-center gap-2 text-sm">
                  <FileText size={14} className="text-slate-400" />
                  <span className="text-slate-700">{f.name}</span>
                  <span className="text-[11px] text-slate-400">· {f.size}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Add reference modal */}
      <Modal
        open={refModalOpen}
        onClose={() => setRefModalOpen(false)}
        title="Add reference"
        width="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRefModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={saveRef} disabled={!refDraft?.value.trim()}>
              Add reference
            </Button>
          </>
        }
      >
        {refDraft && (
          <div className="space-y-3">
            <LabeledField label="Type">
              <select
                value={refDraft.type}
                onChange={(e) =>
                  setRefDraft({ ...refDraft, type: e.target.value as ContractReference["type"] })
                }
                className="input h-9 text-sm w-full"
              >
                {REFERENCE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </LabeledField>
            <LabeledField label="Value">
              <input
                value={refDraft.value}
                onChange={(e) => setRefDraft({ ...refDraft, value: e.target.value })}
                placeholder="e.g. VAL-MSA-2024-018"
                className="input h-9 text-sm w-full"
              />
            </LabeledField>
            <LabeledField label="Source">
              <select
                value={refDraft.source}
                onChange={(e) =>
                  setRefDraft({ ...refDraft, source: e.target.value as SourceLabel })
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
// ROE setup card — fully interactive
// =============================================================================

function RoeSetupCard({
  contract,
  onUpdate,
  readOnly,
}: {
  contract: ContractRecord;
  onUpdate: (next: ContractRecord) => void;
  readOnly?: boolean;
}) {
  const roe = contract.identity.roeSetup;
  const contractCurrency = contract.identity.contractCurrency;
  const [createMapOpen, setCreateMapOpen] = useState(false);

  const setRoe = (next: RoeSetup, flagPatch?: ReviewFlag[]) => {
    onUpdate({
      ...contract,
      identity: { ...contract.identity, roeSetup: next },
      ...(flagPatch ? { reviewFlags: flagPatch } : {}),
    });
  };

  const onModeChange = (kind: RoeSetupKind) => {
    if (kind === "none-required") {
      setRoe({ kind, helperText: "All values handled in the contract currency." });
    } else if (kind === "customer-default") {
      setRoe({
        kind,
        customerDefaultLabel: roe.customerDefaultLabel ?? CUSTOMER_ACCOUNTING_DEFAULTS[0],
        helperText: "Conversion handled by the customer's accounting default downstream.",
      });
    } else if (kind === "selected") {
      const fallback = ROE_SETUP_CATALOG[0];
      setRoe({
        kind,
        setupId: roe.setupId ?? fallback.id,
        setupName: roe.setupName ?? fallback.name,
        conversionMap: roe.conversionMap ?? fallback.conversionMap,
        helperText: helperForSetupId(roe.setupId ?? fallback.id),
      });
    } else if (kind === "needs-decision") {
      // Create or ensure a review flag exists
      const flagId = "rf-roe-needs-decision";
      const exists = contract.reviewFlags.some((f) => f.id === flagId);
      const nextFlags = exists
        ? contract.reviewFlags
        : [
            ...contract.reviewFlags,
            {
              id: flagId,
              section: "Identity & References",
              object: "Rate of Exchange setup",
              reason: "Requires user policy" as const,
              severity: "Warning" as const,
              requiredAction: "Decide which ROE setup applies to this contract.",
              status: "Open" as const,
            } satisfies ReviewFlag,
          ];
      setRoe(
        {
          kind,
          helperText: "Flagged for review — pick a setup before publishing.",
        },
        nextFlags
      );
    }
  };

  const onSelectExistingSetup = (id: RoeSetupId) => {
    const entry = ROE_SETUP_CATALOG.find((s) => s.id === id);
    if (!entry) return;
    setRoe({
      kind: "selected",
      setupId: entry.id,
      setupName: entry.name,
      conversionMap: entry.conversionMap,
      helperText: helperForSetupId(entry.id),
    });
  };

  const onSelectCustomerDefault = (label: string) => {
    setRoe({
      kind: "customer-default",
      customerDefaultLabel: label,
      helperText: "Conversion handled by the customer's accounting default downstream.",
    });
  };

  // Conversion map CRUD (selected + fixed-map only)
  const addConversionRow = (src: CurrencyCode, units: number) => {
    setRoe({ ...roe, conversionMap: { ...(roe.conversionMap ?? {}), [src]: units } });
  };

  const editConversionRow = (src: CurrencyCode, units: number) => {
    const map = { ...(roe.conversionMap ?? {}) };
    if (!Number.isFinite(units) || units <= 0) return;
    map[src] = units;
    setRoe({ ...roe, conversionMap: map });
  };

  const deleteConversionRow = (src: CurrencyCode) => {
    const map = { ...(roe.conversionMap ?? {}) };
    delete map[src];
    setRoe({ ...roe, conversionMap: map });
  };

  const createNewFixedMap = (params: {
    setupName: string;
    sourceCurrency: CurrencyCode;
    units: number;
  }) => {
    setRoe({
      kind: "selected",
      setupId: "fixed-gyd-usd",
      setupName: params.setupName || "New fixed map",
      conversionMap: { [params.sourceCurrency]: params.units },
      helperText: "Custom fixed map. Provider/date selection lives in the ROE module.",
    });
    setCreateMapOpen(false);
  };

  const selectedEntry = ROE_SETUP_CATALOG.find((s) => s.id === roe.setupId);
  const isFixedMapKind = selectedEntry?.kind === "fixed-map";

  return (
    <Card
      title={
        <span className="inline-flex items-center gap-2">
          <ArrowRightLeft size={16} className="text-brand-700" />
          Rate of Exchange setup
          <Tip>
            Detailed provider / date logic (OANDA prior-day, live, month-end, etc.)
            lives in the ROE module. The contract only references the setup.
          </Tip>
        </span>
      }
      description="Select the ROE setup to use when conversion is needed."
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500">Mode:</label>
            <select
              value={roe.kind}
              onChange={(e) => onModeChange(e.target.value as RoeSetupKind)}
              className="input h-8 text-xs"
              disabled={readOnly}
            >
              {(Object.keys(ROE_KIND_LABEL) as RoeSetupKind[]).map((k) => (
                <option key={k} value={k}>
                  {ROE_KIND_LABEL[k]}
                </option>
              ))}
            </select>
          </div>
          {roe.kind === "none-required" && <Badge tone="green">No conversion required</Badge>}
          {roe.kind === "needs-decision" && <Badge tone="amber">Needs decision</Badge>}
          {roe.kind === "customer-default" && <Badge tone="slate">External default</Badge>}
        </div>

        {/* Mode-specific body */}
        {roe.kind === "none-required" && (
          <div className="rounded-md bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-600">
            No conversion required. All values stay in the contract currency (
            <span className="font-medium text-slate-700">{contractCurrency}</span>).
          </div>
        )}

        {roe.kind === "customer-default" && (
          <div className="rounded-lg border border-brand-200 bg-brand-50/40 p-3 space-y-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-brand-700">
              Customer / accounting default
            </div>
            <select
              value={roe.customerDefaultLabel ?? ""}
              onChange={(e) => onSelectCustomerDefault(e.target.value)}
              className="input h-9 text-sm w-full"
              disabled={readOnly}
            >
              {CUSTOMER_ACCOUNTING_DEFAULTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <div className="text-[11px] text-slate-500 italic">
              Downstream module uses this default when conversion is needed.
            </div>
          </div>
        )}

        {roe.kind === "selected" && (
          <div className="space-y-3">
            <div className="rounded-lg border border-brand-200 bg-brand-50/40 p-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-brand-700">
                  Referenced ROE setup
                </div>
                <Badge tone="brand">Selected</Badge>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <select
                  value={roe.setupId ?? ""}
                  onChange={(e) => onSelectExistingSetup(e.target.value as RoeSetupId)}
                  className="input h-9 text-sm flex-1 min-w-[220px]"
                  disabled={readOnly}
                >
                  {ROE_SETUP_CATALOG.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  leftIcon={<Plus size={12} />}
                  onClick={() => setCreateMapOpen(true)}
                  disabled={readOnly}
                >
                  Create new ROE setup
                </Button>
              </div>
            </div>

            {isFixedMapKind && (
              <ConversionMapEditor
                contractCurrency={contractCurrency}
                map={roe.conversionMap ?? {}}
                onAdd={addConversionRow}
                onEdit={editConversionRow}
                onDelete={deleteConversionRow}
                readOnly={readOnly}
              />
            )}

            {selectedEntry?.kind === "oanda" && (
              <div className="rounded-md bg-sky-50 border border-sky-200 px-3 py-2 text-xs text-sky-900">
                OANDA-based setup. The ROE module resolves the applicable rate during
                downstream invoice processing — no rates are stored on the contract.
              </div>
            )}
            {selectedEntry?.kind === "odoo" && (
              <div className="rounded-md bg-violet-50 border border-violet-200 px-3 py-2 text-xs text-violet-900">
                Source amount and source currency are passed downstream to the
                configured Odoo / AP process.
              </div>
            )}
          </div>
        )}

        {roe.kind === "needs-decision" && (
          <div className="rounded-md bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900 inline-flex items-start gap-2">
            <AlertTriangle size={14} className="text-amber-600 mt-0.5 shrink-0" />
            <span>
              Flagged as <strong>ROE setup needs decision</strong>. Resolve in
              Evidence &amp; Review Flags before publishing.
            </span>
          </div>
        )}
      </div>

      <CreateFixedMapModal
        open={createMapOpen}
        onClose={() => setCreateMapOpen(false)}
        contractCurrency={contractCurrency}
        onCreate={createNewFixedMap}
      />
    </Card>
  );
}

function helperForSetupId(id: RoeSetupId): string {
  const entry = ROE_SETUP_CATALOG.find((s) => s.id === id);
  if (!entry) return "";
  if (entry.kind === "oanda") return "Rate resolved by the ROE module at downstream processing.";
  if (entry.kind === "odoo") return "Source amount and currency passed downstream to Odoo / AP.";
  return "Fixed conversion map applied at downstream processing.";
}

// =============================================================================
// Conversion map editor (inline CRUD)
// =============================================================================

function ConversionMapEditor({
  contractCurrency,
  map,
  onAdd,
  onEdit,
  onDelete,
  readOnly,
}: {
  contractCurrency: CurrencyCode;
  map: Partial<Record<CurrencyCode, number>>;
  onAdd: (src: CurrencyCode, units: number) => void;
  onEdit: (src: CurrencyCode, units: number) => void;
  onDelete: (src: CurrencyCode) => void;
  readOnly?: boolean;
}) {
  const [newSrc, setNewSrc] = useState<CurrencyCode>(() => {
    const taken = new Set(Object.keys(map));
    return (CURRENCIES.find((c) => c !== contractCurrency && !taken.has(c)) ?? "GYD");
  });
  const [newUnits, setNewUnits] = useState<string>("");

  const entries = (Object.keys(map) as CurrencyCode[])
    .filter((k) => typeof map[k] === "number")
    .map((src) => ({ src, units: map[src] as number }));

  const tryAdd = () => {
    const n = parseFloat(newUnits);
    if (!Number.isFinite(n) || n <= 0) return;
    onAdd(newSrc, n);
    setNewUnits("");
  };

  const availableForAdd = CURRENCIES.filter((c) => c !== contractCurrency && !(c in map));

  return (
    <div className="rounded-md border border-slate-200">
      <div className="px-3 py-2 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
        <div className="text-xs font-medium text-slate-700 inline-flex items-center gap-1.5">
          Fixed conversion map
          <Tip>
            Shown in business language. The underlying value records how many
            source-currency units equal 1 {contractCurrency}.
          </Tip>
        </div>
        <span className="text-[10px] text-slate-500">{entries.length} row{entries.length === 1 ? "" : "s"}</span>
      </div>

      {entries.length === 0 ? (
        <div className="px-3 py-3 text-xs text-slate-500 italic">
          No conversion rows yet. Add one below.
        </div>
      ) : (
        <table className="min-w-full">
          <thead>
            <tr>
              <th className="table-th">Source currency</th>
              <th className="table-th">Conversion to contract currency</th>
              {!readOnly && <th className="table-th text-right">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.src} className="row-hover">
                <td className="table-td font-medium text-slate-800">{e.src}</td>
                <td className="table-td text-slate-700">
                  {readOnly ? (
                    <>
                      {e.units.toLocaleString()} {e.src} = 1 {contractCurrency}
                    </>
                  ) : (
                    <div className="inline-flex items-center gap-2">
                      <input
                        type="number"
                        min={0.0001}
                        step={0.01}
                        defaultValue={e.units}
                        onBlur={(ev) => {
                          const n = parseFloat(ev.target.value);
                          if (Number.isFinite(n) && n > 0 && n !== e.units) onEdit(e.src, n);
                        }}
                        className="input h-8 w-28 text-xs"
                      />
                      <span className="text-xs text-slate-600">
                        {e.src} = 1 {contractCurrency}
                      </span>
                    </div>
                  )}
                </td>
                {!readOnly && (
                  <td className="table-td text-right">
                    <button
                      type="button"
                      onClick={() => onDelete(e.src)}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-red-600"
                      title="Remove conversion row"
                    >
                      <Trash2 size={12} />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!readOnly && availableForAdd.length > 0 && (
        <div className="px-3 py-2 border-t border-slate-200 bg-slate-50/60 flex items-center gap-2 flex-wrap">
          <select
            value={newSrc}
            onChange={(e) => setNewSrc(e.target.value as CurrencyCode)}
            className="input h-8 text-xs w-24"
          >
            {availableForAdd.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <span className="text-[11px] text-slate-500">=</span>
          <input
            type="number"
            min={0.0001}
            step={0.01}
            value={newUnits}
            onChange={(e) => setNewUnits(e.target.value)}
            placeholder="units per 1"
            className="input h-8 text-xs w-32"
          />
          <span className="text-[11px] text-slate-500">{contractCurrency}</span>
          <Button size="sm" leftIcon={<Plus size={12} />} onClick={tryAdd} disabled={!newUnits}>
            Add conversion row
          </Button>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Create new fixed map modal
// =============================================================================

function CreateFixedMapModal({
  open,
  onClose,
  contractCurrency,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  contractCurrency: CurrencyCode;
  onCreate: (params: {
    setupName: string;
    sourceCurrency: CurrencyCode;
    units: number;
  }) => void;
}) {
  const [setupName, setSetupName] = useState("");
  const [sourceCurrency, setSourceCurrency] = useState<CurrencyCode>(
    CURRENCIES.find((c) => c !== contractCurrency) ?? "GYD"
  );
  const [units, setUnits] = useState("210");

  const canCreate = setupName.trim().length > 0 && parseFloat(units) > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create new fixed-map ROE setup"
      description="A small custom map referenced by this contract."
      width="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!canCreate}
            onClick={() =>
              onCreate({
                setupName: setupName.trim(),
                sourceCurrency,
                units: parseFloat(units),
              })
            }
          >
            Create setup
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <LabeledField label="Setup name">
          <input
            value={setupName}
            onChange={(e) => setSetupName(e.target.value)}
            placeholder="e.g. Fixed GYD/USD map (2026 H2)"
            className="input h-9 text-sm w-full"
          />
        </LabeledField>
        <LabeledField label="Target currency (contract)">
          <input
            value={contractCurrency}
            readOnly
            className="input h-9 text-sm w-full bg-slate-50"
          />
        </LabeledField>
        <div className="grid grid-cols-2 gap-3">
          <LabeledField label="Source currency">
            <select
              value={sourceCurrency}
              onChange={(e) => setSourceCurrency(e.target.value as CurrencyCode)}
              className="input h-9 text-sm w-full"
            >
              {CURRENCIES.filter((c) => c !== contractCurrency).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </LabeledField>
          <LabeledField label={`Units per 1 ${contractCurrency}`}>
            <input
              type="number"
              min={0.0001}
              step={0.01}
              value={units}
              onChange={(e) => setUnits(e.target.value)}
              className="input h-9 text-sm w-full"
            />
          </LabeledField>
        </div>
        <div className="text-[11px] text-slate-500">
          Provider/date logic (OANDA prior-day, live, etc.) lives in the ROE module.
          The contract only references this setup.
        </div>
      </div>
    </Modal>
  );
}

// =============================================================================
// Tiny shared primitives
// =============================================================================

function Field({
  label,
  icon,
  value,
  valueNode,
}: {
  label: React.ReactNode;
  icon?: React.ReactNode;
  value?: string;
  valueNode?: React.ReactNode;
}) {
  return (
    <div>
      <dt className="label flex items-center gap-1.5">
        {icon}
        {label}
      </dt>
      <dd className="text-sm text-slate-800 mt-1">{valueNode ?? value ?? "—"}</dd>
    </div>
  );
}

function SmallField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-xs font-medium text-slate-800 text-right">{value}</div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="text-sm text-slate-500 italic p-5">{text}</div>;
}

function LabeledField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="label mb-1">{label}</div>
      {children}
    </div>
  );
}
