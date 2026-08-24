export function generatePermissions(moduleName: string) {
  return ["create", "read", "update", "delete"].map((action) => `${action}:${moduleName.toLowerCase()}`);
}
