import Link from "next/link";

import MobileSidebar from "@/components/mobile-sidebar";
import { PageTitle } from "@/components/page-title";
import { CommandHint } from "@/components/command-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { ThemedUserButton } from "@/components/themed-user-button";
import { Badge } from "@/components/ui/badge";
import { UpgradeButton } from "@/components/upgrade-button";
import { MAX_FREE_COUNTS } from "@/constants";
import { getApiLimitCount } from "@/lib/api-limit";
import { checkSubscription } from "@/lib/subscription";

const Navbar = async () => {
  const [apiLimitCount, isPro] = await Promise.all([getApiLimitCount(), checkSubscription()]);

  return (
    <div className="sticky top-0 z-30 flex items-center gap-x-3 px-4 py-3 mb-4 border-b bg-background/85 backdrop-blur">
      <MobileSidebar isPro={isPro} apiLimitCount={apiLimitCount} />
      <PageTitle />
      <div className="ml-auto flex items-center gap-x-2 sm:gap-x-3">
        <CommandHint />
        <ThemeToggle />
        {isPro ? (
          <Badge variant="premium">Pro</Badge>
        ) : (
          <>
            <Link
              href="/settings"
              className="hidden sm:block text-xs text-muted-foreground hover:text-foreground transition tabular-nums"
            >
              {Math.max(MAX_FREE_COUNTS - apiLimitCount, 0)} free left
            </Link>
            <UpgradeButton />
          </>
        )}
        <ThemedUserButton />
      </div>
    </div>
  );
};

export default Navbar;
