export function logInfo(message: string, context?: unknown) {
  return { level: "info", message, context };
}
