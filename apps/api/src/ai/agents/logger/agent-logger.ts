export function logAgentExecution(agent: string, data: unknown) {
  return {
    agent,
    timestamp: new Date().toISOString(),
    data
  };
}
