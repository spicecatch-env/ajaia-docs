import type { ReactNode } from "react";

export function AppShell({
  title,
  subtitle,
  children
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <main>
      <header>
        <p>{subtitle}</p>
        <h1>{title}</h1>
      </header>
      {children}
    </main>
  );
}

export function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="stat-card">
      <p>{label}</p>
      <strong>{value}</strong>
    </article>
  );
}
