import { useState, useEffect } from "react";
import { useAuthStore } from "../../store/auth";
import { api } from "../../services/api";

interface Stats {
  ordersToday: number;
  ordersYesterday: number;
  revenueToday: number;
  revenueYesterday: number;
  callsToday: number;
  callsYesterday: number;
  aiSuccessRate: number;
}

interface OrdersByHour {
  hour: number;
  count: number;
  revenue: number;
}

interface TopItem {
  menuItemId: string;
  name: string;
  totalQuantity: number;
  totalRevenue: number;
}

interface CallPerformance {
  total: number;
  completed: number;
  fallback: number;
  missed: number;
  failed: number;
  avgConfidence: number;
  avgDuration: number;
}

function trendLabel(today: number, yesterday: number): string {
  if (yesterday === 0) return today > 0 ? "+100%" : "-";
  const pct = Math.round(((today - yesterday) / yesterday) * 100);
  return pct >= 0 ? `+${pct}%` : `${pct}%`;
}

function trendColor(today: number, yesterday: number): string {
  if (yesterday === 0) return today > 0 ? "text-green-600" : "text-gray-400";
  return today >= yesterday ? "text-green-600" : "text-red-500";
}

export default function AnalyticsPage() {
  const [data, setData] = useState<{
    stats: Stats;
    ordersByHour: OrdersByHour[];
    topItems: TopItem[];
    callPerformance: CallPerformance;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    async function fetchAnalytics() {
      if (!user?.restaurantId) return;
      try {
        const result = await api.getAnalytics(user.restaurantId);
        setData(result);
      } catch (err) {
        console.error("Failed to load analytics:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchAnalytics();
  }, [user?.restaurantId]);

  if (loading) {
    return (
      <div className="p-8 text-gray-500">Loading analytics...</div>
    );
  }

  if (!data) {
    return (
      <div className="p-8 text-gray-500">Failed to load analytics data.</div>
    );
  }

  const { stats, ordersByHour, topItems, callPerformance } = data;

  const statCards = [
    {
      label: "Orders Today",
      value: String(stats.ordersToday),
      trend: trendLabel(stats.ordersToday, stats.ordersYesterday),
      trendColor: trendColor(stats.ordersToday, stats.ordersYesterday),
    },
    {
      label: "Revenue Today",
      value: `\u20B9${stats.revenueToday.toLocaleString("en-IN")}`,
      trend: trendLabel(stats.revenueToday, stats.revenueYesterday),
      trendColor: trendColor(stats.revenueToday, stats.revenueYesterday),
    },
    {
      label: "Calls Today",
      value: String(stats.callsToday),
      trend: trendLabel(stats.callsToday, stats.callsYesterday),
      trendColor: trendColor(stats.callsToday, stats.callsYesterday),
    },
    {
      label: "AI Success Rate",
      value: `${stats.aiSuccessRate}%`,
      trend: stats.aiSuccessRate >= 80 ? "Good" : stats.aiSuccessRate > 0 ? "Needs improvement" : "-",
      trendColor: stats.aiSuccessRate >= 80 ? "text-green-600" : stats.aiSuccessRate > 0 ? "text-yellow-600" : "text-gray-400",
    },
  ];

  // Find max for bar chart scaling
  const maxOrdersInHour = Math.max(...ordersByHour.map((h) => h.count), 1);
  const maxItemQty = Math.max(...topItems.map((i) => i.totalQuantity), 1);

  // Filter to business hours (8 AM - 11 PM)
  const businessHours = ordersByHour.filter((h) => h.hour >= 8 && h.hour <= 23);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Analytics</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border p-6">
            <div className="text-sm text-gray-500 mb-1">{stat.label}</div>
            <div className="text-3xl font-bold text-gray-900">{stat.value}</div>
            <div className={`text-xs mt-1 ${stat.trendColor}`}>
              {stat.trend} vs yesterday
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Orders by Hour */}
        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">Orders by Hour</h2>
          {businessHours.every((h) => h.count === 0) ? (
            <div className="h-64 flex items-center justify-center text-gray-400">
              No orders today yet
            </div>
          ) : (
            <div className="h-64 flex items-end gap-1">
              {businessHours.map((h) => (
                <div key={h.hour} className="flex-1 flex flex-col items-center">
                  <div
                    className="w-full bg-primary-500 rounded-t transition-all"
                    style={{
                      height: `${(h.count / maxOrdersInHour) * 200}px`,
                      minHeight: h.count > 0 ? "4px" : "0px",
                    }}
                    title={`${h.count} orders, \u20B9${h.revenue}`}
                  />
                  <span className="text-[10px] text-gray-400 mt-1">
                    {h.hour > 12 ? `${h.hour - 12}p` : h.hour === 12 ? "12p" : `${h.hour}a`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Items */}
        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">Top Items (7 days)</h2>
          {topItems.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-gray-400">
              No orders in the last 7 days
            </div>
          ) : (
            <div className="space-y-3">
              {topItems.map((item, i) => (
                <div key={item.menuItemId} className="flex items-center gap-3">
                  <span className="text-sm font-medium text-gray-400 w-5">
                    {i + 1}
                  </span>
                  <div className="flex-1">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium">{item.name}</span>
                      <span className="text-gray-500">
                        {item.totalQuantity} sold
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div
                        className="bg-primary-500 h-2 rounded-full transition-all"
                        style={{
                          width: `${(item.totalQuantity / maxItemQty) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-medium text-gray-700 w-16 text-right">
                    {"\u20B9"}{item.totalRevenue.toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Call Performance */}
        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">Call Performance (7 days)</h2>
          {callPerformance.total === 0 ? (
            <div className="h-64 flex items-center justify-center text-gray-400">
              No calls in the last 7 days
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">
                    {callPerformance.total}
                  </div>
                  <div className="text-xs text-gray-500">Total Calls</div>
                </div>
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-700">
                    {callPerformance.total > 0
                      ? Math.round(
                          (callPerformance.completed / callPerformance.total) *
                            100
                        )
                      : 0}
                    %
                  </div>
                  <div className="text-xs text-gray-500">AI Completion</div>
                </div>
              </div>

              {/* Status breakdown */}
              <div className="space-y-2">
                {[
                  { label: "Completed", value: callPerformance.completed, color: "bg-green-500" },
                  { label: "Fallback", value: callPerformance.fallback, color: "bg-yellow-500" },
                  { label: "Missed", value: callPerformance.missed, color: "bg-gray-400" },
                  { label: "Failed", value: callPerformance.failed, color: "bg-red-500" },
                ].map((s) => (
                  <div key={s.label} className="flex items-center gap-2 text-sm">
                    <div className={`w-3 h-3 rounded-full ${s.color}`} />
                    <span className="flex-1 text-gray-600">{s.label}</span>
                    <span className="font-medium">{s.value}</span>
                    <span className="text-gray-400 w-10 text-right">
                      {callPerformance.total > 0
                        ? `${Math.round((s.value / callPerformance.total) * 100)}%`
                        : "0%"}
                    </span>
                  </div>
                ))}
              </div>

              {/* Avg metrics */}
              <div className="border-t pt-3 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-gray-500">Avg Confidence</div>
                  <div className="font-semibold">
                    {(callPerformance.avgConfidence * 100).toFixed(0)}%
                  </div>
                </div>
                <div>
                  <div className="text-gray-500">Avg Duration</div>
                  <div className="font-semibold">
                    {callPerformance.avgDuration > 0
                      ? `${Math.round(callPerformance.avgDuration)}s`
                      : "-"}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Peak Hours */}
        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">Peak Hours</h2>
          {businessHours.every((h) => h.count === 0) ? (
            <div className="h-64 flex items-center justify-center text-gray-400">
              No order data available yet
            </div>
          ) : (
            <div className="space-y-2">
              {[...businessHours]
                .sort((a, b) => b.count - a.count)
                .filter((h) => h.count > 0)
                .slice(0, 8)
                .map((h) => {
                  const label =
                    h.hour > 12
                      ? `${h.hour - 12}:00 PM`
                      : h.hour === 12
                        ? "12:00 PM"
                        : `${h.hour}:00 AM`;
                  return (
                    <div key={h.hour} className="flex items-center gap-3 text-sm">
                      <span className="w-16 text-gray-500">{label}</span>
                      <div className="flex-1 bg-gray-100 rounded-full h-3">
                        <div
                          className="bg-orange-400 h-3 rounded-full transition-all"
                          style={{
                            width: `${(h.count / maxOrdersInHour) * 100}%`,
                          }}
                        />
                      </div>
                      <span className="font-medium w-8 text-right">
                        {h.count}
                      </span>
                      <span className="text-gray-400 w-16 text-right">
                        {"\u20B9"}{h.revenue.toLocaleString("en-IN")}
                      </span>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
