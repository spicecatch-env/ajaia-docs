export function applyTenantScope<T extends { tenantId?: string }>(entity: T, tenantId: string): T {
  return {
    ...entity,
    tenantId
  };
}
