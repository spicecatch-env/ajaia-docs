export function queueJob(name: string, payload: unknown) {
  return {
    name,
    payload,
    queuedAt: new Date().toISOString()
  };
}
