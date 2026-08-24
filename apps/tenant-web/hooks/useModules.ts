import type { ModuleConfig } from "@promptcrm/types";

export function useModules(): ModuleConfig[] {
  return [
    { id: "leads", name: "Leads", description: "Sales lead tracking", status: "ACTIVE" },
    { id: "accounts", name: "Accounts", description: "Customer accounts", status: "ACTIVE" }
  ];
}
