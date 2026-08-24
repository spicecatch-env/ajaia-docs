import { Injectable, NestMiddleware } from "@nestjs/common";

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  use(req: Record<string, unknown>, _res: unknown, next: () => void) {
    req.tenantId = req["headers"]?.["x-tenant-id"] ?? "tenant_demo";
    next();
  }
}
