import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";

// Authentication Pages
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";

// Layout and Protection
import DashboardLayout from "./layouts/DashboardLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";

// Main Pages
import Dashboard from "./pages/Dashboard.jsx";
import POS from "./pages/POS.jsx";
import Sales from "./pages/Sales.jsx";
import Customers from "./pages/Customers.jsx";
import CashRegister from "./pages/CashRegister.jsx";

// Product Management
import Products from "./pages/Products.jsx";
import Categories from "./pages/Categories.jsx";
import Suppliers from "./pages/Suppliers.jsx";

// Inventory Management
import Inventory from "./pages/Inventory.jsx";
import Purchases from "./pages/Purchases.jsx";

// Financial Management
import Payments from "./pages/Payments.jsx";
import Expenses from "./pages/Expenses.jsx";
import Reports from "./pages/Reports.jsx";

// Settings
import Settings from "./pages/Settings.jsx";

export default function App() {
  return (
    <>
      <Toaster position="top-right" richColors />

      <Routes>
        {/* =================================
            PUBLIC AUTHENTICATION ROUTES
        ================================= */}

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* =================================
            PROTECTED DASHBOARD ROUTES
        ================================= */}

        <Route
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          {/* Dashboard */}
          <Route path="/" element={<Dashboard />} />

          {/* Sales and POS */}
          <Route path="/pos" element={<POS />} />
          <Route path="/sales" element={<Sales />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/cash-register" element={<CashRegister />} />

          {/* Product Management */}
          <Route
            path="/products"
            element={
              <ProtectedRoute
                roles={["OWNER", "MANAGER", "STOREKEEPER", "SUPER_ADMIN"]}
              >
                <Products />
              </ProtectedRoute>
            }
          />

          <Route
            path="/categories"
            element={
              <ProtectedRoute
                roles={["OWNER", "MANAGER", "SUPER_ADMIN"]}
              >
                <Categories />
              </ProtectedRoute>
            }
          />

          <Route
            path="/suppliers"
            element={
              <ProtectedRoute
                roles={["OWNER", "MANAGER", "SUPER_ADMIN"]}
              >
                <Suppliers />
              </ProtectedRoute>
            }
          />

          {/* Inventory Management */}
          <Route
            path="/inventory"
            element={
              <ProtectedRoute
                roles={["OWNER", "MANAGER", "STOREKEEPER", "SUPER_ADMIN"]}
              >
                <Inventory />
              </ProtectedRoute>
            }
          />

          <Route
            path="/purchases"
            element={
              <ProtectedRoute
                roles={["OWNER", "MANAGER", "STOREKEEPER", "SUPER_ADMIN"]}
              >
                <Purchases />
              </ProtectedRoute>
            }
          />

          {/* Financial Management */}
          <Route
            path="/payments"
            element={
              <ProtectedRoute
                roles={["OWNER", "MANAGER", "SUPER_ADMIN"]}
              >
                <Payments />
              </ProtectedRoute>
            }
          />

          <Route
            path="/expenses"
            element={
              <ProtectedRoute
                roles={["OWNER", "MANAGER", "SUPER_ADMIN"]}
              >
                <Expenses />
              </ProtectedRoute>
            }
          />

          {/* Reports */}
          <Route
            path="/reports"
            element={
              <ProtectedRoute
                roles={["OWNER", "MANAGER", "SUPER_ADMIN"]}
              >
                <Reports />
              </ProtectedRoute>
            }
          />

          {/* Settings */}
          <Route
            path="/settings"
            element={
              <ProtectedRoute
                roles={["OWNER", "SUPER_ADMIN"]}
              >
                <Settings />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* =================================
            UNKNOWN ROUTES
        ================================= */}

        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </>
  );
}