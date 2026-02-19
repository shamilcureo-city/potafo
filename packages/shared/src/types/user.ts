export type UserRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "RESTAURANT_OWNER"
  | "RESTAURANT_STAFF";

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  restaurantId?: string | null;
  isActive: boolean;
  createdAt: Date;
}

export interface AuthPayload {
  userId: string;
  email: string;
  role: UserRole;
  restaurantId?: string | null;
}

export interface LoginResponse {
  token: string;
  user: User;
}
