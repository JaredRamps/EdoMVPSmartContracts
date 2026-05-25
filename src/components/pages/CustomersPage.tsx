import { useState } from "react";
import {
  Building2,
  Search,
  Plus,
  ArrowUpRight,
  FileText,
  CheckCircle2,
  PencilLine,
  AlertTriangle,
  Clock,
} from "lucide-react";
import type { Customer } from "../../types";
import { Button } from "../ui/Button";

interface Props {
  customers: Customer[];
  onOpenCustomer: (id: string) => void;
}

export function CustomersPage({ customers, onOpenCustomer }: Props) {
  const [q, setQ] = useState("");

  const filtered = customers.filter((c) =>
    c.name.toLowerCase().includes(q.toLowerCase())
  );

  const totals = customers.reduce(
    (acc, c) => {
      acc.records += c.summary.contractRecords;
      acc.published += c.summary.activePublished;
      acc.drafts += c.summary.drafts;
      acc.review += c.summary.reviewItems;
      return acc;
    },
    { records: 0, published: 0, drafts: 0, review: 0 }
  );

  return (
    <main className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Customer Contracts
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            One row per customer. Counts roll up across all contract records and versions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search customers"
              className="input pl-8 w-64"
            />
          </div>
          <Button variant="primary" leftIcon={<Plus size={14} />}>
            New customer
          </Button>
        </div>
      </div>

      {/* Roll-up tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <RollupTile
          label="Contract records"
          value={totals.records}
          icon={<FileText size={16} className="text-slate-500" />}
        />
        <RollupTile
          label="Active published"
          value={totals.published}
          icon={<CheckCircle2 size={16} className="text-emerald-600" />}
          tone="green"
        />
        <RollupTile
          label="Drafts"
          value={totals.drafts}
          icon={<PencilLine size={16} className="text-amber-600" />}
          tone="amber"
        />
        <RollupTile
          label="Review items"
          value={totals.review}
          icon={<AlertTriangle size={16} className="text-rose-600" />}
          tone="rose"
        />
      </div>

      {/* Customer cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((c) => (
          <CustomerCard key={c.id} customer={c} onOpen={() => onOpenCustomer(c.id)} />
        ))}
      </div>
    </main>
  );
}

function RollupTile({
  label,
  value,
  icon,
  tone = "slate",
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone?: "slate" | "green" | "amber" | "rose";
}) {
  const valueClass =
    tone === "green"
      ? "text-emerald-700"
      : tone === "amber"
      ? "text-amber-700"
      : tone === "rose"
      ? "text-rose-700"
      : "text-slate-800";
  return (
    <div className="panel p-4">
      <div className="flex items-center justify-between">
        <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
          {label}
        </div>
        {icon}
      </div>
      <div className={`mt-2 text-2xl font-semibold ${valueClass}`}>{value}</div>
    </div>
  );
}

function CustomerCard({
  customer,
  onOpen,
}: {
  customer: Customer;
  onOpen: () => void;
}) {
  return (
    <button
      onClick={onOpen}
      className="text-left panel hover:border-brand-300 hover:shadow-pop transition-all group"
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
              <Building2 size={18} />
            </div>
            <div className="min-w-0">
              <div className="text-[15px] font-semibold text-slate-900 truncate">
                {customer.name}
              </div>
              <div className="text-[12px] text-slate-500 mt-0.5">
                {customer.edoEntity} · {customer.jurisdiction}
              </div>
            </div>
          </div>
          <ArrowUpRight
            size={16}
            className="text-slate-400 group-hover:text-brand-700 mt-1 shrink-0"
          />
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2">
          <Mini label="Records" value={customer.summary.contractRecords} />
          <Mini label="Published" value={customer.summary.activePublished} tone="green" />
          <Mini label="Drafts" value={customer.summary.drafts} tone="amber" />
          <Mini label="Review" value={customer.summary.reviewItems} tone="rose" />
        </div>

        <div className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-500">
          <Clock size={12} />
          Last activity {customer.lastActivity}
        </div>
      </div>
    </button>
  );
}

function Mini({
  label,
  value,
  tone = "slate",
}: {
  label: string;
  value: number;
  tone?: "slate" | "green" | "amber" | "rose";
}) {
  const valueColor =
    tone === "green"
      ? "text-emerald-700"
      : tone === "amber"
      ? "text-amber-700"
      : tone === "rose"
      ? "text-rose-700"
      : "text-slate-800";
  return (
    <div className="rounded-md bg-slate-50 border border-slate-100 p-2 text-center">
      <div className={`text-base font-semibold ${valueColor}`}>{value}</div>
      <div className="text-[10px] uppercase tracking-wide text-slate-500 mt-0.5">
        {label}
      </div>
    </div>
  );
}
