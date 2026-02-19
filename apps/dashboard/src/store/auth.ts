import { create } from "zustand";
import { api } from "../services/api";

interface SignupData {
  email: string;
  password: string;
  name: string;
  restaurantName: string;
  phone: string;
  whatsappNumber: string;
  city?: string;
}

interface AuthState {
  user: any | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (data: SignupData) => Promise<void>;
  logout: () => void;
  loadUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem("potafo_token"),
  isLoading: true,

  login: async (email, password) => {
    const { token, user } = await api.login({ email, password });
    localStorage.setItem("potafo_token", token);
    set({ token, user, isLoading: false });
  },

  signup: async (data) => {
    const { token, user } = await api.signup(data);
    localStorage.setItem("potafo_token", token);
    set({ token, user, isLoading: false });
  },

  logout: () => {
    localStorage.removeItem("potafo_token");
    set({ user: null, token: null });
  },

  loadUser: async () => {
    try {
      const user = await api.getMe();
      set({ user, isLoading: false });
    } catch {
      localStorage.removeItem("potafo_token");
      set({ user: null, token: null, isLoading: false });
    }
  },
}));
