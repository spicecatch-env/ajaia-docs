"use client";
import "./globals.css";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Toaster } from "react-hot-toast";

const PUBLIC_ROUTES = ["/auth", "/onboarding"];

function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const isPublic = PUBLIC_ROUTES.some(r => pathname.startsWith(r));
    if (!token && !isPublic) { router.replace("/auth"); }
    else if (token && pathname === "/auth") { router.replace("/"); }
    else { setReady(true); }
  }, [pathname]);

  if (!ready && !PUBLIC_ROUTES.some(r => pathname.startsWith(r))) {
    return <div style={{ background:"#0f1923",minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center" }}><div style={{ color:"#14b8a6",fontSize:32 }}>⚡</div></div>;
  }
  return <>{children}</>;
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <title>HabitFlow — Win small daily.</title>
        <meta name="description" content="Psychology-driven habit tracking with AI coaching" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>⚡</text></svg>" />
      </head>
      <body>
        <AuthGuard>{children}</AuthGuard>
        <Toaster position="top-center" toastOptions={{ style:{ background:"#162032",color:"#f0f9ff",border:"1px solid #1e3048",fontFamily:"Satoshi,sans-serif",borderRadius:"12px",fontSize:"14px" } }} />
      </body>
    </html>
  );
}
