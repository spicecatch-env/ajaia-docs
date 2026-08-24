import { Injectable } from "@nestjs/common";
import { PromptAgentService } from "../prompt-agent/prompt-agent.service";
import { ModuleAgentService } from "../module-agent/module-agent.service";
import { SchemaAgentService } from "../schema-agent/schema-agent.service";

@Injectable()
export class AgentOrchestrator {
  private readonly promptAgent = new PromptAgentService();
  private readonly moduleAgent = new ModuleAgentService();
  private readonly schemaAgent = new SchemaAgentService();

  async run(prompt: string) {
    const intent = this.promptAgent.interpret(prompt);
    const moduleConfig = this.moduleAgent.build(intent);
    const schema = this.schemaAgent.generate(moduleConfig);

    return {
      intent,
      moduleConfig,
      schema
    };
  }
}
