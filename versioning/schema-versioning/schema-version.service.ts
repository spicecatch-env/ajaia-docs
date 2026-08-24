export class SchemaVersionService {
  createVersion(schemaName: string) {
    return { schemaName, version: 1 };
  }
}
