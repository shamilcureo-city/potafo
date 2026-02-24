const BASE_URL = "/api";

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const token = localStorage.getItem("potafo_token");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { ...headers, ...options?.headers },
  });

  if (res.status === 401) {
    localStorage.removeItem("potafo_token");
    window.location.href = "/login";
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: { message: "Request failed" } }));
    throw new Error(error.error?.message || "Request failed");
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  // Auth
  login: (data: { email: string; password: string }) =>
    request<{ token: string; user: any }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  signup: (data: {
    email: string;
    password: string;
    name: string;
    restaurantName: string;
    phone: string;
    whatsappNumber: string;
    city?: string;
  }) =>
    request<{ token: string; user: any }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getMe: () => request<any>("/auth/me"),

  // Restaurants
  getRestaurant: (id: string) => request<any>(`/restaurants/${id}`),
  updateRestaurant: (id: string, data: any) =>
    request<any>(`/restaurants/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  // Menu
  getMenu: (restaurantId: string) =>
    request<any[]>(`/restaurants/${restaurantId}/menu`),
  updateMenuItem: (id: string, data: any) =>
    request<any>(`/menu/items/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  toggleItemAvailability: (id: string) =>
    request<any>(`/menu/items/${id}/availability`, { method: "PATCH" }),

  // Orders
  getOrders: (restaurantId: string, params?: Record<string, string>) => {
    const query = params ? "?" + new URLSearchParams(params).toString() : "";
    return request<any>(`/restaurants/${restaurantId}/orders${query}`);
  },
  getOrder: (id: string) => request<any>(`/orders/${id}`),
  updateOrderStatus: (id: string, status: string) =>
    request<any>(`/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  // Calls
  getCalls: (restaurantId: string) =>
    request<any[]>(`/restaurants/${restaurantId}/calls`),
  getCall: (id: string) => request<any>(`/calls/${id}`),

  // Analytics
  getAnalytics: (restaurantId: string) =>
    request<any>(`/restaurants/${restaurantId}/analytics`),

  // Menu upload (multipart form with image file)
  uploadMenu: async (restaurantId: string, file: File) => {
    const token = localStorage.getItem("potafo_token");
    const formData = new FormData();
    formData.append("menu", file);

    const res = await fetch(
      `/api/restaurants/${restaurantId}/menu/upload`,
      {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      }
    );
    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: { message: "Upload failed" } }));
      throw new Error(error.error?.message || "Upload failed");
    }
    return res.json();
  },
};
