export class ModuleAgentService {
  build(intent: { prompt: string; entities: string[] }) {
    return {
      name: "Generated Module",
      description: intent.prompt,
      fields: intent.entities.map((entity) => ({ name: entity, type: "string" }))
    };
  }
}
