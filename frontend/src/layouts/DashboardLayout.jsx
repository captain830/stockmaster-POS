
import { useState } from "react";
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../hooks/useAuth.js";
import {
  LayoutDashboard, ShoppingCart, Package, Users, Truck,
  Receipt, BarChart3, Settings, LogOut, Store, Tags, Boxes,
  CreditCard, Menu, X, Wallet, ShoppingBag, DollarSign,
  RotateCcw
} from "lucide-react";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/pos", label: "POS Terminal", icon: ShoppingCart },
  { to: "/sales", label: "Sales", icon: Receipt },

  // Returns
  { to: "/returns", label: "Returns", icon: RotateCcw, roles: ["OWNER", "MANAGER", "CASHIER"] },

  { to: "/customers", label: "Customers", icon: Users },
  { to: "/cash-register", label: "Cash Register", icon: Wallet },
  { to: "/purchases", label: "Purchases", icon: ShoppingBag, roles: ["OWNER", "MANAGER", "STOREKEEPER", "SUPER_ADMIN"] },
  { to: "/products", label: "Products", icon: Package, roles: ["OWNER", "MANAGER", "STOREKEEPER", "SUPER_ADMIN"] },
  { to: "/categories", label: "Categories", icon: Tags, roles: ["OWNER", "MANAGER", "SUPER_ADMIN"] },
  { to: "/inventory", label: "Inventory", icon: Boxes, roles: ["OWNER", "MANAGER", "STOREKEEPER", "SUPER_ADMIN"] },
  { to: "/suppliers", label: "Suppliers", icon: Truck, roles: ["OWNER", "MANAGER", "SUPER_ADMIN"] },
  { to: "/expenses", label: "Expenses", icon: DollarSign, roles: ["OWNER", "MANAGER"] },
  { to: "/payments", label: "Payments", icon: CreditCard, roles: ["OWNER", "MANAGER", "SUPER_ADMIN"] },
  { to: "/reports", label: "Reports", icon: BarChart3, roles: ["OWNER", "MANAGER", "SUPER_ADMIN"] },
  { to: "/settings", label: "Settings", icon: Settings, roles: ["OWNER", "SUPER_ADMIN"] },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success("Signed out");
    navigate("/login", { replace: true });
  };

  const canSee = (item) =>
    !item.roles || item.roles.includes(user?.role);

  // Fallback business info
  const businessName = user?.business?.name || "StockMaster";
  const businessLogo = user?.business?.logo;

  const roleLabel =
    user?.role === "SUPER_ADMIN"
      ? "Super Admin"
      : user?.role || "User";

  const SidebarContent = () => (
    <>
      {/* Header — Logo + Business Name */}
      <div className="p-4 border-b flex justify-between items-center shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          {businessLogo ? (
            <img
              src={businessLogo}
              alt={businessName}
              className="w-10 h-10 rounded-md object-cover border shrink-0 bg-muted"
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
          ) : (
            <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
              <Store className="h-5 w-5 text-primary" />
            </div>
          )}

          <div className="min-w-0">
            <p className="font-semibold text-sm truncate">
              {businessName}
            </p>
            <p className="text-[11px] text-muted-foreground truncate">
              {roleLabel} · {user?.fullName?.split(" ")[0] || ""}
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsMobileMenuOpen(false)}
          className="lg:hidden p-1 rounded-md hover:bg-muted text-muted-foreground shrink-0"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV.filter(canSee).map(({ to, label, icon: Icon }) => {
          const active = location.pathname === to;

          return (
            <Link
              key={to}
              to={to}
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition ${
                active
                  ? "bg-primary text-primary-foreground font-medium"
                  : "hover:bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t shrink-0">
        <div className="mb-2 px-3 text-xs text-muted-foreground truncate">
          {user?.email}
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm hover:bg-muted text-muted-foreground hover:text-foreground"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </>
  );

  return (
    <div className="h-screen flex bg-background overflow-hidden">

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 border-r bg-card flex-col shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          <aside className="relative w-64 max-w-[80vw] bg-card h-full flex flex-col shadow-2xl animate-in slide-in-from-left duration-200">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full min-w-0">

        {/* Mobile Header */}
        <header className="lg:hidden h-14 border-b bg-card flex items-center justify-between px-4 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {businessLogo ? (
              <img
                src={businessLogo}
                alt={businessName}
                className="w-8 h-8 rounded-md object-cover border shrink-0 bg-muted"
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
            ) : (
              <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                <Store className="h-4 w-4 text-primary" />
              </div>
            )}

            <span className="font-semibold text-sm truncate">
              {businessName}
            </span>
          </div>

          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 -mr-2 rounded-md hover:bg-muted shrink-0"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto h-full">
          <Outlet />
        </main>

      </div>
    </div>
  );
}
