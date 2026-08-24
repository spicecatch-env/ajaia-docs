import { AppShell, StatCard } from "@promptcrm/ui";
import { productCopy } from "@promptcrm/config";

const stats = [
  { label: "Open Leads", value: "128" },
  { label: "Active Pipelines", value: "7" },
  { label: "Queued AI Jobs", value: "14" }
];

export default function HomePage() {
  return (
    <AppShell title={`${productCopy.name} Tenant CRM`} subtitle="Prompt-configured workspace">
      <div className="grid">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>
    </AppShell>
  );
}
