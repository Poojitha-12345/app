import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import axios from "axios";
import { format, subDays } from "date-fns";
import {
  FileSpreadsheet,
  Download,
  Loader2,
  Calendar,
  Package,
  Truck,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Reports = () => {
  const { getAuthHeaders } = useAuth();
  const [dateRange, setDateRange] = useState({
    start: format(subDays(new Date(), 7), "yyyy-MM-dd"),
    end: format(new Date(), "yyyy-MM-dd"),
  });
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState(null);

  const downloadCSV = (data, filename) => {
    if (!data || data.length === 0) {
      toast.error("No data to export");
      return;
    }

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(","),
      ...data.map((row) =>
        headers
          .map((header) => {
            let cell = row[header];
            if (cell === null || cell === undefined) cell = "";
            if (typeof cell === "string" && (cell.includes(",") || cell.includes('"'))) {
              cell = `"${cell.replace(/"/g, '""')}"`;
            }
            return cell;
          })
          .join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const handleExportSlabs = async (status = null) => {
    setIsExporting(true);
    setExportStatus(null);

    try {
      const params = {};
      if (status) params.status = status;

      const response = await axios.get(`${API}/export/slabs`, {
        params,
        headers: getAuthHeaders(),
      });

      const filename = `slabs_${status || "all"}_${format(new Date(), "yyyy-MM-dd")}.csv`;
      downloadCSV(response.data.data, filename);

      setExportStatus({
        type: "success",
        message: `Exported ${response.data.count} slabs successfully!`,
      });
      toast.success(`Exported ${response.data.count} slabs`);
    } catch (error) {
      console.error("Export error:", error);
      setExportStatus({
        type: "error",
        message: "Failed to export data. Please try again.",
      });
      toast.error("Export failed");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportDispatches = async () => {
    setIsExporting(true);
    setExportStatus(null);

    try {
      const response = await axios.get(`${API}/export/dispatches`, {
        params: {
          start_date: dateRange.start,
          end_date: dateRange.end,
        },
        headers: getAuthHeaders(),
      });

      const filename = `dispatches_${dateRange.start}_to_${dateRange.end}.csv`;
      downloadCSV(response.data.data, filename);

      setExportStatus({
        type: "success",
        message: `Exported ${response.data.count} dispatch records successfully!`,
      });
      toast.success(`Exported ${response.data.count} dispatches`);
    } catch (error) {
      console.error("Export error:", error);
      setExportStatus({
        type: "error",
        message: "Failed to export data. Please try again.",
      });
      toast.error("Export failed");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="container-industrial">
      <div className="mb-6">
        <h1 className="section-heading text-slate-900 flex items-center gap-3">
          <FileSpreadsheet className="h-10 w-10 text-amber-500" />
          REPORTS & EXPORT
        </h1>
        <p className="text-slate-600 text-lg mt-2">
          Export data to CSV for offline analysis
        </p>
      </div>

      <Tabs defaultValue="dispatches" className="w-full">
        <TabsList className="grid w-full grid-cols-2 h-14 bg-slate-200 p-1 rounded-sm">
          <TabsTrigger
            value="dispatches"
            className="h-12 text-lg font-bold data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-sm"
            data-testid="tab-dispatches"
          >
            <Truck className="mr-2 h-5 w-5" />
            Dispatches
          </TabsTrigger>
          <TabsTrigger
            value="slabs"
            className="h-12 text-lg font-bold data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-sm"
            data-testid="tab-slabs"
          >
            <Package className="mr-2 h-5 w-5" />
            Slabs
          </TabsTrigger>
        </TabsList>

        {/* Dispatches Export */}
        <TabsContent value="dispatches" className="mt-6">
          <div className="form-section max-w-xl">
            <h2 className="text-xl font-bold text-slate-900 mb-4">
              EXPORT DISPATCH RECORDS
            </h2>

            <div className="space-y-6">
              {/* Date Range */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="status-label">Start Date</Label>
                  <Input
                    type="date"
                    value={dateRange.start}
                    onChange={(e) =>
                      setDateRange((prev) => ({ ...prev, start: e.target.value }))
                    }
                    className="input-industrial"
                    data-testid="export-start-date"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="status-label">End Date</Label>
                  <Input
                    type="date"
                    value={dateRange.end}
                    onChange={(e) =>
                      setDateRange((prev) => ({ ...prev, end: e.target.value }))
                    }
                    className="input-industrial"
                    data-testid="export-end-date"
                  />
                </div>
              </div>

              {/* Quick Selections */}
              <div className="space-y-2">
                <Label className="status-label">Quick Select</Label>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setDateRange({
                        start: format(new Date(), "yyyy-MM-dd"),
                        end: format(new Date(), "yyyy-MM-dd"),
                      })
                    }
                    className="h-12 border-2 border-slate-300 hover:border-slate-900"
                    data-testid="quick-today"
                  >
                    Today
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setDateRange({
                        start: format(subDays(new Date(), 7), "yyyy-MM-dd"),
                        end: format(new Date(), "yyyy-MM-dd"),
                      })
                    }
                    className="h-12 border-2 border-slate-300 hover:border-slate-900"
                    data-testid="quick-week"
                  >
                    Last 7 Days
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setDateRange({
                        start: format(subDays(new Date(), 30), "yyyy-MM-dd"),
                        end: format(new Date(), "yyyy-MM-dd"),
                      })
                    }
                    className="h-12 border-2 border-slate-300 hover:border-slate-900"
                    data-testid="quick-month"
                  >
                    Last 30 Days
                  </Button>
                </div>
              </div>

              {/* Export Button */}
              <Button
                onClick={handleExportDispatches}
                disabled={isExporting}
                className="w-full btn-industrial bg-slate-900 text-white hover:bg-slate-800"
                data-testid="export-dispatches-btn"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Exporting...
                  </>
                ) : (
                  <>
                    <Download className="mr-2 h-5 w-5" />
                    EXPORT DISPATCHES TO CSV
                  </>
                )}
              </Button>

              {/* Export Info */}
              <div className="bg-slate-100 p-4 rounded-sm text-sm">
                <p className="font-bold text-slate-700 mb-2">
                  Exported fields include:
                </p>
                <p className="text-slate-600">
                  Slab ID, Dimensions, Area, Quality, Vehicle Number, Party Name,
                  Loaded By, Dispatch Date & Time
                </p>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Slabs Export */}
        <TabsContent value="slabs" className="mt-6">
          <div className="form-section max-w-xl">
            <h2 className="text-xl font-bold text-slate-900 mb-4">
              EXPORT SLAB INVENTORY
            </h2>

            <div className="space-y-4">
              <Button
                onClick={() => handleExportSlabs()}
                disabled={isExporting}
                className="w-full btn-industrial bg-slate-900 text-white hover:bg-slate-800"
                data-testid="export-all-slabs-btn"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Exporting...
                  </>
                ) : (
                  <>
                    <Download className="mr-2 h-5 w-5" />
                    EXPORT ALL SLABS
                  </>
                )}
              </Button>

              <div className="grid grid-cols-2 gap-4">
                <Button
                  onClick={() => handleExportSlabs("available")}
                  disabled={isExporting}
                  variant="outline"
                  className="h-14 border-2 border-green-600 text-green-700 hover:bg-green-50"
                  data-testid="export-available-btn"
                >
                  <Package className="mr-2 h-5 w-5" />
                  Available Only
                </Button>
                <Button
                  onClick={() => handleExportSlabs("dispatched")}
                  disabled={isExporting}
                  variant="outline"
                  className="h-14 border-2 border-amber-600 text-amber-700 hover:bg-amber-50"
                  data-testid="export-dispatched-btn"
                >
                  <Truck className="mr-2 h-5 w-5" />
                  Dispatched Only
                </Button>
              </div>

              {/* Export Info */}
              <div className="bg-slate-100 p-4 rounded-sm text-sm">
                <p className="font-bold text-slate-700 mb-2">
                  Exported fields include:
                </p>
                <p className="text-slate-600">
                  Slab ID, Length, Width, Thickness, Area, Quality, Cutting Date,
                  Status, Created Date
                </p>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Export Status */}
      {exportStatus && (
        <div
          className={`mt-6 p-4 rounded-sm flex items-center gap-3 ${
            exportStatus.type === "success"
              ? "bg-green-50 border-l-4 border-green-600"
              : "bg-red-50 border-l-4 border-red-600"
          }`}
        >
          <CheckCircle2
            className={`h-6 w-6 ${
              exportStatus.type === "success" ? "text-green-600" : "text-red-600"
            }`}
          />
          <p
            className={`font-medium ${
              exportStatus.type === "success" ? "text-green-700" : "text-red-700"
            }`}
          >
            {exportStatus.message}
          </p>
        </div>
      )}
    </div>
  );
};

export default Reports;
