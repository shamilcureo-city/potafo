export default function AnalyticsPage() {
  // Placeholder stats — will be populated from API
  const stats = [
    { label: "Orders Today", value: "0", change: "-" },
    { label: "Revenue Today", value: "\u20B90", change: "-" },
    { label: "Calls Today", value: "0", change: "-" },
    { label: "AI Success Rate", value: "-%", change: "-" },
  ];

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Analytics</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-xl border p-6"
          >
            <div className="text-sm text-gray-500 mb-1">{stat.label}</div>
            <div className="text-3xl font-bold text-gray-900">
              {stat.value}
            </div>
            <div className="text-xs text-gray-400 mt-1">{stat.change}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">Orders by Hour</h2>
          <div className="h-64 flex items-center justify-center text-gray-400">
            Chart will be displayed here after receiving order data
          </div>
        </div>

        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">Top Items</h2>
          <div className="h-64 flex items-center justify-center text-gray-400">
            Top ordered items will appear here
          </div>
        </div>

        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">Call Performance</h2>
          <div className="h-64 flex items-center justify-center text-gray-400">
            AI call completion rates and metrics will appear here
          </div>
        </div>

        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">Peak Hours</h2>
          <div className="h-64 flex items-center justify-center text-gray-400">
            Busiest times of day will be shown here
          </div>
        </div>
      </div>
    </div>
  );
}
