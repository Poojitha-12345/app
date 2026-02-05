import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import axios from "axios";
import {
  Package,
  Truck,
  BarChart3,
  Plus,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Dashboard = () => {
  const { getAuthHeaders, user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    total: 0,
    available: 0,
    dispatched: 0,
  });
  const [todaySummary, setTodaySummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [slabsRes, summaryRes] = await Promise.all([
        axios.get(`${API}/slabs/count`, { headers: getAuthHeaders() }),
        axios.get(`${API}/dispatch/summary`, { headers: getAuthHeaders() }),
      ]);
      setStats(slabsRes.data);
      setTodaySummary(summaryRes.data);
    } catch (error) {
      console.error("Dashboard fetch error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="container-industrial">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="section-heading text-slate-900">
          Welcome, {user?.full_name?.split(" ")[0]}
        </h1>
        <p className="text-slate-600 text-lg mt-2">
          {new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="dashboard-stat-card primary" data-testid="stat-total-slabs">
          <p className="status-label">Total Slabs</p>
          <p className="summary-value text-slate-900">{stats.total}</p>
        </div>
        <div className="dashboard-stat-card success" data-testid="stat-available">
          <p className="status-label">Available</p>
          <p className="summary-value text-green-600">{stats.available}</p>
        </div>
        <div className="dashboard-stat-card warning" data-testid="stat-dispatched">
          <p className="status-label">Dispatched</p>
          <p className="summary-value text-amber-600">{stats.dispatched}</p>
        </div>
        <div className="dashboard-stat-card danger" data-testid="stat-today">
          <p className="status-label">Today's Dispatch</p>
          <p className="summary-value text-red-600">
            {todaySummary?.total_slabs || 0}
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <h2 className="text-2xl font-bold font-heading text-slate-900 mb-4">
        QUICK ACTIONS
      </h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <button
          onClick={() => navigate("/slab-registration")}
          className="quick-action-btn"
          data-testid="quick-register-slab"
        >
          <Plus className="h-10 w-10 text-slate-700 mb-2" />
          <span className="text-lg font-bold text-slate-900">Register Slab</span>
        </button>
        <button
          onClick={() => navigate("/dispatch")}
          className="quick-action-btn"
          data-testid="quick-dispatch"
        >
          <Truck className="h-10 w-10 text-slate-700 mb-2" />
          <span className="text-lg font-bold text-slate-900">Dispatch Slab</span>
        </button>
        <button
          onClick={() => navigate("/summary")}
          className="quick-action-btn"
          data-testid="quick-summary"
        >
          <BarChart3 className="h-10 w-10 text-slate-700 mb-2" />
          <span className="text-lg font-bold text-slate-900">View Summary</span>
        </button>
        <button
          onClick={() => navigate("/reports")}
          className="quick-action-btn"
          data-testid="quick-reports"
        >
          <Package className="h-10 w-10 text-slate-700 mb-2" />
          <span className="text-lg font-bold text-slate-900">Export Data</span>
        </button>
      </div>

      {/* Today's Summary */}
      {todaySummary && (
        <div className="bg-white rounded-sm shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold font-heading text-slate-900">
              TODAY'S SUMMARY
            </h2>
            <Button
              onClick={() => navigate("/summary")}
              variant="ghost"
              className="text-slate-600 hover:text-slate-900"
              data-testid="view-full-summary"
            >
              View Full <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="status-label">Total Slabs</p>
              <p className="text-3xl font-bold text-slate-900">
                {todaySummary.total_slabs}
              </p>
            </div>
            <div>
              <p className="status-label">Total Sq.Ft</p>
              <p className="text-3xl font-bold text-slate-900">
                {todaySummary.total_sqft?.toFixed(1)}
              </p>
            </div>
            <div>
              <p className="status-label flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-green-600"></span>
                Commercial
              </p>
              <p className="text-3xl font-bold text-green-600">
                {todaySummary.quality_breakup?.commercial?.count || 0}
              </p>
            </div>
            <div>
              <p className="status-label flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-600"></span>
                Low Commercial
              </p>
              <p className="text-3xl font-bold text-red-600">
                {todaySummary.quality_breakup?.low_commercial?.count || 0}
              </p>
            </div>
          </div>

          {/* Exceptions Alert */}
          {todaySummary.manual_entries > 0 && (
            <div className="mt-6 p-4 bg-amber-50 border-l-4 border-amber-500 rounded-sm flex items-start gap-3">
              <AlertCircle className="h-6 w-6 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-amber-800">
                  {todaySummary.manual_entries} Manual Entries
                </p>
                <p className="text-amber-700 text-sm">
                  Some slabs were dispatched without QR scan
                </p>
              </div>
            </div>
          )}

          {todaySummary.total_slabs === 0 && (
            <div className="mt-6 p-4 bg-slate-50 rounded-sm flex items-center justify-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-slate-400" />
              <p className="text-slate-500">No dispatches recorded today</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
