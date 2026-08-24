import { Injectable } from "@nestjs/common";
import type { ModuleConfig } from "@promptcrm/types";

@Injectable()
export class ModulesConfigService {
  list(tenantId: string): ModuleConfig[] {
    return [
      {
        id: "leads",
        name: "Leads",
        description: `Default leads module for ${tenantId}`,
        status: "ACTIVE"
      }
    ];
  }
}
