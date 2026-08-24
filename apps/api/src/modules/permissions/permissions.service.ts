import { Injectable } from "@nestjs/common";

@Injectable()
export class PermissionsService {
  resolveForRole(roleId: string) {
    return [{ roleId, action: "create", resource: "leads" }];
  }
}
