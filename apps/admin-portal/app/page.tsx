import { StatCard } from "@promptcrm/ui";

const stats = [
  { label: "Tenants", value: "42" },
  { label: "Mapped Domains", value: "38" },
  { label: "AI Executions Today", value: "1,249" }
];

export default function HomePage() {
  return (
    <div className="grid">
      {stats.map((stat) => (
        <StatCard key={stat.label} {...stat} />
      ))}
    </div>
  );
}
