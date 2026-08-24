export function generatePrismaModel(modelName: string, fields: Array<{ name: string; type: string }>) {
  const lines = fields.map((field) => `  ${field.name} String`);
  return `model ${modelName} {\n  id String @id @default(cuid())\n${lines.join("\n")}\n}`;
}
