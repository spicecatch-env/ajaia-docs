export function startTrace(name: string) {
  return { traceId: `trace_${Date.now()}`, name };
}
