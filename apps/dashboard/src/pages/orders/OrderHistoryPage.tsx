import { useState, useEffect } from "react";
import { useAuthStore } from "../../store/auth";
import { api } from "../../services/api";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  ACCEPTED: "bg-blue-100 text-blue-800",
  PREPARING: "bg-orange-100 text-orange-800",
  READY: "bg-green-100 text-green-800",
  DELIVERED: "bg-emerald-100 text-emerald-800",
  CANCELLED: "bg-red-100 text-red-800",
  CALLBACK_NEEDED: "bg-purple-100 text-purple-800",
};

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    async function fetch() {
      if (!user?.restaurantId) return;
      setLoading(true);
      try {
        const params: Record<string, string> = {
          page: String(page),
          limit: "20",
        };
        if (statusFilter) params.status = statusFilter;
        const data = await api.getOrders(user.restaurantId, params);
        setOrders(data.orders ?? []);
        setTotal(data.total ?? 0);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, [user?.restaurantId, page, statusFilter]);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Order History</h1>

      <div className="flex items-center gap-4 mb-6">
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="border rounded-lg px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="DELIVERED">Delivered</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="CALLBACK_NEEDED">Callback Needed</option>
        </select>
        <span className="text-sm text-gray-500">{total} total orders</span>
      </div>

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-6 py-3 font-medium text-gray-500">
                Order #
              </th>
              <th className="text-left px-6 py-3 font-medium text-gray-500">
                Customer
              </th>
              <th className="text-left px-6 py-3 font-medium text-gray-500">
                Items
              </th>
              <th className="text-left px-6 py-3 font-medium text-gray-500">
                Total
              </th>
              <th className="text-left px-6 py-3 font-medium text-gray-500">
                Status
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
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-gray-400">
                  No orders found
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id} className="border-b hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium">
                    #{order.orderNumber}
                  </td>
                  <td className="px-6 py-4">{order.customerPhone}</td>
                  <td className="px-6 py-4 text-gray-500">
                    {order.items?.length ?? 0} items
                  </td>
                  <td className="px-6 py-4 font-medium">
                    {"\u20B9"}{Number(order.totalAmount)}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[order.status] ?? "bg-gray-100"}`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-500">
                    {new Date(order.createdAt).toLocaleDateString("en-IN", {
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

      {total > 20 && (
        <div className="flex items-center justify-center gap-2 mt-4">
          <button
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="px-4 py-2 border rounded-lg text-sm disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-sm text-gray-500">
            Page {page} of {Math.ceil(total / 20)}
          </span>
          <button
            disabled={page >= Math.ceil(total / 20)}
            onClick={() => setPage(page + 1)}
            className="px-4 py-2 border rounded-lg text-sm disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
