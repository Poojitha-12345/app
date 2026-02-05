import React from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  LayoutDashboard,
  Package,
  Truck,
  BarChart3,
  FileSpreadsheet,
  Archive,
  Users,
  LogOut,
  Menu,
  X,
  Upload,
  PieChart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";

const navItems = [
  { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { path: "/slab-registration", label: "Register", icon: Package },
  { path: "/dispatch", label: "Dispatch", icon: Truck },
  { path: "/summary", label: "Summary", icon: BarChart3 },
  { path: "/analytics", label: "Analytics", icon: PieChart },
  { path: "/reports", label: "Reports", icon: FileSpreadsheet },
  { path: "/archives", label: "Archives", icon: Archive },
];

const supervisorItems = [{ path: "/bulk-import", label: "Bulk Import", icon: Upload }];
const adminItems = [{ path: "/users", label: "Users", icon: Users }];

const Layout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  let allNavItems = [...navItems];
  if (user?.role === "supervisor" || user?.role === "admin") {
    allNavItems = [...allNavItems, ...supervisorItems];
  }
  if (user?.role === "admin") {
    allNavItems = [...allNavItems, ...adminItems];
  }

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Desktop Header */}
      <header className="hidden md:block nav-industrial sticky top-0 z-50">
        <div className="container-industrial">
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center gap-3">
              <Package className="h-8 w-8 text-amber-500" />
              <div>
                <h1 className="text-xl font-bold font-heading tracking-tight">
                  GALAXY GRANITE
                </h1>
                <p className="text-xs text-slate-400 uppercase tracking-wider">
                  Dispatch System
                </p>
              </div>
            </div>

            <nav className="flex items-center gap-1">
              {allNavItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-4 py-2 rounded-sm transition-colors ${
                      isActive
                        ? "bg-amber-500 text-slate-900 font-bold"
                        : "text-slate-300 hover:bg-slate-800"
                    }`
                  }
                  data-testid={`nav-${item.path.replace("/", "")}`}
                >
                  <item.icon className="h-5 w-5" />
                  <span className="hidden lg:inline">{item.label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm font-medium">{user?.full_name}</p>
                <p className="text-xs text-slate-400 uppercase">
                  {user?.role}
                </p>
              </div>
              <Button
                onClick={handleLogout}
                variant="ghost"
                size="icon"
                className="text-slate-400 hover:text-white hover:bg-slate-800"
                data-testid="logout-btn"
              >
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Header */}
      <header className="md:hidden nav-industrial sticky top-0 z-50">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-2">
            <Package className="h-6 w-6 text-amber-500" />
            <span className="font-bold font-heading">GALAXY GRANITE</span>
          </div>

          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="text-white"
                data-testid="mobile-menu-btn"
              >
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 bg-slate-900 border-slate-800 p-0">
              <div className="p-6 border-b border-slate-800">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">{user?.full_name}</p>
                    <p className="text-slate-400 text-sm uppercase">
                      {user?.role}
                    </p>
                  </div>
                  <SheetClose asChild>
                    <Button variant="ghost" size="icon" className="text-slate-400">
                      <X className="h-5 w-5" />
                    </Button>
                  </SheetClose>
                </div>
              </div>

              <nav className="p-4 space-y-2">
                {allNavItems.map((item) => (
                  <SheetClose asChild key={item.path}>
                    <NavLink
                      to={item.path}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-4 py-4 rounded-sm transition-colors text-lg ${
                          isActive
                            ? "bg-amber-500 text-slate-900 font-bold"
                            : "text-slate-300 hover:bg-slate-800"
                        }`
                      }
                      data-testid={`mobile-nav-${item.path.replace("/", "")}`}
                    >
                      <item.icon className="h-6 w-6" />
                      {item.label}
                    </NavLink>
                  </SheetClose>
                ))}
              </nav>

              <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-800">
                <Button
                  onClick={handleLogout}
                  variant="ghost"
                  className="w-full justify-start text-slate-400 hover:text-white hover:bg-slate-800 py-4 text-lg"
                  data-testid="mobile-logout-btn"
                >
                  <LogOut className="h-6 w-6 mr-3" />
                  Logout
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-nav">
        {navItems.slice(0, 5).map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `mobile-nav-item ${isActive ? "active" : ""}`
            }
            data-testid={`bottom-nav-${item.path.replace("/", "")}`}
          >
            <item.icon className="h-6 w-6" />
            <span className="text-xs mt-1">{item.label.split(" ")[0]}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default Layout;
