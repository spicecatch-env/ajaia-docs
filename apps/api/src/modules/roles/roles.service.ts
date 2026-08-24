import { Injectable } from "@nestjs/common";

@Injectable()
export class RolesService {
  listByTenant() {
    return ["Admin", "Manager", "Sales Executive", "Viewer"];
  }
}
