"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { TOOLS } from "@/lib/tools";

const OTHER_PAGES: Record<string, string> = {
  "/usage": "Usage",
  "/settings": "Settings",
};

// Breadcrumb in the top bar: "Dashboard / Image Generation".
export const PageTitle = () => {
  const pathname = usePathname() ?? "";
  const tool = TOOLS.find((t) => pathname.startsWith(t.href));
  const label = tool?.label ?? OTHER_PAGES[pathname];

  return (
    <div className="flex items-center gap-x-2 text-sm min-w-0">
      <Link href="/dashboard" className="text-muted-foreground hover:text-foreground transition">
        Dashboard
      </Link>
      {label && (
        <>
          <span className="text-muted-foreground">/</span>
          <span className="font-medium truncate">{label}</span>
        </>
      )}
    </div>
  );
};
