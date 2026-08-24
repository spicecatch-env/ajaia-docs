const modules = [
  { name: "Leads", status: "Active", records: 418 },
  { name: "Accounts", status: "Active", records: 93 },
  { name: "Onboarding", status: "Draft", records: 0 }
];

export function ModuleList() {
  return (
    <section className="panel">
      <h2>Modules</h2>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Status</th>
            <th>Records</th>
          </tr>
        </thead>
        <tbody>
          {modules.map((module) => (
            <tr key={module.name}>
              <td>{module.name}</td>
              <td>{module.status}</td>
              <td>{module.records}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
