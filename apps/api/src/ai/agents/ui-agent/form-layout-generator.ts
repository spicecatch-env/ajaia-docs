export function buildFormLayout(fields: string[]) {
  return {
    sections: [
      {
        title: "Primary Details",
        fields
      }
    ]
  };
}
