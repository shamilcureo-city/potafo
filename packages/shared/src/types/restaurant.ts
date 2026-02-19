export interface Restaurant {
  id: string;
  name: string;
  nameMl?: string | null;
  phone: string;
  whatsappNumber: string;
  virtualNumber?: string | null;
  address?: string | null;
  city?: string | null;
  operatingHours?: OperatingHours | null;
  isActive: boolean;
  subscriptionPlan: string;
  subscriptionEnd?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface OperatingHours {
  [day: string]: { open: string; close: string } | null;
}

export interface RestaurantWithMenu extends Restaurant {
  categories: MenuCategoryWithItems[];
}

export interface MenuCategoryWithItems {
  id: string;
  name: string;
  nameMl?: string | null;
  sortOrder: number;
  isActive: boolean;
  items: MenuItem[];
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  nameMl?: string | null;
  description?: string | null;
  price: number;
  isAvailable: boolean;
  isVeg: boolean;
  imageUrl?: string | null;
  variants: MenuVariant[];
}

export interface MenuVariant {
  id: string;
  name: string;
  nameMl?: string | null;
  priceAdj: number;
}
