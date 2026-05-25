import { useState } from "react";
import { Plus, Tags, Pencil, Trash2, AlertTriangle } from "lucide-react";
import type {
  ContractRecord,
  JobVariantDimension,
  JobVariantOption,
  SourceLabel,
} from "../../types";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { SourceBadge } from "../ui/SourceBadge";
import { Modal } from "../ui/Modal";
import { Tip } from "../ui/Tip";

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

export function JobVariantsTab({ contract, onUpdate, readOnly }: Props) {
  const [editor, setEditor] = useState<JobVariantDimension | null>(null);

  const startAddDimension = () => {
    setEditor({
      id: `dim-${Date.now()}`,
      name: "",
      description: "",
      options: [],
      source: "Added by user",
    });
  };

  const startEditDimension = (d: JobVariantDimension) => {
    setEditor({ ...d, options: d.options.map((o) => ({ ...o })) });
  };

  const saveDimension = () => {
    if (!editor || !editor.name.trim()) return;
    const exists = contract.jobVariantDimensions.some((d) => d.id === editor.id);
    const next = exists
      ? contract.jobVariantDimensions.map((d) => (d.id === editor.id ? editor : d))
      : [...contract.jobVariantDimensions, editor];
    onUpdate({ ...contract, jobVariantDimensions: next });
    setEditor(null);
  };

  const deleteDimension = (d: JobVariantDimension) => {
    const usedBy = contract.serviceLines.filter((s) =>
      s.appliedVariantDimensions.includes(d.id)
    );
    if (usedBy.length > 0) {
      alert(
        `"${d.name}" is applied by ${usedBy.length} job role(s). Remove it from those job roles before deleting.`
      );
      return;
    }
    onUpdate({
      ...contract,
      jobVariantDimensions: contract.jobVariantDimensions.filter((x) => x.id !== d.id),
    });
  };

  return (
    <div className="space-y-5">
      <Card
        title={
          <span className="inline-flex items-center gap-2">
            Job variant dimensions
            <Tip>
              Examples: tenure, qualification, rate class / COO. Job roles
              opt-in to dimensions; the rate matrix derives the rows.
            </Tip>
          </span>
        }
        description="Define reusable base-pay differentiators."
        actions={
          <Button
            size="sm"
            variant="primary"
            leftIcon={<Plus size={12} />}
            onClick={startAddDimension}
            disabled={readOnly}
          >
            Add dimension
          </Button>
        }
      >
        {contract.jobVariantDimensions.length === 0 ? (
          <div className="text-sm text-slate-500 italic">
            No job variant dimensions defined for this contract.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {contract.jobVariantDimensions.map((d) => {
              const usedBy = contract.serviceLines.filter((s) =>
                s.appliedVariantDimensions.includes(d.id)
              );
              return (
                <div
                  key={d.id}
                  className="rounded-lg border border-slate-200 bg-white p-3 flex flex-col"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-brand-50 text-brand-700">
                        <Tags size={14} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-800 truncate">
                          {d.name}
                        </div>
                        {d.description && (
                          <div className="text-[11px] text-slate-500 truncate">
                            {d.description}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <SourceBadge source={d.source} compact />
                      {!readOnly && (
                        <>
                          <IconBtn title="Edit dimension" onClick={() => startEditDimension(d)}>
                            <Pencil size={12} />
                          </IconBtn>
                          <IconBtn title="Delete dimension" onClick={() => deleteDimension(d)}>
                            <Trash2 size={12} />
                          </IconBtn>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="label mb-1.5">Options</div>
                    <div className="flex flex-wrap gap-1.5">
                      {d.options.length === 0 ? (
                        <span className="text-[11px] text-slate-400 italic">
                          No options yet
                        </span>
                      ) : (
                        d.options.map((o) => (
                          <Badge key={o.id} tone="brand">
                            {o.label}
                          </Badge>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100">
                    <div className="label mb-1.5">
                      Used by{" "}
                      <span className="text-slate-700 font-semibold">{usedBy.length}</span>{" "}
                      job role{usedBy.length === 1 ? "" : "s"}
                    </div>
                    {usedBy.length === 0 ? (
                      <div className="text-[11px] text-slate-400 italic">
                        Not applied to any job role yet.
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {usedBy.map((s) => (
                          <Badge key={s.id} tone="slate">
                            {s.name}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <DimensionEditor
        draft={editor}
        contract={contract}
        onChange={setEditor}
        onCancel={() => setEditor(null)}
        onSave={saveDimension}
      />
    </div>
  );
}

// =============================================================================
// Dimension editor modal
// =============================================================================

function DimensionEditor({
  draft,
  contract,
  onChange,
  onCancel,
  onSave,
}: {
  draft: JobVariantDimension | null;
  contract: ContractRecord;
  onChange: (d: JobVariantDimension) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  if (!draft) return null;

  const isNew = !contract.jobVariantDimensions.some((d) => d.id === draft.id);

  const addOption = () => {
    onChange({
      ...draft,
      options: [
        ...draft.options,
        { id: `opt-${Date.now()}-${draft.options.length}`, label: "" },
      ],
    });
  };

  const renameOption = (id: string, label: string) => {
    onChange({
      ...draft,
      options: draft.options.map((o) => (o.id === id ? { ...o, label } : o)),
    });
  };

  const deleteOption = (o: JobVariantOption) => {
    onChange({
      ...draft,
      options: draft.options.filter((x) => x.id !== o.id),
    });
  };

  return (
    <Modal
      open={Boolean(draft)}
      onClose={onCancel}
      title={isNew ? "Add dimension" : `Edit · ${draft.name || "Dimension"}`}
      width="md"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onSave} disabled={!draft.name.trim()}>
            {isNew ? "Add dimension" : "Save changes"}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <LabeledField label="Dimension name">
          <input
            value={draft.name}
            onChange={(e) => onChange({ ...draft, name: e.target.value })}
            placeholder="e.g. Tenure"
            className="input h-9 text-sm w-full"
          />
        </LabeledField>
        <LabeledField label="Description">
          <input
            value={draft.description ?? ""}
            onChange={(e) => onChange({ ...draft, description: e.target.value })}
            placeholder="Short business description"
            className="input h-9 text-sm w-full"
          />
        </LabeledField>
        <LabeledField label="Source">
          <select
            value={draft.source}
            onChange={(e) => onChange({ ...draft, source: e.target.value as SourceLabel })}
            className="input h-9 text-sm w-full"
          >
            {SOURCE_LABELS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </LabeledField>

        <div>
          <div className="flex items-center justify-between">
            <div className="label">Options</div>
            <Button size="sm" leftIcon={<Plus size={12} />} onClick={addOption}>
              Add option
            </Button>
          </div>
          {draft.options.length === 0 ? (
            <div className="text-xs text-slate-500 italic mt-2">
              No options yet. Add at least one.
            </div>
          ) : (
            <ul className="mt-2 space-y-2">
              {draft.options.map((o) => {
                const usageCount = usageCountForOption(contract, draft.id, o.id);
                return (
                  <li key={o.id} className="flex items-center gap-2">
                    <input
                      value={o.label}
                      onChange={(e) => renameOption(o.id, e.target.value)}
                      placeholder="Option label"
                      className="input h-8 text-sm flex-1"
                    />
                    {usageCount > 0 ? (
                      <Badge
                        tone="amber"
                        title="In use by rate rows — remove from there before deleting"
                      >
                        <AlertTriangle size={10} className="mr-1" />
                        in use ({usageCount})
                      </Badge>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => deleteOption(o)}
                      disabled={usageCount > 0}
                      className="inline-flex items-center justify-center w-7 h-7 rounded-md text-slate-400 hover:text-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
                      title={
                        usageCount > 0
                          ? "Cannot delete — used by rate matrix rows"
                          : "Delete option"
                      }
                    >
                      <Trash2 size={12} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  );
}

function usageCountForOption(
  contract: ContractRecord,
  dimId: string,
  optId: string
): number {
  return contract.rateRows.reduce(
    (n, r) =>
      n + r.variantChips.filter((c) => c.dimensionId === dimId && c.optionId === optId).length,
    0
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
