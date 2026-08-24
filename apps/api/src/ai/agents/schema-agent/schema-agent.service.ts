export class SchemaAgentService {
  generate(moduleConfig: { name: string; fields: Array<{ name: string; type: string }> }) {
    return {
      tableName: moduleConfig.name.toLowerCase().replace(/\s+/g, "_"),
      columns: moduleConfig.fields
    };
  }
}
