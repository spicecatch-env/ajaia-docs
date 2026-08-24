export function logChange(entity: string, action: string) {
  return { entity, action, at: new Date().toISOString() };
}
