import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import axios from "axios";
import { QrReader } from "react-qr-reader";
import {
  Truck,
  Search,
  ScanLine,
  Keyboard,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Package,
  Camera,
  CameraOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const LoadingDispatch = () => {
  const { getAuthHeaders } = useAuth();
  const searchInputRef = useRef(null);

  const [scanMode, setScanMode] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [foundSlab, setFoundSlab] = useState(null);
  const [searchError, setSearchError] = useState("");

  const [parties, setParties] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  const [dispatchForm, setDispatchForm] = useState({
    vehicle_number: "",
    party_name: "",
    loaded_by: "",
  });

  const [isDispatching, setIsDispatching] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastDispatch, setLastDispatch] = useState(null);

  useEffect(() => {
    fetchAutoCompleteData();
  }, []);

  useEffect(() => {
    if (!scanMode && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [scanMode]);

  const fetchAutoCompleteData = async () => {
    try {
      const [partiesRes, vehiclesRes] = await Promise.all([
        axios.get(`${API}/parties`, { headers: getAuthHeaders() }),
        axios.get(`${API}/vehicles`, { headers: getAuthHeaders() }),
      ]);
      setParties(partiesRes.data || []);
      setVehicles(vehiclesRes.data || []);
    } catch (error) {
      console.error("Autocomplete fetch error:", error);
    }
  };

  const handleQRScan = (result) => {
    if (result?.text) {
      const scannedId = result.text.trim().toUpperCase();
      setSearchValue(scannedId);
      setCameraActive(false);
      toast.success(`Scanned: ${scannedId}`);
      // Auto-search after scan
      handleSearchWithId(scannedId);
    }
  };

  const handleQRError = (error) => {
    console.error("QR Scan error:", error);
  };

  const handleSearchWithId = async (slabId) => {
    if (!slabId.trim()) return;

    setIsSearching(true);
    setSearchError("");
    setFoundSlab(null);

    try {
      const response = await axios.get(`${API}/slabs/${slabId.trim()}`, {
        headers: getAuthHeaders(),
      });
      
      if (response.data.status === "dispatched") {
        setSearchError("This slab has already been dispatched");
        toast.error("Slab already dispatched!");
      } else if (response.data.status === "archived") {
        setSearchError("This slab has been archived");
        toast.error("Slab is archived!");
      } else {
        setFoundSlab(response.data);
        toast.success("Slab found!");
      }
    } catch (error) {
      console.error("Search error:", error);
      if (error.response?.status === 404) {
        setSearchError("Slab not found. Please check the ID and try again.");
        toast.error("Slab not found!");
      } else {
        setSearchError("Error searching for slab. Please try again.");
        toast.error("Search failed!");
      }
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!searchValue.trim()) {
      toast.error("Please enter a Slab ID");
      return;
    }
    handleSearchWithId(searchValue.trim());
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const handleDispatch = async (e) => {
    e.preventDefault();

    if (!foundSlab) {
      toast.error("Please search for a slab first");
      return;
    }

    if (!dispatchForm.vehicle_number || !dispatchForm.party_name || !dispatchForm.loaded_by) {
      toast.error("Please fill all dispatch details");
      return;
    }

    setIsDispatching(true);

    try {
      const response = await axios.post(
        `${API}/dispatch`,
        {
          slab_id: foundSlab.slab_id,
          vehicle_number: dispatchForm.vehicle_number,
          party_name: dispatchForm.party_name,
          loaded_by: dispatchForm.loaded_by,
          manual_entry: !scanMode,
        },
        { headers: getAuthHeaders() }
      );

      setLastDispatch(response.data);
      setShowSuccess(true);
      toast.success("Slab dispatched successfully!");

      // Reset form
      setFoundSlab(null);
      setSearchValue("");
      setDispatchForm({
        vehicle_number: "",
        party_name: "",
        loaded_by: "",
      });

      // Refresh autocomplete data
      fetchAutoCompleteData();
    } catch (error) {
      console.error("Dispatch error:", error);
      toast.error(error.response?.data?.detail || "Failed to dispatch slab");
    } finally {
      setIsDispatching(false);
    }
  };

  const handleClearSearch = () => {
    setFoundSlab(null);
    setSearchValue("");
    setSearchError("");
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  };

  const toggleCamera = () => {
    setCameraActive(!cameraActive);
    if (!cameraActive) {
      setScanMode(true);
    }
  };

  return (
    <div className="container-industrial">
      {/* Scan Mode Indicator */}
      {scanMode && cameraActive && (
        <div className="scan-mode-active">
          CAMERA ACTIVE - Point at QR Code
        </div>
      )}

      <div className="mb-6">
        <h1 className="section-heading text-slate-900 flex items-center gap-3">
          <Truck className="h-10 w-10 text-amber-500" />
          LOADING / DISPATCH
        </h1>
        <p className="text-slate-600 text-lg mt-2">
          Scan QR or enter Slab ID to record dispatch
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Search Section */}
        <div className="form-section">
          <h2 className="text-xl font-bold text-slate-900 mb-4">
            STEP 1: Find Slab
          </h2>

          {/* Mode Toggle */}
          <div className="flex gap-2 mb-6">
            <Button
              onClick={() => { setScanMode(true); toggleCamera(); }}
              variant={scanMode && cameraActive ? "default" : "outline"}
              className={`flex-1 h-14 text-lg ${
                scanMode && cameraActive
                  ? "bg-amber-500 text-slate-900 hover:bg-amber-400"
                  : "border-2 border-slate-300"
              }`}
              data-testid="scan-mode-btn"
            >
              {cameraActive ? <CameraOff className="mr-2 h-5 w-5" /> : <Camera className="mr-2 h-5 w-5" />}
              {cameraActive ? "STOP CAMERA" : "SCAN QR"}
            </Button>
            <Button
              onClick={() => { setScanMode(false); setCameraActive(false); }}
              variant={!scanMode ? "default" : "outline"}
              className={`flex-1 h-14 text-lg ${
                !scanMode
                  ? "bg-slate-900 text-white hover:bg-slate-800"
                  : "border-2 border-slate-300"
              }`}
              data-testid="manual-mode-btn"
            >
              <Keyboard className="mr-2 h-5 w-5" />
              MANUAL
            </Button>
          </div>

          {/* QR Scanner */}
          {cameraActive && (
            <div className="mb-6 border-4 border-amber-500 rounded-sm overflow-hidden">
              <QrReader
                onResult={handleQRScan}
                constraints={{ facingMode: "environment" }}
                containerStyle={{ width: "100%" }}
                videoStyle={{ width: "100%" }}
                scanDelay={500}
              />
              <p className="text-center py-2 bg-amber-500 text-slate-900 font-bold text-sm">
                Position QR code within the frame
              </p>
            </div>
          )}

          {/* Search Input */}
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-6 w-6 text-slate-400" />
              <Input
                ref={searchInputRef}
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value.toUpperCase())}
                onKeyPress={handleKeyPress}
                placeholder="Enter or Scan Slab ID"
                className="h-16 pl-14 pr-14 text-xl font-mono tracking-widest border-2 border-slate-300 focus:border-slate-900 rounded-sm"
                autoComplete="off"
                autoFocus={!scanMode}
                data-testid="slab-search-input"
              />
              {searchValue && (
                <button
                  onClick={handleClearSearch}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  data-testid="clear-search-btn"
                >
                  <X className="h-6 w-6" />
                </button>
              )}
            </div>

            <Button
              onClick={handleSearch}
              disabled={isSearching || !searchValue}
              className="w-full btn-industrial bg-slate-900 text-white hover:bg-slate-800"
              data-testid="search-slab-btn"
            >
              {isSearching ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Searching...
                </>
              ) : (
                <>
                  <Search className="mr-2 h-5 w-5" />
                  SEARCH SLAB
                </>
              )}
            </Button>
          </div>

          {/* Search Error */}
          {searchError && (
            <div className="mt-4 p-4 bg-red-50 border-l-4 border-red-600 rounded-sm flex items-start gap-3">
              <AlertCircle className="h-6 w-6 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-red-700 font-medium">{searchError}</p>
            </div>
          )}

          {/* Found Slab Display */}
          {foundSlab && (
            <div className="mt-6 p-6 bg-green-50 border-l-4 border-green-600 rounded-sm animate-slide-in">
              <div className="flex items-start justify-between">
                <div>
                  <p className="status-label text-green-700">Slab Found</p>
                  <p className="slab-id text-green-900 mt-1">
                    {foundSlab.slab_id}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-sm text-sm font-bold uppercase ${
                    foundSlab.quality === "commercial"
                      ? "bg-green-600 text-white"
                      : "bg-red-600 text-white"
                  }`}
                >
                  {foundSlab.quality === "commercial"
                    ? "Commercial"
                    : "Low Commercial"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-4 mt-4">
                <div>
                  <p className="text-sm text-green-700">Dimensions</p>
                  <p className="font-bold text-green-900">
                    {foundSlab.length}" × {foundSlab.width}" × {foundSlab.thickness}"
                  </p>
                </div>
                <div>
                  <p className="text-sm text-green-700">Area</p>
                  <p className="font-bold text-green-900">
                    {foundSlab.area_sqft} sq.ft
                  </p>
                </div>
                <div>
                  <p className="text-sm text-green-700">Cut Date</p>
                  <p className="font-bold text-green-900">
                    {foundSlab.cutting_date}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Dispatch Form Section */}
        <div className="form-section">
          <h2 className="text-xl font-bold text-slate-900 mb-4">
            STEP 2: Dispatch Details
          </h2>

          <form onSubmit={handleDispatch} className="space-y-6">
            {/* Vehicle Number */}
            <div className="space-y-2">
              <Label className="status-label">Vehicle Number *</Label>
              <Input
                value={dispatchForm.vehicle_number}
                onChange={(e) =>
                  setDispatchForm((prev) => ({
                    ...prev,
                    vehicle_number: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="KA-01-AB-1234"
                className="input-industrial font-mono tracking-wider"
                autoComplete="off"
                list="vehicles-list"
                data-testid="vehicle-input"
              />
              <datalist id="vehicles-list">
                {vehicles.map((v, i) => (
                  <option key={i} value={v} />
                ))}
              </datalist>
            </div>

            {/* Party Name */}
            <div className="space-y-2">
              <Label className="status-label">Party Name *</Label>
              <Input
                value={dispatchForm.party_name}
                onChange={(e) =>
                  setDispatchForm((prev) => ({
                    ...prev,
                    party_name: e.target.value,
                  }))
                }
                placeholder="Customer / Party Name"
                className="input-industrial"
                autoComplete="off"
                list="parties-list"
                data-testid="party-input"
              />
              <datalist id="parties-list">
                {parties.map((p, i) => (
                  <option key={i} value={p} />
                ))}
              </datalist>
            </div>

            {/* Loaded By */}
            <div className="space-y-2">
              <Label className="status-label">Loaded By *</Label>
              <Input
                value={dispatchForm.loaded_by}
                onChange={(e) =>
                  setDispatchForm((prev) => ({
                    ...prev,
                    loaded_by: e.target.value,
                  }))
                }
                placeholder="Loader Name"
                className="input-industrial"
                autoComplete="off"
                data-testid="loaded-by-input"
              />
            </div>

            {/* Auto-captured Info */}
            <div className="bg-slate-100 p-4 rounded-sm">
              <p className="status-label">Auto-Captured</p>
              <p className="text-lg font-medium text-slate-900 mt-1">
                {new Date().toLocaleString("en-IN", {
                  dateStyle: "full",
                  timeStyle: "short",
                })}
              </p>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isDispatching || !foundSlab}
              className={`w-full btn-industrial ${
                foundSlab
                  ? "bg-green-600 text-white hover:bg-green-700"
                  : "bg-slate-300 text-slate-500 cursor-not-allowed"
              }`}
              data-testid="dispatch-submit-btn"
            >
              {isDispatching ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Dispatching...
                </>
              ) : (
                <>
                  <Truck className="mr-2 h-5 w-5" />
                  DISPATCH SLAB
                </>
              )}
            </Button>

            {!foundSlab && (
              <p className="text-center text-slate-500 text-sm">
                Search for a slab first to enable dispatch
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Success Dialog */}
      <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-600">
              <CheckCircle2 className="h-6 w-6" />
              Dispatch Recorded!
            </DialogTitle>
          </DialogHeader>

          {lastDispatch && (
            <div className="space-y-4">
              <div className="text-center p-6 bg-green-50 rounded-sm">
                <Package className="h-12 w-12 text-green-600 mx-auto mb-4" />
                <p className="slab-id text-green-900">
                  {lastDispatch.slab_id}
                </p>
                <p className="text-green-700 mt-2">
                  {lastDispatch.slab_details?.area_sqft} sq.ft
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-slate-500">Vehicle</p>
                  <p className="font-bold">{lastDispatch.vehicle_number}</p>
                </div>
                <div>
                  <p className="text-slate-500">Party</p>
                  <p className="font-bold">{lastDispatch.party_name}</p>
                </div>
                <div>
                  <p className="text-slate-500">Loaded By</p>
                  <p className="font-bold">{lastDispatch.loaded_by}</p>
                </div>
                <div>
                  <p className="text-slate-500">Time</p>
                  <p className="font-bold">{lastDispatch.dispatch_time}</p>
                </div>
              </div>

              <Button
                onClick={() => setShowSuccess(false)}
                className="w-full btn-industrial bg-slate-900 text-white hover:bg-slate-800"
                data-testid="dispatch-done-btn"
              >
                DISPATCH ANOTHER
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LoadingDispatch;
