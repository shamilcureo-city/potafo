import { useState, useEffect } from "react";
import { useAuthStore } from "../../store/auth";
import { api } from "../../services/api";

const STATUS_COLORS: Record<string, string> = {
  IN_PROGRESS: "bg-blue-100 text-blue-800",
  COMPLETED: "bg-green-100 text-green-800",
  FALLBACK: "bg-yellow-100 text-yellow-800",
  MISSED: "bg-red-100 text-red-800",
  FAILED: "bg-gray-100 text-gray-800",
};

export default function CallsPage() {
  const [calls, setCalls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    async function fetch() {
      if (!user?.restaurantId) return;
      try {
        const data = await api.getCalls(user.restaurantId);
        setCalls(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, [user?.restaurantId]);

  function formatDuration(seconds?: number) {
    if (!seconds) return "-";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${String(secs).padStart(2, "0")}`;
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Call Log</h1>

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-6 py-3 font-medium text-gray-500">
                Caller
              </th>
              <th className="text-left px-6 py-3 font-medium text-gray-500">
                Status
              </th>
              <th className="text-left px-6 py-3 font-medium text-gray-500">
                Duration
              </th>
              <th className="text-left px-6 py-3 font-medium text-gray-500">
                AI Confidence
              </th>
              <th className="text-left px-6 py-3 font-medium text-gray-500">
                Order
              </th>
              <th className="text-left px-6 py-3 font-medium text-gray-500">
                Date
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-gray-400">
                  Loading...
                </td>
              </tr>
            ) : calls.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-gray-400">
                  No calls yet. Calls from your Exotel virtual number will appear here.
                </td>
              </tr>
            ) : (
              calls.map((call) => (
                <tr key={call.id} className="border-b hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium">
                    {call.callerNumber}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[call.status] ?? "bg-gray-100"}`}
                    >
                      {call.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-500">
                    {formatDuration(call.duration)}
                  </td>
                  <td className="px-6 py-4">
                    {call.aiConfidence != null ? (
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-primary-500 h-2 rounded-full"
                            style={{
                              width: `${Math.round(call.aiConfidence * 100)}%`,
                            }}
                          />
                        </div>
                        <span className="text-xs text-gray-500">
                          {Math.round(call.aiConfidence * 100)}%
                        </span>
                      </div>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {call.order ? (
                      <span className="text-primary-600">
                        #{call.order.orderNumber}
                      </span>
                    ) : call.fallbackReason ? (
                      <span className="text-yellow-600 text-xs">
                        {call.fallbackReason}
                      </span>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="px-6 py-4 text-gray-500">
                    {new Date(call.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
