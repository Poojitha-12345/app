import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import LoginPage from "@/pages/LoginPage";
import Dashboard from "@/pages/Dashboard";
import SlabRegistration from "@/pages/SlabRegistration";
import LoadingDispatch from "@/pages/LoadingDispatch";
import DailySummary from "@/pages/DailySummary";
import Reports from "@/pages/Reports";
import UserManagement from "@/pages/UserManagement";
import Archives from "@/pages/Archives";
import BulkImport from "@/pages/BulkImport";
import InventoryDashboard from "@/pages/InventoryDashboard";
import Layout from "@/components/Layout";

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <div className="App">
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="slab-registration" element={<SlabRegistration />} />
              <Route path="dispatch" element={<LoadingDispatch />} />
              <Route path="summary" element={<DailySummary />} />
              <Route path="analytics" element={<InventoryDashboard />} />
              <Route path="reports" element={<Reports />} />
              <Route path="archives" element={<Archives />} />
              <Route
                path="bulk-import"
                element={
                  <ProtectedRoute allowedRoles={["admin", "supervisor"]}>
                    <BulkImport />
                  </ProtectedRoute>
                }
              />
              <Route
                path="users"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <UserManagement />
                  </ProtectedRoute>
                }
              />
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster position="top-center" richColors />
      </div>
    </AuthProvider>
  );
}

export default App;
