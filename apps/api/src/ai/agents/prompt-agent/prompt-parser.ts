export function parsePrompt(prompt: string) {
  return prompt.split(" ").filter(Boolean);
}
