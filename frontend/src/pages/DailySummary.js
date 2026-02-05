import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import axios from "axios";
import { format } from "date-fns";
import {
  BarChart3,
  Package,
  Truck,
  Users,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const DailySummary = () => {
  const { getAuthHeaders } = useAuth();
  const [selectedDate, setSelectedDate] = useState(
    format(new Date(), "yyyy-MM-dd")
  );
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchSummary();
  }, [selectedDate]);

  const fetchSummary = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get(`${API}/dispatch/summary`, {
        params: { date: selectedDate },
        headers: getAuthHeaders(),
      });
      setSummary(response.data);
    } catch (error) {
      console.error("Summary fetch error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const changeDate = (days) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    setSelectedDate(format(current, "yyyy-MM-dd"));
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  const commercialCount = summary?.quality_breakup?.commercial?.count || 0;
  const commercialSqft = summary?.quality_breakup?.commercial?.sqft || 0;
  const lowCommercialCount = summary?.quality_breakup?.low_commercial?.count || 0;
  const lowCommercialSqft = summary?.quality_breakup?.low_commercial?.sqft || 0;
  const vehicleList = summary?.vehicle_wise || [];
  const partyList = summary?.party_wise || [];
  const exceptionList = summary?.exceptions || [];

  return (
    <div className="container-industrial">
      <div className="mb-6">
        <h1 className="section-heading text-slate-900 flex items-center gap-3">
          <BarChart3 className="h-10 w-10 text-amber-500" />
          DAILY SUMMARY
        </h1>
        <p className="text-slate-600 text-lg mt-2">
          Dispatch statistics and breakdowns
        </p>
      </div>

      {/* Date Selector */}
      <div className="bg-white p-4 rounded-sm shadow-sm mb-6">
        <div className="flex items-center justify-between gap-4">
          <Button
            onClick={() => changeDate(-1)}
            variant="outline"
            className="h-12 px-4 border-2 border-slate-300 hover:border-slate-900"
            data-testid="prev-date-btn"
          >
            <ChevronLeft className="h-5 w-5" />
            <span className="hidden sm:inline ml-2">Previous</span>
          </Button>

          <div className="flex items-center gap-3 flex-1 justify-center">
            <Calendar className="h-6 w-6 text-slate-500" />
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="h-12 text-lg font-medium border-2 border-slate-300 focus:border-slate-900 rounded-sm max-w-[200px]"
              data-testid="date-selector"
            />
          </div>

          <Button
            onClick={() => changeDate(1)}
            variant="outline"
            className="h-12 px-4 border-2 border-slate-300 hover:border-slate-900"
            disabled={selectedDate >= format(new Date(), "yyyy-MM-dd")}
            data-testid="next-date-btn"
          >
            <span className="hidden sm:inline mr-2">Next</span>
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>

        <p className="text-center text-slate-600 mt-3 text-lg">
          {format(new Date(selectedDate), "EEEE, MMMM d, yyyy")}
        </p>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="dashboard-stat-card primary" data-testid="stat-total-slabs-summary">
          <Package className="h-8 w-8 text-slate-400 mb-2" />
          <p className="summary-value">{summary?.total_slabs || 0}</p>
          <p className="summary-label">Total Slabs</p>
        </div>
        <div className="dashboard-stat-card warning" data-testid="stat-total-sqft-summary">
          <BarChart3 className="h-8 w-8 text-amber-400 mb-2" />
          <p className="summary-value">
            {summary?.total_sqft?.toFixed(1) || "0.0"}
          </p>
          <p className="summary-label">Total Sq.Ft</p>
        </div>
        <div className="dashboard-stat-card success" data-testid="stat-vehicles-summary">
          <Truck className="h-8 w-8 text-green-400 mb-2" />
          <p className="summary-value">{vehicleList.length}</p>
          <p className="summary-label">Vehicles</p>
        </div>
        <div className="dashboard-stat-card danger" data-testid="stat-parties-summary">
          <Users className="h-8 w-8 text-red-400 mb-2" />
          <p className="summary-value">{partyList.length}</p>
          <p className="summary-label">Parties</p>
        </div>
      </div>

      {summary?.total_slabs > 0 ? (
        <>
          {/* Quality Breakdown */}
          <div className="grid lg:grid-cols-2 gap-6 mb-6">
            {/* Quality Stats Cards */}
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-slate-900">QUALITY BREAKDOWN</h3>
              <div className="bg-green-50 p-6 rounded-sm border-l-4 border-green-600">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold uppercase text-green-700">
                      Commercial
                    </p>
                    <p className="text-4xl font-bold text-green-900 mt-1">
                      {commercialCount}
                    </p>
                    <p className="text-green-700">
                      {commercialSqft.toFixed(1)} sq.ft
                    </p>
                  </div>
                  <div className="w-4 h-24 bg-green-600 rounded-sm"></div>
                </div>
              </div>
              <div className="bg-red-50 p-6 rounded-sm border-l-4 border-red-600">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold uppercase text-red-700">
                      Low Commercial
                    </p>
                    <p className="text-4xl font-bold text-red-900 mt-1">
                      {lowCommercialCount}
                    </p>
                    <p className="text-red-700">
                      {lowCommercialSqft.toFixed(1)} sq.ft
                    </p>
                  </div>
                  <div className="w-4 h-24 bg-red-600 rounded-sm"></div>
                </div>
              </div>
            </div>

            {/* Vehicle-wise Breakdown */}
            {vehicleList.length > 0 && (
              <div className="bg-white p-6 rounded-sm shadow-sm">
                <h3 className="text-xl font-bold text-slate-900 mb-4">
                  VEHICLE-WISE
                </h3>
                <div className="space-y-3">
                  {vehicleList.map((v, idx) => (
                    <div key={idx} className="flex justify-between items-center p-3 bg-slate-50 rounded-sm">
                      <span className="font-mono font-bold">{v.vehicle}</span>
                      <div className="text-right">
                        <span className="text-lg font-bold">{v.count} slabs</span>
                        <span className="text-slate-500 ml-2">({v.sqft?.toFixed(1)} sqft)</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Party-wise Breakdown */}
          {partyList.length > 0 && (
            <div className="bg-white p-6 rounded-sm shadow-sm mb-6">
              <h3 className="text-xl font-bold text-slate-900 mb-4">
                PARTY-WISE BREAKDOWN
              </h3>
              <div className="overflow-x-auto">
                <table className="table-industrial">
                  <thead>
                    <tr>
                      <th>Party Name</th>
                      <th className="text-right">Slabs</th>
                      <th className="text-right">Sq.Ft</th>
                    </tr>
                  </thead>
                  <tbody>
                    {partyList.map((party, idx) => (
                      <tr key={idx}>
                        <td className="font-medium">{party.party}</td>
                        <td className="text-right font-bold">{party.count}</td>
                        <td className="text-right">
                          {party.sqft?.toFixed(1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Exceptions */}
          {summary?.manual_entries > 0 && (
            <div className="bg-amber-50 p-6 rounded-sm border-l-4 border-amber-500">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-6 w-6 text-amber-600 flex-shrink-0 mt-1" />
                <div>
                  <h3 className="text-xl font-bold text-amber-800">
                    EXCEPTIONS ({summary.manual_entries})
                  </h3>
                  <p className="text-amber-700 mt-1">
                    The following slabs were dispatched with manual entry (no QR
                    scan):
                  </p>
                  <div className="mt-4 space-y-2">
                    {exceptionList.map((exc, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 bg-amber-100 p-3 rounded-sm"
                      >
                        <span className="font-mono font-bold text-amber-900">
                          {exc.slab_id}
                        </span>
                        <span className="text-amber-700">{exc.reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bg-white p-12 rounded-sm shadow-sm text-center">
          <Package className="h-16 w-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-slate-500">
            No Dispatches on This Date
          </h3>
          <p className="text-slate-400 mt-2">
            Select a different date or start dispatching slabs
          </p>
        </div>
      )}
    </div>
  );
};

export default DailySummary;
