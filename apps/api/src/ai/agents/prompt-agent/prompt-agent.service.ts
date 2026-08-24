import { enforcePromptRestrictions } from "../guardrails/prompt-restrictions";

export class PromptAgentService {
  interpret(prompt: string) {
    enforcePromptRestrictions(prompt);

    return {
      prompt,
      objective: "Generate CRM module",
      entities: ["lead", "stage", "owner"]
    };
  }
}
