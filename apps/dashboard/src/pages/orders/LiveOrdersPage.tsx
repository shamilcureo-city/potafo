import { useState, useEffect, useRef, useCallback } from "react";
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

const ACTIVE_STATUSES = ["PENDING", "ACCEPTED", "PREPARING", "READY"];

export default function LiveOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const user = useAuthStore((s) => s.user);
  const eventSourceRef = useRef<EventSource | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Play notification sound for new orders
  const playNotification = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio("data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQ==");
    }
    audioRef.current.play().catch(() => {});
  }, []);

  useEffect(() => {
    if (!user?.restaurantId) return;

    const token = localStorage.getItem("potafo_token");
    const url = `/api/restaurants/${user.restaurantId}/orders/live`;

    // Use SSE for real-time updates
    const eventSource = new EventSource(
      `${url}${url.includes("?") ? "&" : "?"}token=${token}`
    );
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      setConnected(true);
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        switch (data.type) {
          case "init":
          case "sync":
            // Full order list — replace current state
            setOrders(
              (data.orders ?? []).filter((o: any) =>
                ACTIVE_STATUSES.includes(o.status)
              )
            );
            setLoading(false);
            break;

          case "new_order":
            // New order arrived — add to list
            if (data.order && ACTIVE_STATUSES.includes(data.order.status)) {
              setOrders((prev) => {
                const exists = prev.some((o) => o.id === data.order.id);
                if (exists) return prev;
                return [data.order, ...prev];
              });
              playNotification();
            }
            break;

          case "order_update":
            // Order status changed — update or remove
            if (data.order) {
              setOrders((prev) => {
                if (ACTIVE_STATUSES.includes(data.order.status)) {
                  // Update existing order
                  const exists = prev.some((o) => o.id === data.order.id);
                  if (exists) {
                    return prev.map((o) =>
                      o.id === data.order.id ? data.order : o
                    );
                  }
                  return [data.order, ...prev];
                } else {
                  // Remove completed/cancelled order
                  return prev.filter((o) => o.id !== data.order.id);
                }
              });
            }
            break;
        }
      } catch {}
    };

    eventSource.onerror = () => {
      setConnected(false);
    };

    return () => {
      eventSource.close();
      eventSourceRef.current = null;
    };
  }, [user?.restaurantId, playNotification]);

  async function handleStatusUpdate(orderId: string, currentStatus: string) {
    const nextStatus = NEXT_STATUS[currentStatus];
    if (!nextStatus) return;
    try {
      const updated = await api.updateOrderStatus(orderId, nextStatus);
      // Optimistically update the UI
      setOrders((prev) => {
        if (ACTIVE_STATUSES.includes(updated.status)) {
          return prev.map((o) => (o.id === updated.id ? updated : o));
        }
        return prev.filter((o) => o.id !== updated.id);
      });
    } catch (err) {
      console.error("Failed to update order status:", err);
    }
  }

  async function handleReject(orderId: string) {
    try {
      await api.updateOrderStatus(orderId, "CANCELLED");
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
    } catch (err) {
      console.error("Failed to reject order:", err);
    }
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
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">Live Orders</h1>
          <span
            className={`w-2 h-2 rounded-full ${connected ? "bg-green-500" : "bg-red-500"}`}
            title={connected ? "Connected" : "Reconnecting..."}
          />
        </div>
        <span className="text-sm text-gray-500">
          {orders.length} active order{orders.length !== 1 ? "s" : ""}
        </span>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-xl border p-12 text-center">
          <p className="text-gray-500 text-lg">No active orders</p>
          <p className="text-gray-400 text-sm mt-2">
            New orders from phone calls will appear here in real-time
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
