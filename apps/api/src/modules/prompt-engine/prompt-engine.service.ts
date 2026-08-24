import { Injectable } from "@nestjs/common";
import { AgentOrchestrator } from "../../ai/agents/core/agent-manager";

@Injectable()
export class PromptEngineService {
  constructor(private readonly orchestrator: AgentOrchestrator) {}

  async execute(prompt: string) {
    return this.orchestrator.run(prompt);
  }
}
