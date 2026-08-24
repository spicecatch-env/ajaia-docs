import { Module } from "@nestjs/common";
import { PromptEngineService } from "./prompt-engine.service";
import { AgentOrchestrator } from "../../ai/agents/core/agent-manager";

@Module({
  providers: [PromptEngineService, AgentOrchestrator],
  exports: [PromptEngineService]
})
export class PromptEngineModule {}
