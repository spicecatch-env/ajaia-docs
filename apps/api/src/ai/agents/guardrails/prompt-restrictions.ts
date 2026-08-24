export function enforcePromptRestrictions(prompt: string) {
  if (prompt.toLowerCase().includes("drop table")) {
    throw new Error("Unsafe prompt rejected by guardrails");
  }
}
