"use client";

import { BarChart3, LayoutDashboard, Settings, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { FreeCounter } from "@/components/free-counter";
import { Wordmark } from "@/components/logo";
import { TOOLS } from "@/lib/tools";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  icon: LucideIcon;
  href: string;
  color?: string;
}

const SECTIONS: { title?: string; items: NavItem[] }[] = [
  {
    items: [{ label: "Dashboard", icon: LayoutDashboard, href: "/dashboard", color: "text-sky-500" }],
  },
  {
    title: "Tools",
    items: TOOLS.map(({ label, icon, href, color }) => ({ label, icon, href, color })),
  },
  {
    title: "Account",
    items: [
      { label: "Usage", icon: BarChart3, href: "/usage", color: "text-sky-300" },
      { label: "Settings", icon: Settings, href: "/settings" },
    ],
  },
];

interface SidebarProps {
  apiLimitCount: number;
  isPro: boolean;
}

const Sidebar = ({ apiLimitCount = 0, isPro = false }: SidebarProps) => {
  const pathname = usePathname();

  return (
    <div className="space-y-4 py-4 flex flex-col h-full bg-ink text-white">
      <div className="px-3 py-2 flex-1 overflow-y-auto">
        <Link href="/" aria-label="SmartAI home page" className="flex items-center pl-3 mb-8 text-white">
          <Wordmark />
        </Link>
        <nav className="space-y-5" aria-label="Main">
          {SECTIONS.map((section, i) => (
            <div key={i} className="space-y-1">
              {section.title && (
                <p className="px-3 pb-1 text-xs font-medium text-white/45">
                  {section.title}
                </p>
              )}
              {section.items.map((item) => {
                const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
                return (
                  <Link
                    href={item.href}
                    key={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative text-sm group flex px-3 py-2.5 w-full justify-start font-medium cursor-pointer rounded-lg transition-colors hover:text-white hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal",
                      active
                        ? "text-white bg-white/[0.07] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-signal"
                        : "text-white/60"
                    )}
                  >
                    <div className="flex items-center flex-1">
                      <item.icon className={cn("h-5 w-5 mr-3", item.color)} />
                      {item.label}
                    </div>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </div>
      <FreeCounter isPro={isPro} apiLimitCount={apiLimitCount} />
    </div>
  );
};

export default Sidebar;
