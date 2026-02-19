import { Link, useLocation, Outlet } from "react-router-dom";
import { useAuthStore } from "../store/auth";
import clsx from "clsx";

const navItems = [
  { path: "/orders", label: "Live Orders", icon: "ClipboardList" },
  { path: "/history", label: "Order History", icon: "History" },
  { path: "/menu", label: "Menu", icon: "UtensilsCrossed" },
  { path: "/calls", label: "Call Log", icon: "Phone" },
  { path: "/analytics", label: "Analytics", icon: "BarChart3" },
  { path: "/settings", label: "Settings", icon: "Settings" },
];

export default function Layout() {
  const location = useLocation();
  const { user, logout } = useAuthStore();

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-900 text-white flex flex-col">
        <div className="p-6">
          <h1 className="text-2xl font-bold text-primary-400">Potafo</h1>
          <p className="text-sm text-gray-400 mt-1">Restaurant Dashboard</p>
        </div>

        <nav className="flex-1 px-4">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={clsx(
                "flex items-center gap-3 px-4 py-3 rounded-lg mb-1 text-sm transition-colors",
                location.pathname === item.path
                  ? "bg-primary-600 text-white"
                  : "text-gray-300 hover:bg-gray-800"
              )}
            >
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-800">
          <div className="text-sm text-gray-400 mb-2">{user?.name}</div>
          <button
            onClick={logout}
            className="text-sm text-red-400 hover:text-red-300"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
