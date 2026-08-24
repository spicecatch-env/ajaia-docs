export class UiAgentService {
  createLayout(fields: string[]) {
    return fields.map((field) => ({ field, component: "text-input" }));
  }
}
