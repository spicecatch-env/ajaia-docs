export class PlannerAgentService {
  buildPlan(prompt: string) {
    return [`Inspect prompt: ${prompt}`, "Generate metadata", "Generate schema"];
  }
}
