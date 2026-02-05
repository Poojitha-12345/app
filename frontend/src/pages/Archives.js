import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import axios from "axios";
import {
  Archive,
  Calendar,
  Package,
  BarChart3,
  Loader2,
  Plus,
  Eye,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Archives = () => {
  const { getAuthHeaders, user } = useAuth();
  const [archives, setArchives] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [viewingArchive, setViewingArchive] = useState(null);

  useEffect(() => {
    fetchArchives();
  }, []);

  const fetchArchives = async () => {
    try {
      const response = await axios.get(`${API}/archive`, {
        headers: getAuthHeaders(),
      });
      setArchives(response.data);
    } catch (error) {
      console.error("Archives fetch error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateArchive = async () => {
    if (!selectedMonth) {
      toast.error("Please select a month");
      return;
    }

    setIsCreating(true);
    try {
      const response = await axios.post(
        `${API}/archive/create`,
        null,
        {
          params: { month: selectedMonth },
          headers: getAuthHeaders(),
        }
      );
      toast.success(response.data.message);
      fetchArchives();
      setSelectedMonth("");
    } catch (error) {
      console.error("Create archive error:", error);
      toast.error(error.response?.data?.detail || "Failed to create archive");
    } finally {
      setIsCreating(false);
    }
  };

  const handleViewArchive = async (archiveId) => {
    try {
      const response = await axios.get(`${API}/archive/${archiveId}`, {
        headers: getAuthHeaders(),
      });
      setViewingArchive(response.data);
    } catch (error) {
      console.error("View archive error:", error);
      toast.error("Failed to load archive details");
    }
  };

  const downloadArchiveCSV = (archive) => {
    if (!archive.dispatches || archive.dispatches.length === 0) {
      toast.error("No dispatch data in archive");
      return;
    }

    const data = archive.dispatches.map((d) => ({
      slab_id: d.slab_id,
      length: d.slab_details?.length,
      width: d.slab_details?.width,
      thickness: d.slab_details?.thickness,
      area_sqft: d.slab_details?.area_sqft,
      quality: d.slab_details?.quality,
      vehicle_number: d.vehicle_number,
      party_name: d.party_name,
      loaded_by: d.loaded_by,
      dispatch_date: d.dispatch_date,
      dispatch_time: d.dispatch_time,
    }));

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
    link.download = `archive_${archive.month}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    toast.success("Archive downloaded");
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
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="section-heading text-slate-900 flex items-center gap-3">
            <Archive className="h-10 w-10 text-amber-500" />
            ARCHIVES
          </h1>
          <p className="text-slate-600 text-lg mt-2">
            Monthly dispatch archives for long-term storage
          </p>
        </div>

        {/* Create Archive Button - Admin Only */}
        {user?.role === "admin" && (
          <Dialog>
            <DialogTrigger asChild>
              <Button
                className="btn-industrial bg-slate-900 text-white hover:bg-slate-800"
                data-testid="create-archive-btn"
              >
                <Plus className="mr-2 h-5 w-5" />
                CREATE ARCHIVE
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Create Monthly Archive</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label className="status-label">Select Month</Label>
                  <Input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="input-industrial"
                    data-testid="archive-month-input"
                  />
                </div>
                <p className="text-sm text-slate-500">
                  This will archive all dispatches from the selected month and mark
                  those slabs as archived.
                </p>
                <Button
                  onClick={handleCreateArchive}
                  disabled={isCreating || !selectedMonth}
                  className="w-full btn-industrial bg-slate-900 text-white hover:bg-slate-800"
                  data-testid="confirm-archive-btn"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "CREATE ARCHIVE"
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Archives List */}
      {archives.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {archives.map((archive) => (
            <div
              key={archive.id}
              className="bg-white p-6 rounded-sm shadow-sm border-l-4 border-slate-900"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="status-label">Archive</p>
                  <p className="text-2xl font-bold text-slate-900 font-heading">
                    {archive.month}
                  </p>
                </div>
                <Calendar className="h-8 w-8 text-slate-300" />
              </div>

              <div className="grid grid-cols-2 gap-4 mt-4">
                <div>
                  <p className="text-sm text-slate-500">Dispatches</p>
                  <p className="text-xl font-bold text-slate-900">
                    {archive.dispatch_count}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Total Sq.Ft</p>
                  <p className="text-xl font-bold text-slate-900">
                    {archive.total_sqft?.toFixed(1)}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <Button
                  onClick={() => handleViewArchive(archive.id)}
                  variant="outline"
                  className="flex-1 h-12 border-2 border-slate-300 hover:border-slate-900"
                  data-testid={`view-archive-${archive.id}`}
                >
                  <Eye className="mr-2 h-4 w-4" />
                  View
                </Button>
                <Button
                  onClick={() => downloadArchiveCSV(archive)}
                  variant="outline"
                  className="flex-1 h-12 border-2 border-slate-300 hover:border-slate-900"
                  data-testid={`download-archive-${archive.id}`}
                >
                  <Download className="mr-2 h-4 w-4" />
                  CSV
                </Button>
              </div>

              <p className="text-xs text-slate-400 mt-4">
                Created: {new Date(archive.created_at).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white p-12 rounded-sm shadow-sm text-center">
          <Archive className="h-16 w-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-slate-500">No Archives Yet</h3>
          <p className="text-slate-400 mt-2">
            {user?.role === "admin"
              ? "Create your first archive to preserve monthly dispatch data"
              : "Contact admin to create monthly archives"}
          </p>
        </div>
      )}

      {/* Archive Detail Dialog */}
      <Dialog
        open={!!viewingArchive}
        onOpenChange={() => setViewingArchive(null)}
      >
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Archive className="h-6 w-6 text-amber-500" />
              Archive: {viewingArchive?.month}
            </DialogTitle>
          </DialogHeader>

          {viewingArchive && (
            <div className="space-y-6">
              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-slate-100 p-4 rounded-sm text-center">
                  <Package className="h-8 w-8 text-slate-500 mx-auto mb-2" />
                  <p className="text-2xl font-bold">
                    {viewingArchive.dispatch_count}
                  </p>
                  <p className="text-sm text-slate-500">Dispatches</p>
                </div>
                <div className="bg-slate-100 p-4 rounded-sm text-center">
                  <BarChart3 className="h-8 w-8 text-slate-500 mx-auto mb-2" />
                  <p className="text-2xl font-bold">
                    {viewingArchive.total_sqft?.toFixed(1)}
                  </p>
                  <p className="text-sm text-slate-500">Sq.Ft</p>
                </div>
                <div className="bg-slate-100 p-4 rounded-sm text-center">
                  <Package className="h-8 w-8 text-slate-500 mx-auto mb-2" />
                  <p className="text-2xl font-bold">
                    {viewingArchive.slab_count}
                  </p>
                  <p className="text-sm text-slate-500">Slabs</p>
                </div>
              </div>

              {/* Dispatch List */}
              <div>
                <h3 className="font-bold text-slate-900 mb-3">
                  Dispatch Records ({viewingArchive.dispatches?.length || 0})
                </h3>
                <div className="max-h-[300px] overflow-y-auto border border-slate-200 rounded-sm">
                  <table className="table-industrial">
                    <thead className="sticky top-0">
                      <tr>
                        <th>Slab ID</th>
                        <th>Sq.Ft</th>
                        <th>Party</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {viewingArchive.dispatches?.map((d) => (
                        <tr key={d.id}>
                          <td className="font-mono font-bold">{d.slab_id}</td>
                          <td>{d.slab_details?.area_sqft}</td>
                          <td>{d.party_name}</td>
                          <td>{d.dispatch_date}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <Button
                onClick={() => downloadArchiveCSV(viewingArchive)}
                className="w-full btn-industrial bg-slate-900 text-white hover:bg-slate-800"
              >
                <Download className="mr-2 h-5 w-5" />
                DOWNLOAD FULL ARCHIVE CSV
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Archives;
