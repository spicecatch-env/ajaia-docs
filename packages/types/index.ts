export interface Tenant {
  id: string;
  name: string;
  domain: string;
}

export interface ModuleConfig {
  id: string;
  name: string;
  description: string;
  status: "ACTIVE" | "DRAFT" | "ARCHIVED";
}
