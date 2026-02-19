export type OrderStatus =
  | "PENDING"
  | "ACCEPTED"
  | "PREPARING"
  | "READY"
  | "DELIVERED"
  | "CANCELLED"
  | "CALLBACK_NEEDED";

export type OrderType = "DELIVERY" | "PICKUP" | "DINEIN";

export interface Order {
  id: string;
  restaurantId: string;
  orderNumber: number;
  customerPhone: string;
  customerName?: string | null;
  status: OrderStatus;
  type: OrderType;
  totalAmount: number;
  notes?: string | null;
  callId?: string | null;
  whatsappAlertSent: boolean;
  createdAt: Date;
  updatedAt: Date;
  items: OrderItem[];
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  quantity: number;
  variantName?: string | null;
  unitPrice: number;
  notes?: string | null;
}

export interface CreateOrderInput {
  restaurantId: string;
  customerPhone: string;
  customerName?: string;
  type: OrderType;
  notes?: string;
  callId?: string;
  items: CreateOrderItemInput[];
}

export interface CreateOrderItemInput {
  menuItemId: string;
  quantity: number;
  variantName?: string;
  unitPrice: number;
  notes?: string;
}
