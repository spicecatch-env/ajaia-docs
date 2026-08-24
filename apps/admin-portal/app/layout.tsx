import type { ReactNode } from "react";
import { AppShell } from "@promptcrm/ui";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppShell title="PromptCRM Admin Portal" subtitle="Platform operations">
          {children}
        </AppShell>
      </body>
    </html>
  );
}
