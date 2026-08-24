export function logAgentError(error: unknown) {
  return {
    timestamp: new Date().toISOString(),
    error: error instanceof Error ? error.message : "Unknown error"
  };
}
