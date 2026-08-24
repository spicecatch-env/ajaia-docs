export function createTaskPlan(objective: string) {
  return [`Define objective: ${objective}`, "Validate against guardrails", "Queue execution"];
}
