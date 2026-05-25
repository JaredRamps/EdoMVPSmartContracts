import { Fragment, useState } from "react";
import {
  Plus,
  ReceiptText,
  Banknote,
  Coins,
  ArrowRightLeft,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import type {
  ContractRecord,
  CurrencyCode,
  InvoiceLineSource,
  InvoiceOutputCurrency,
  InvoiceRoeHandling,
  InvoiceSummaryRule,
} from "../../types";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { Modal } from "../ui/Modal";
import { Tip } from "../ui/Tip";

const sourceTone: Record<InvoiceLineSource, "brand" | "violet" | "amber" | "green" | "sky"> = {
  "Labor / STS": "brand",
  Retainer: "green",
  "Receipt/ad hoc cost": "violet",
  "Award/bonus batch": "amber",
  "Fixed fee": "sky",
};

const roeTone: Record<InvoiceRoeHandling, "green" | "brand" | "sky" | "amber"> = {
  "None required": "green",
  "Use referenced ROE setup": "brand",
  "Odoo/AP managed": "sky",
  "Needs decision": "amber",
};

const INVOICE_SOURCES: InvoiceLineSource[] = [
  "Labor / STS",
  "Retainer",
  "Receipt/ad hoc cost",
  "Award/bonus batch",
  "Fixed fee",
];

const ROE_HANDLINGS: InvoiceRoeHandling[] = [
  "None required",
  "Use referenced ROE setup",
  "Odoo/AP managed",
  "Needs decision",
];

const CURRENCIES: CurrencyCode[] = ["USD", "GYD", "TTD"];

interface Props {
  contract: ContractRecord;
  onUpdate: (next: ContractRecord) => void;
  readOnly?: boolean;
}

export function InvoiceSummaryTab({ contract, onUpdate, readOnly }: Props) {
  const contractCcy = contract.identity.contractCurrency;
  const roe = contract.identity.roeSetup;
  const [editor, setEditor] = useState<InvoiceSummaryRule | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const startAdd = () => {
    setEditor({
      id: `inv-${Date.now()}`,
      source: "Labor / STS",
      trigger: "",
      groupBy: "",
      evidence: "",
      outputCurrency: "Contract currency",
      roeHandling: "None required",
    });
  };

  const save = () => {
    if (!editor || !editor.trigger.trim()) return;
    const exists = contract.invoiceSummaryRules.some((r) => r.id === editor.id);
    const next = exists
      ? contract.invoiceSummaryRules.map((r) => (r.id === editor.id ? editor : r))
      : [...contract.invoiceSummaryRules, editor];
    onUpdate({ ...contract, invoiceSummaryRules: next });
    setEditor(null);
  };

  const del = (r: InvoiceSummaryRule) => {
    onUpdate({
      ...contract,
      invoiceSummaryRules: contract.invoiceSummaryRules.filter((x) => x.id !== r.id),
    });
  };

  return (
    <div className="space-y-5">
      <Card
        title={
          <span className="inline-flex items-center gap-2">
            Invoice summary rules
            <Tip>
              Defines how priced outputs become summary lines. Pricing already
              happened upstream.
            </Tip>
          </span>
        }
        description={`Default output currency: ${contractCcy}. ROE handling references the contract setup.`}
        actions={
          <Button
            size="sm"
            variant="primary"
            leftIcon={<Plus size={12} />}
            onClick={startAdd}
            disabled={readOnly}
          >
            Add rule
          </Button>
        }
        noPadding
      >
        {contract.invoiceSummaryRules.length === 0 ? (
          <div className="p-5 text-sm text-slate-500 italic">
            No invoice summary rules configured.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr>
                  <th className="table-th w-8"></th>
                  <th className="table-th">Line source</th>
                  <th className="table-th">Trigger</th>
                  <th className="table-th">Group by</th>
                  <th className="table-th">Output currency</th>
                  <th className="table-th">ROE handling</th>
                  <th className="table-th">Evidence</th>
                  <th className="table-th"></th>
                </tr>
              </thead>
              <tbody>
                {contract.invoiceSummaryRules.map((r) => {
                  const isExpanded = expanded.has(r.id);
                  const outputLabel =
                    !r.outputCurrency || r.outputCurrency === "Contract currency"
                      ? `${contractCcy}`
                      : r.outputCurrency;
                  const isInherited =
                    !r.outputCurrency ||
                    r.outputCurrency === "Contract currency" ||
                    r.outputCurrency === contractCcy;
                  const roeHandling: InvoiceRoeHandling = r.roeHandling ?? "None required";
                  return (
                    <Fragment key={r.id}>
                      <tr className="row-hover">
                        <td className="table-td">
                          <button
                            type="button"
                            onClick={() => toggleExpand(r.id)}
                            className="text-slate-400 hover:text-slate-700"
                            title={isExpanded ? "Collapse" : "Expand"}
                          >
                            {isExpanded ? (
                              <ChevronDown size={14} />
                            ) : (
                              <ChevronRight size={14} />
                            )}
                          </button>
                        </td>
                        <td className="table-td">
                          <Badge tone={sourceTone[r.source]}>
                            <ReceiptText size={10} className="mr-1" />
                            {r.source}
                          </Badge>
                        </td>
                        <td className="table-td">{r.trigger}</td>
                        <td className="table-td">{r.groupBy}</td>
                        <td className="table-td">
                          {isInherited ? (
                            <span
                              className="inline-flex items-center gap-1 text-[11px] text-slate-600"
                              title={`Inherits contract currency (${contractCcy})`}
                            >
                              <Coins size={10} />
                              {outputLabel}
                            </span>
                          ) : (
                            <Badge tone="amber" title="Rule overrides contract currency">
                              <Coins size={10} className="mr-1" />
                              {outputLabel}
                            </Badge>
                          )}
                        </td>
                        <td className="table-td">
                          <Badge tone={roeTone[roeHandling]}>
                            <ArrowRightLeft size={10} className="mr-1" />
                            {roeHandling}
                          </Badge>
                        </td>
                        <td className="table-td">{r.evidence || "—"}</td>
                        <td className="table-td text-right">
                          {!readOnly && (
                            <div className="inline-flex items-center gap-1">
                              <IconBtn title="Edit" onClick={() => setEditor({ ...r })}>
                                <Pencil size={12} />
                              </IconBtn>
                              <IconBtn title="Delete" onClick={() => del(r)}>
                                <Trash2 size={12} />
                              </IconBtn>
                            </div>
                          )}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr>
                          <td
                            colSpan={8}
                            className="px-4 py-3 bg-slate-50/40 border-b border-slate-100"
                          >
                            <dl className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-2 text-[12px]">
                              <KV label="Period" value={r.period ?? "—"} />
                              <KV label="Proration" value={r.proration ?? "—"} />
                              <KV label="Pricing source" value={r.pricingSource ?? "—"} />
                              <KV label="References" value={r.references ?? "—"} />
                            </dl>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card
          title={
            <span className="inline-flex items-center gap-2">
              <Banknote size={16} className="text-brand-700" />
              Payment terms
            </span>
          }
        >
          <div className="text-sm text-slate-700">
            {contract.identity.paymentTerms ?? "—"}
          </div>
        </Card>
        <Card
          title={
            <span className="inline-flex items-center gap-2">
              <ArrowRightLeft size={16} className="text-brand-700" />
              ROE setup reference
              <Tip>Detailed FX logic lives in the ROE module.</Tip>
            </span>
          }
        >
          <div className="text-sm text-slate-700 space-y-1.5">
            <div>
              <span className="text-xs text-slate-500 mr-1">Mode:</span>
              <span className="font-medium text-slate-800">
                {roeKindLabel(roe.kind)}
              </span>
            </div>
            {roe.kind === "selected" && (
              <div>
                <span className="text-xs text-slate-500 mr-1">Setup:</span>
                <span className="font-medium text-slate-800">
                  {roe.setupName ?? roe.setupId ?? "—"}
                </span>
              </div>
            )}
            {roe.kind === "customer-default" && roe.customerDefaultLabel && (
              <div>
                <span className="text-xs text-slate-500 mr-1">Default:</span>
                <span className="font-medium text-slate-800">
                  {roe.customerDefaultLabel}
                </span>
              </div>
            )}
            {roe.helperText && (
              <div className="text-xs text-slate-500 italic mt-1">{roe.helperText}</div>
            )}
          </div>
        </Card>
      </div>

      <RuleEditor
        draft={editor}
        contract={contract}
        onChange={setEditor}
        onCancel={() => setEditor(null)}
        onSave={save}
      />
    </div>
  );
}

// =============================================================================
// Editor
// =============================================================================

function RuleEditor({
  draft,
  contract,
  onChange,
  onCancel,
  onSave,
}: {
  draft: InvoiceSummaryRule | null;
  contract: ContractRecord;
  onChange: (d: InvoiceSummaryRule) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  if (!draft) return null;
  const isNew = !contract.invoiceSummaryRules.some((r) => r.id === draft.id);

  const outputOptions: InvoiceOutputCurrency[] = ["Contract currency", ...CURRENCIES];

  return (
    <Modal
      open
      onClose={onCancel}
      title={isNew ? "Add invoice summary rule" : "Edit invoice summary rule"}
      width="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onSave} disabled={!draft.trigger.trim()}>
            Save
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <LabeledField label="Line source">
          <select
            value={draft.source}
            onChange={(e) =>
              onChange({ ...draft, source: e.target.value as InvoiceLineSource })
            }
            className="input h-9 text-sm"
          >
            {INVOICE_SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </LabeledField>
        <LabeledField label="Trigger">
          <input
            value={draft.trigger}
            onChange={(e) => onChange({ ...draft, trigger: e.target.value })}
            placeholder="e.g. STS approved by customer"
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="Group by">
          <input
            value={draft.groupBy}
            onChange={(e) => onChange({ ...draft, groupBy: e.target.value })}
            placeholder="e.g. Job role + variant"
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="Evidence">
          <input
            value={draft.evidence}
            onChange={(e) => onChange({ ...draft, evidence: e.target.value })}
            placeholder="e.g. Signed STS PDF"
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="Output currency">
          <select
            value={draft.outputCurrency ?? "Contract currency"}
            onChange={(e) =>
              onChange({
                ...draft,
                outputCurrency: e.target.value as InvoiceOutputCurrency,
              })
            }
            className="input h-9 text-sm"
          >
            {outputOptions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </LabeledField>
        <LabeledField label="ROE handling">
          <select
            value={draft.roeHandling ?? "None required"}
            onChange={(e) =>
              onChange({ ...draft, roeHandling: e.target.value as InvoiceRoeHandling })
            }
            className="input h-9 text-sm"
          >
            {ROE_HANDLINGS.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </LabeledField>
        <LabeledField label="Period">
          <input
            value={draft.period ?? ""}
            onChange={(e) => onChange({ ...draft, period: e.target.value || undefined })}
            placeholder="e.g. Per week / per active period"
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="Proration">
          <input
            value={draft.proration ?? ""}
            onChange={(e) =>
              onChange({ ...draft, proration: e.target.value || undefined })
            }
            placeholder="e.g. Pro-rated by active days"
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="Pricing source">
          <input
            value={draft.pricingSource ?? ""}
            onChange={(e) =>
              onChange({ ...draft, pricingSource: e.target.value || undefined })
            }
            placeholder="e.g. Customer Rate Matrix"
            className="input h-9 text-sm"
          />
        </LabeledField>
        <LabeledField label="References">
          <input
            value={draft.references ?? ""}
            onChange={(e) =>
              onChange({ ...draft, references: e.target.value || undefined })
            }
            placeholder="e.g. Quote, PO"
            className="input h-9 text-sm"
          />
        </LabeledField>
      </div>
    </Modal>
  );
}

// =============================================================================
// Helpers
// =============================================================================

function roeKindLabel(k: ContractRecord["identity"]["roeSetup"]["kind"]): string {
  switch (k) {
    case "none-required":
      return "None required";
    case "customer-default":
      return "Use customer / accounting default";
    case "selected":
      return "Use selected ROE setup";
    case "needs-decision":
      return "Needs decision";
  }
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
