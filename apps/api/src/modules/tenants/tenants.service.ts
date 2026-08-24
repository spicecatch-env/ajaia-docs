import { Injectable } from "@nestjs/common";
import type { Tenant } from "@promptcrm/types";

@Injectable()
export class TenantsService {
  private readonly tenants: Tenant[] = [
    { id: "tenant_demo", name: "Acme RevOps", domain: "acme.promptcrm.test" }
  ];

  findAll() {
    return this.tenants;
  }
}
