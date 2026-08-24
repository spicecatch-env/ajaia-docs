export function generateAutomation(moduleName: string) {
  return {
    moduleName,
    triggers: ["record.created"],
    actions: ["assign.owner", "notify.slack"]
  };
}
