import { auth } from "@clerk/nextjs";
import { BarChart3 } from "lucide-react";
import { redirect } from "next/navigation";

import { Heading } from "@/components/heading";
import { LocalTime } from "@/components/local-time";
import { Card } from "@/components/ui/card";
import prismadb from "@/lib/prismadb";

export const dynamic = "force-dynamic";

const TOOL_LABELS: Record<string, string> = {
  conversation: "Conversation",
  code: "Code",
  image: "Image",
  voice: "Voice",
  vision: "Vision",
  "assistant-router": "Assistant router",
};

const DAYS = 30;

const UsagePage = async () => {
  const { userId } = auth();
  if (!userId) redirect("/sign-in");

  const since = new Date(Date.now() - DAYS * 24 * 60 * 60 * 1000);
  const where = { userId, createdAt: { gte: since } };

  const [byTool, recent] = await Promise.all([
    prismadb.usageLog.groupBy({
      by: ["tool"],
      where,
      _count: { _all: true },
      _avg: { latencyMs: true },
      _sum: { promptTokens: true, completionTokens: true },
    }),
    prismadb.usageLog.findMany({ where, orderBy: { createdAt: "desc" }, take: 15 }),
  ]);

  const failures = await prismadb.usageLog.count({ where: { ...where, success: false } });
  const routed = await prismadb.usageLog.count({ where: { ...where, routedBy: "assistant" } });

  const totalRequests = byTool.reduce((sum, row) => sum + row._count._all, 0);
  const totalTokens = byTool.reduce(
    (sum, row) => sum + (row._sum.promptTokens ?? 0) + (row._sum.completionTokens ?? 0),
    0
  );
  const avgLatency = totalRequests
    ? Math.round(byTool.reduce((sum, row) => sum + (row._avg.latencyMs ?? 0) * row._count._all, 0) / totalRequests)
    : 0;
  const successRate = totalRequests ? Math.round(((totalRequests - failures) / totalRequests) * 100) : 100;

  const stats = [
    { label: "AI calls", value: totalRequests.toLocaleString() },
    { label: "Tokens", value: totalTokens.toLocaleString() },
    { label: "Avg latency", value: `${(avgLatency / 1000).toFixed(1)}s` },
    { label: "Success rate", value: `${successRate}%` },
  ];

  const rows = [...byTool].sort((a, b) => b._count._all - a._count._all);
  const maxCount = rows[0]?._count._all ?? 1;

  return (
    <div>
      <Heading
        title="Usage"
        description={`Your AI calls over the last ${DAYS} days, logged per request.`}
        icon={BarChart3}
        iconColor="text-sky-500"
        bgColor="bg-sky-500/10"
      />
      <div className="px-4 lg:px-8 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <Card key={stat.label} className="p-4">
              <div className="text-xs text-muted-foreground">{stat.label}</div>
              <div className="text-2xl font-bold tabular-nums">{stat.value}</div>
            </Card>
          ))}
        </div>

        {totalRequests === 0 ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">
            No usage yet. Try any tool and it will show up here.
          </Card>
        ) : (
          <>
            <Card className="p-6 space-y-4">
              <div className="font-semibold">By tool</div>
              {rows.map((row) => (
                <div key={row.tool} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>{TOOL_LABELS[row.tool] ?? row.tool}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {row._count._all} calls, {((row._avg.latencyMs ?? 0) / 1000).toFixed(1)}s avg
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-signal"
                      style={{ width: `${(row._count._all / maxCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                {routed} of these calls were chosen automatically by the Smart Assistant.
              </p>
            </Card>

            <Card className="p-6">
              <div className="font-semibold mb-4">Recent calls</div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="pb-2 pr-4 font-medium">Time</th>
                      <th className="pb-2 pr-4 font-medium">Tool</th>
                      <th className="pb-2 pr-4 font-medium">Model</th>
                      <th className="pb-2 pr-4 font-medium text-right">Latency</th>
                      <th className="pb-2 pr-4 font-medium text-right">Tokens</th>
                      <th className="pb-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((log) => (
                      <tr key={log.id} className="border-t">
                        <td className="py-2 pr-4 whitespace-nowrap">
                          <LocalTime iso={log.createdAt.toISOString()} />
                        </td>
                        <td className="py-2 pr-4 whitespace-nowrap">
                          {TOOL_LABELS[log.tool] ?? log.tool}
                          {log.routedBy && <span className="text-xs text-muted-foreground"> (via Assistant)</span>}
                        </td>
                        <td className="py-2 pr-4 text-xs text-muted-foreground">{log.model}</td>
                        <td className="py-2 pr-4 text-right tabular-nums">{(log.latencyMs / 1000).toFixed(1)}s</td>
                        <td className="py-2 pr-4 text-right tabular-nums">
                          {log.promptTokens != null || log.completionTokens != null
                            ? ((log.promptTokens ?? 0) + (log.completionTokens ?? 0)).toLocaleString()
                            : "—"}
                        </td>
                        <td className="py-2">{log.success ? "OK" : <span className="text-red-600">Failed</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </div>
    </div>
  );
};

export default UsagePage;
