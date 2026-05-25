import { useState } from "react";
import {
  ArrowLeft,
  Building2,
  Plus,
  Upload,
  ArrowRight,
  Calendar,
  GitBranch,
  History,
  PencilLine,
  Folder,
} from "lucide-react";
import type { Customer, ContractRecord, UploadedFile } from "../../types";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { StatusPill } from "../ui/StatusPill";
import { Badge } from "../ui/Badge";
import { UploadExtractModal } from "../modals/UploadExtractModal";

interface Props {
  customer: Customer;
  contracts: ContractRecord[];
  onBack: () => void;
  onOpenContract: (id: string) => void;
  onUpdateContract: (next: ContractRecord) => void;
}

export function CustomerProfile({
  customer,
  contracts,
  onBack,
  onOpenContract,
  onUpdateContract,
}: Props) {
  const [uploadOpen, setUploadOpen] = useState<string | null>(null);

  return (
    <main className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <button
            onClick={onBack}
            className="mt-1 inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-500 hover:bg-slate-100"
            aria-label="Back"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
            <Building2 size={22} />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold text-slate-900 truncate">
              {customer.name}
            </h1>
            <p className="text-sm text-slate-500">
              {customer.edoEntity} · {customer.jurisdiction} · Last activity {customer.lastActivity}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            leftIcon={<Upload size={14} />}
            onClick={() => setUploadOpen("__customer__")}
          >
            Upload to customer
          </Button>
          <Button variant="primary" leftIcon={<Plus size={14} />}>
            New contract record
          </Button>
        </div>
      </div>

      <Card title="Contract records" description="One customer can carry several distinct contract records, each with its own version history and status.">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {contracts.map((c) => (
            <ContractRecordCard
              key={c.id}
              contract={c}
              onOpen={() => onOpenContract(c.id)}
              onUpload={() => setUploadOpen(c.id)}
            />
          ))}
        </div>
      </Card>

      <Card title="Customer-level files" description="Files attached at the customer level — useful for master agreements that apply across multiple contract records.">
        <div className="text-sm text-slate-500">
          No customer-level files attached. Use{" "}
          <button
            onClick={() => setUploadOpen("__customer__")}
            className="text-brand-700 hover:underline font-medium"
          >
            Upload to customer
          </button>{" "}
          to add the master agreement or shared evidence.
        </div>
      </Card>

      {uploadOpen && (
        <UploadExtractModal
          open={!!uploadOpen}
          onClose={() => setUploadOpen(null)}
          contextLabel={
            uploadOpen === "__customer__"
              ? `${customer.name} (customer-level)`
              : `${customer.name} → ${contracts.find((c) => c.id === uploadOpen)?.name ?? ""}`
          }
          existingFiles={
            uploadOpen === "__customer__"
              ? []
              : contracts.find((c) => c.id === uploadOpen)?.uploadedFiles ?? []
          }
          onAttach={(files: UploadedFile[]) => {
            if (uploadOpen === "__customer__") return;
            const target = contracts.find((c) => c.id === uploadOpen);
            if (target) {
              onUpdateContract({
                ...target,
                uploadedFiles: [...target.uploadedFiles, ...files],
              });
            }
          }}
        />
      )}
    </main>
  );
}

function ContractRecordCard({
  contract,
  onOpen,
  onUpload,
}: {
  contract: ContractRecord;
  onOpen: () => void;
  onUpload: () => void;
}) {
  const current = contract.versions.find((v) => v.id === contract.currentVersionId);
  const drafts = contract.versions.filter((v) => v.status === "Draft").length;
  const published = contract.versions.filter((v) => v.status === "Published").length;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 hover:border-brand-300 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-base font-semibold text-slate-900 truncate">
              {contract.name}
            </h4>
            {current && <StatusPill status={current.status} />}
          </div>
          <div className="text-[12px] text-slate-500 mt-0.5">{contract.scope}</div>
        </div>
        <div className="text-right shrink-0">
          <div className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-700">
            <GitBranch size={12} className="text-slate-400" />
            {current?.label}
          </div>
          {current?.meaning && (
            <div className="text-[11px] text-slate-500">{current.meaning}</div>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Badge tone="brand">
          <Folder size={10} className="mr-1" />
          {contract.versions.length} versions
        </Badge>
        {published > 0 && <Badge tone="green">{published} published</Badge>}
        {drafts > 0 && (
          <Badge tone="amber">
            <PencilLine size={10} className="mr-1" />
            {drafts} draft
          </Badge>
        )}
        {contract.reviewFlags.length > 0 && (
          <Badge tone="rose">{contract.reviewFlags.length} review</Badge>
        )}
        {current?.effectiveFrom && (
          <Badge tone="slate">
            <Calendar size={10} className="mr-1" />
            From {current.effectiveFrom}
          </Badge>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button variant="primary" size="sm" rightIcon={<ArrowRight size={12} />} onClick={onOpen}>
          Open
        </Button>
        <Button size="sm" leftIcon={<History size={12} />}>
          View versions
        </Button>
        <Button size="sm" leftIcon={<PencilLine size={12} />}>
          Create amendment
        </Button>
        <Button size="sm" leftIcon={<Upload size={12} />} onClick={onUpload}>
          Upload supporting files
        </Button>
      </div>
    </div>
  );
}
