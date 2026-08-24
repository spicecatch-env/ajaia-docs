import { Injectable } from "@nestjs/common";

@Injectable()
export class UsersService {
  listByTenant(tenantId: string) {
    return [{ id: "user_demo", tenantId, email: "owner@acme.test", roleId: "role_admin" }];
  }
}
