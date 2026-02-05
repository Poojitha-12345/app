import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import axios from "axios";
import {
  BarChart3,
  Package,
  Truck,
  TrendingUp,
  Calendar,
  Users,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
  AreaChart,
  Area,
} from "recharts";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const COLORS = {
  primary: "#0F172A",
  secondary: "#F59E0B",
  commercial: "#16A34A",
  low_commercial: "#DC2626",
  available: "#3B82F6",
  dispatched: "#F59E0B",
  archived: "#6B7280",
};

const InventoryDashboard = () => {
  const { getAuthHeaders } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [inventoryData, setInventoryData] = useState(null);
  const [dispatchTrend, setDispatchTrend] = useState(null);
  const [trendDays, setTrendDays] = useState("30");

  useEffect(() => {
    fetchData();
  }, [trendDays]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [inventoryRes, trendRes] = await Promise.all([
        axios.get(`${API}/analytics/inventory`, { headers: getAuthHeaders() }),
        axios.get(`${API}/analytics/dispatch-trend`, {
          params: { days: parseInt(trendDays) },
          headers: getAuthHeaders(),
        }),
      ]);
      setInventoryData(inventoryRes.data);
      setDispatchTrend(trendRes.data);
    } catch (error) {
      console.error("Analytics fetch error:", error);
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

  const statusPieData = inventoryData
    ? [
        { name: "Available", value: inventoryData.summary.available_slabs, color: COLORS.available },
        { name: "Dispatched", value: inventoryData.summary.dispatched_slabs, color: COLORS.dispatched },
        { name: "Archived", value: inventoryData.summary.archived_slabs, color: COLORS.archived },
      ]
    : [];

  const qualityPieData = inventoryData
    ? [
        { name: "Commercial", value: inventoryData.quality_distribution.commercial.count, color: COLORS.commercial },
        { name: "Low Commercial", value: inventoryData.quality_distribution.low_commercial.count, color: COLORS.low_commercial },
      ]
    : [];

  return (
    <div className="container-industrial">
      <div className="mb-6 flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="section-heading text-slate-900 flex items-center gap-3">
            <BarChart3 className="h-10 w-10 text-amber-500" />
            INVENTORY DASHBOARD
          </h1>
          <p className="text-slate-600 text-lg mt-2">
            Real-time inventory analytics and trends
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={trendDays} onValueChange={setTrendDays}>
            <SelectTrigger className="w-40 h-12 border-2 border-slate-300" data-testid="trend-period-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 Days</SelectItem>
              <SelectItem value="14">Last 14 Days</SelectItem>
              <SelectItem value="30">Last 30 Days</SelectItem>
              <SelectItem value="60">Last 60 Days</SelectItem>
              <SelectItem value="90">Last 90 Days</SelectItem>
            </SelectContent>
          </Select>
          <Button
            onClick={fetchData}
            variant="outline"
            className="h-12 border-2 border-slate-300 hover:border-slate-900"
            data-testid="refresh-analytics-btn"
          >
            <RefreshCw className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="dashboard-stat-card primary" data-testid="analytics-total-slabs">
          <Package className="h-8 w-8 text-slate-400 mb-2" />
          <p className="summary-value">{inventoryData?.summary.total_slabs || 0}</p>
          <p className="summary-label">Total Slabs</p>
        </div>
        <div className="dashboard-stat-card" style={{ borderLeftColor: COLORS.available }} data-testid="analytics-available">
          <div className="h-8 w-8 rounded-full mb-2" style={{ backgroundColor: COLORS.available }}></div>
          <p className="summary-value text-blue-600">{inventoryData?.summary.available_slabs || 0}</p>
          <p className="summary-label">Available</p>
        </div>
        <div className="dashboard-stat-card warning" data-testid="analytics-dispatched">
          <Truck className="h-8 w-8 text-amber-400 mb-2" />
          <p className="summary-value text-amber-600">{inventoryData?.summary.dispatched_slabs || 0}</p>
          <p className="summary-label">Dispatched</p>
        </div>
        <div className="dashboard-stat-card success" data-testid="analytics-total-sqft">
          <TrendingUp className="h-8 w-8 text-green-400 mb-2" />
          <p className="summary-value text-green-600">{inventoryData?.summary.total_sqft?.toLocaleString() || 0}</p>
          <p className="summary-label">Total Sq.Ft</p>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Status Distribution Pie */}
        <div className="bg-white p-6 rounded-sm shadow-sm">
          <h3 className="text-xl font-bold text-slate-900 mb-4">STATUS DISTRIBUTION</h3>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {statusPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`${value} slabs`, "Count"]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 mt-4">
            {statusPieData.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></span>
                <span className="text-sm">{item.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Quality Distribution Pie */}
        <div className="bg-white p-6 rounded-sm shadow-sm">
          <h3 className="text-xl font-bold text-slate-900 mb-4">QUALITY DISTRIBUTION</h3>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={qualityPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {qualityPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`${value} slabs`, "Count"]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 mt-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">
                {inventoryData?.quality_distribution.commercial.sqft?.toFixed(0) || 0}
              </p>
              <p className="text-sm text-slate-600">Commercial Sq.Ft</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-red-600">
                {inventoryData?.quality_distribution.low_commercial.sqft?.toFixed(0) || 0}
              </p>
              <p className="text-sm text-slate-600">Low Commercial Sq.Ft</p>
            </div>
          </div>
        </div>
      </div>

      {/* Dispatch Trend Chart */}
      <div className="bg-white p-6 rounded-sm shadow-sm mb-6">
        <h3 className="text-xl font-bold text-slate-900 mb-4">
          DISPATCH TREND (Last {trendDays} Days)
        </h3>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dispatchTrend?.daily_trend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
                tickFormatter={(date) => date.slice(5)}
              />
              <YAxis />
              <Tooltip
                formatter={(value, name) => [
                  name === "sqft" ? `${value.toFixed(1)} sq.ft` : `${value} slabs`,
                  name === "sqft" ? "Area" : "Slabs",
                ]}
                labelFormatter={(label) => `Date: ${label}`}
              />
              <Legend />
              <Area
                type="monotone"
                dataKey="count"
                stroke={COLORS.primary}
                fill={COLORS.primary}
                fillOpacity={0.3}
                name="Slabs"
              />
              <Area
                type="monotone"
                dataKey="sqft"
                stroke={COLORS.secondary}
                fill={COLORS.secondary}
                fillOpacity={0.3}
                name="Sq.Ft"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Quality Trend */}
      <div className="bg-white p-6 rounded-sm shadow-sm mb-6">
        <h3 className="text-xl font-bold text-slate-900 mb-4">QUALITY TREND</h3>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dispatchTrend?.daily_trend || []} barCategoryGap="20%">
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
                tickFormatter={(date) => date.slice(5)}
              />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="commercial" fill={COLORS.commercial} name="Commercial" stackId="a" />
              <Bar dataKey="low_commercial" fill={COLORS.low_commercial} name="Low Commercial" stackId="a" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Parties & Vehicles */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Top Parties */}
        <div className="bg-white p-6 rounded-sm shadow-sm">
          <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Users className="h-6 w-6 text-amber-500" />
            TOP PARTIES
          </h3>
          {dispatchTrend?.top_parties?.length > 0 ? (
            <div className="space-y-3">
              {dispatchTrend.top_parties.slice(0, 5).map((party, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-sm">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-sm">
                      {idx + 1}
                    </span>
                    <span className="font-medium truncate max-w-[150px]">{party.party}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{party.count} slabs</p>
                    <p className="text-sm text-slate-500">{party.sqft?.toFixed(0)} sq.ft</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 text-center py-8">No dispatch data available</p>
          )}
        </div>

        {/* Top Vehicles */}
        <div className="bg-white p-6 rounded-sm shadow-sm">
          <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Truck className="h-6 w-6 text-amber-500" />
            TOP VEHICLES
          </h3>
          {dispatchTrend?.top_vehicles?.length > 0 ? (
            <div className="space-y-3">
              {dispatchTrend.top_vehicles.slice(0, 5).map((vehicle, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-sm">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-amber-500 text-slate-900 flex items-center justify-center font-bold text-sm">
                      {idx + 1}
                    </span>
                    <span className="font-mono font-medium">{vehicle.vehicle}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{vehicle.count} slabs</p>
                    <p className="text-sm text-slate-500">{vehicle.sqft?.toFixed(0)} sq.ft</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 text-center py-8">No dispatch data available</p>
          )}
        </div>
      </div>

      {/* Monthly Trend */}
      {inventoryData?.monthly_trend?.length > 0 && (
        <div className="bg-white p-6 rounded-sm shadow-sm mt-6">
          <h3 className="text-xl font-bold text-slate-900 mb-4">
            <Calendar className="h-6 w-6 text-amber-500 inline mr-2" />
            MONTHLY REGISTRATION TREND
          </h3>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={inventoryData.monthly_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip
                  formatter={(value, name) => [
                    name === "sqft" ? `${value.toFixed(0)} sq.ft` : `${value} slabs`,
                    name === "sqft" ? "Area" : "Registered",
                  ]}
                />
                <Legend />
                <Bar dataKey="count" fill={COLORS.primary} name="Slabs Registered" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryDashboard;
