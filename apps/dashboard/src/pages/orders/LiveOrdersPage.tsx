import { useState, useEffect, useCallback } from "react";
import { useAuthStore } from "../../store/auth";
import { api } from "../../services/api";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  ACCEPTED: "bg-blue-100 text-blue-800",
  PREPARING: "bg-orange-100 text-orange-800",
  READY: "bg-green-100 text-green-800",
};

const NEXT_STATUS: Record<string, string> = {
  PENDING: "ACCEPTED",
  ACCEPTED: "PREPARING",
  PREPARING: "READY",
  READY: "DELIVERED",
};

export default function LiveOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const user = useAuthStore((s) => s.user);

  const fetchOrders = useCallback(async () => {
    if (!user?.restaurantId) return;
    try {
      const data = await api.getOrders(user.restaurantId, { status: "PENDING" });
      // Also get ACCEPTED, PREPARING, READY
      const active = await api.getOrders(user.restaurantId);
      setOrders(
        (active.orders ?? []).filter((o: any) =>
          ["PENDING", "ACCEPTED", "PREPARING", "READY"].includes(o.status)
        )
      );
    } catch (err) {
      console.error("Failed to load orders:", err);
    } finally {
      setLoading(false);
    }
  }, [user?.restaurantId]);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  async function handleStatusUpdate(orderId: string, currentStatus: string) {
    const nextStatus = NEXT_STATUS[currentStatus];
    if (!nextStatus) return;
    await api.updateOrderStatus(orderId, nextStatus);
    fetchOrders();
  }

  async function handleReject(orderId: string) {
    await api.updateOrderStatus(orderId, "CANCELLED");
    fetchOrders();
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="text-gray-500">Loading orders...</div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Live Orders</h1>
        <span className="text-sm text-gray-500">
          {orders.length} active order{orders.length !== 1 ? "s" : ""}
        </span>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-xl border p-12 text-center">
          <p className="text-gray-500 text-lg">No active orders</p>
          <p className="text-gray-400 text-sm mt-2">
            New orders from phone calls will appear here
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-xl border shadow-sm p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="font-bold text-lg">
                  #{order.orderNumber}
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[order.status] ?? "bg-gray-100 text-gray-800"}`}
                >
                  {order.status}
                </span>
              </div>

              <div className="text-sm text-gray-500 mb-3">
                {order.customerPhone}
                {order.customerName && ` - ${order.customerName}`}
              </div>

              <div className="space-y-2 mb-4">
                {order.items?.map((item: any) => (
                  <div
                    key={item.id}
                    className="flex justify-between text-sm"
                  >
                    <span>
                      {item.quantity}x {item.menuItem?.name}
                      {item.variantName && ` (${item.variantName})`}
                    </span>
                    <span className="font-medium">
                      {"\u20B9"}{Number(item.unitPrice) * item.quantity}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t pt-3 flex items-center justify-between">
                <span className="font-bold">
                  Total: {"\u20B9"}{Number(order.totalAmount)}
                </span>
                <span className="text-xs text-gray-400 uppercase">
                  {order.type}
                </span>
              </div>

              <div className="mt-4 flex gap-2">
                {NEXT_STATUS[order.status] && (
                  <button
                    onClick={() =>
                      handleStatusUpdate(order.id, order.status)
                    }
                    className="flex-1 bg-primary-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-primary-700"
                  >
                    {order.status === "PENDING"
                      ? "Accept"
                      : order.status === "ACCEPTED"
                        ? "Start Preparing"
                        : order.status === "PREPARING"
                          ? "Mark Ready"
                          : "Mark Delivered"}
                  </button>
                )}
                {order.status === "PENDING" && (
                  <button
                    onClick={() => handleReject(order.id)}
                    className="px-4 py-2 border border-red-300 text-red-600 rounded-lg text-sm hover:bg-red-50"
                  >
                    Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
