export class LlmClient {
  async complete(prompt: string) {
    return {
      model: "stub-llm",
      text: `Simulated completion for: ${prompt}`
    };
  }
}
