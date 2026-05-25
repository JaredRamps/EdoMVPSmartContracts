import { useMemo, useState } from "react";
import { Topbar, type Crumb } from "./components/layout/Topbar";
import { CustomersPage } from "./components/pages/CustomersPage";
import { CustomerProfile } from "./components/pages/CustomerProfile";
import { ContractRecord } from "./components/pages/ContractRecord";
import { CUSTOMERS } from "./data/customers";
import { CONTRACTS, getContract } from "./data/contracts";
import type { ContractRecord as ContractRecordType } from "./types";

type View =
  | { kind: "customers" }
  | { kind: "profile"; customerId: string }
  | { kind: "contract"; customerId: string; contractId: string };

export default function App() {
  const [view, setView] = useState<View>({ kind: "customers" });

  // The contract state is held centrally so edits in tabs persist across nav.
  const [contractsState, setContractsState] = useState<ContractRecordType[]>(CONTRACTS);

  const updateContract = (next: ContractRecordType) => {
    setContractsState((prev) => prev.map((c) => (c.id === next.id ? next : c)));
  };

  const crumbs: Crumb[] = useMemo(() => {
    const list: Crumb[] = [
      { label: "Customer Contracts", onClick: () => setView({ kind: "customers" }) },
    ];
    if (view.kind === "profile" || view.kind === "contract") {
      const cust = CUSTOMERS.find((c) => c.id === view.customerId);
      list.push({
        label: cust?.name ?? "Customer",
        onClick: () => setView({ kind: "profile", customerId: view.customerId }),
      });
    }
    if (view.kind === "contract") {
      const contract = contractsState.find((c) => c.id === view.contractId);
      list.push({ label: contract?.name ?? "Contract" });
    }
    return list;
  }, [view, contractsState]);

  const currentContract =
    view.kind === "contract"
      ? contractsState.find((c) => c.id === view.contractId) ??
        getContract(view.contractId)
      : undefined;

  return (
    <div className="min-h-full">
      <Topbar crumbs={crumbs} />
      {view.kind === "customers" && (
        <CustomersPage
          customers={CUSTOMERS}
          onOpenCustomer={(id) => setView({ kind: "profile", customerId: id })}
        />
      )}
      {view.kind === "profile" && (
        <CustomerProfile
          customer={CUSTOMERS.find((c) => c.id === view.customerId)!}
          contracts={contractsState.filter((c) => c.customerId === view.customerId)}
          onBack={() => setView({ kind: "customers" })}
          onOpenContract={(contractId) =>
            setView({ kind: "contract", customerId: view.customerId, contractId })
          }
          onUpdateContract={updateContract}
        />
      )}
      {view.kind === "contract" && currentContract && (
        <ContractRecord
          contract={currentContract}
          allContracts={contractsState}
          onUpdate={updateContract}
        />
      )}
    </div>
  );
}
