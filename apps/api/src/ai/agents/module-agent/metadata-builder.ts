export function buildModuleMetadata(name: string, fields: Array<{ name: string; type: string }>) {
  return { name, fields, status: "DRAFT" };
}
