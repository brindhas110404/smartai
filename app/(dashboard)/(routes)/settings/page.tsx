import { BarChart3, Settings, Sparkles } from "lucide-react";
import Link from "next/link";

import { Heading } from "@/components/heading";
import { SubscriptionButton } from "@/components/subscription-button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { MAX_FREE_COUNTS } from "@/constants";
import { getApiLimitCount } from "@/lib/api-limit";
import { checkSubscription } from "@/lib/subscription";

const SettingsPage = async () => {
  const [isPro, used] = await Promise.all([checkSubscription(), getApiLimitCount()]);

  return (
    <div>
      <Heading
        title="Settings"
        description="Manage your plan and account."
        icon={Settings}
        iconColor="text-foreground"
        bgColor="bg-muted"
      />
      <div className="px-4 lg:px-8 space-y-4 max-w-2xl">
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <span className="font-semibold">Current plan</span>
            {isPro ? (
              <Badge variant="premium">Pro</Badge>
            ) : (
              <Badge variant="outline">Free</Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {isPro
              ? "You have unlimited generations across every tool."
              : `You have used ${Math.min(used, MAX_FREE_COUNTS)} of ${MAX_FREE_COUNTS} free generations. Pro removes the limit.`}
          </p>
          <SubscriptionButton isPro={isPro} />
        </Card>

        <div className="grid sm:grid-cols-2 gap-4">
          <Link href="/usage">
            <Card className="p-4 hover:border-foreground/25 transition-colors flex items-center gap-3">
              <BarChart3 className="w-5 h-5 text-sky-500" />
              <div>
                <div className="font-medium text-sm">View usage</div>
                <div className="text-xs text-muted-foreground">Calls, tokens, and latency</div>
              </div>
            </Card>
          </Link>
          <Link href="/assistant">
            <Card className="p-4 hover:border-foreground/25 transition-colors flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <div>
                <div className="font-medium text-sm">Open Smart Assistant</div>
                <div className="text-xs text-muted-foreground">Ask anything in one place</div>
              </div>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
