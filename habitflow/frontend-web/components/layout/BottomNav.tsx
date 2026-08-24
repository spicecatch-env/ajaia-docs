"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BarChart2, Bot, Users, User } from "lucide-react";
import { motion } from "framer-motion";
import clsx from "clsx";

const NAV = [
  { href: "/dashboard",  label: "Home",      Icon: Home },
  { href: "/analytics",  label: "Analytics", Icon: BarChart2 },
  { href: "/coach",      label: "AI Coach",  Icon: Bot },
  { href: "/community",  label: "Community", Icon: Users },
  { href: "/profile",    label: "Profile",   Icon: User },
];

export default function BottomNav() {
  const path = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100
                    flex items-center justify-around px-2 pb-safe z-30 h-16">
      {NAV.map(({ href, label, Icon }) => {
        const active = path.startsWith(href);
        return (
          <Link key={href} href={href}
            className="flex flex-col items-center gap-0.5 flex-1 py-2 relative">
            {active && (
              <motion.div
                layoutId="nav-pill"
                className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1
                           bg-primary-500 rounded-b-full"
              />
            )}
            <Icon
              size={22}
              strokeWidth={active ? 2.5 : 1.8}
              className={clsx(
                "transition-colors",
                active ? "text-primary-500" : "text-slate-400"
              )}
            />
            <span className={clsx(
              "text-[10px] font-bold transition-colors",
              active ? "text-primary-500" : "text-slate-400"
            )}>
              {label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
