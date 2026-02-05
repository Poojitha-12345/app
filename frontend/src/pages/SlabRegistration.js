import React, { useState, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import axios from "axios";
import { QRCodeSVG } from "qrcode.react";
import {
  Package,
  Save,
  Loader2,
  CheckCircle2,
  Printer,
  RefreshCw,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const SlabRegistration = () => {
  const { getAuthHeaders } = useAuth();
  const printRef = useRef();

  const [formData, setFormData] = useState({
    slab_id: "",
    length: "",
    width: "",
    thickness: "",
    quality: "commercial",
    cutting_date: new Date().toISOString().split("T")[0],
    remarks: "",
  });

  const [isLoading, setIsLoading] = useState(false);
  const [registeredSlab, setRegisteredSlab] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleQualitySelect = (quality) => {
    setFormData((prev) => ({ ...prev, quality }));
  };

  const calculateArea = () => {
    const length = parseFloat(formData.length) || 0;
    const width = parseFloat(formData.width) || 0;
    return ((length * width) / 144).toFixed(2);
  };

  const generateSlabId = () => {
    const year = new Date().getFullYear().toString().slice(-2);
    const letter = String.fromCharCode(65 + Math.floor(Math.random() * 26));
    const number = Math.floor(100000 + Math.random() * 900000);
    return `GG-${year}-${letter}-${number}`;
  };

  const handleAutoGenerate = () => {
    setFormData((prev) => ({ ...prev, slab_id: generateSlabId() }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.slab_id || !formData.length || !formData.width || !formData.thickness) {
      toast.error("Please fill all required fields");
      return;
    }

    setIsLoading(true);
    try {
      const response = await axios.post(`${API}/slabs`, formData, {
        headers: getAuthHeaders(),
      });
      setRegisteredSlab(response.data);
      setShowSuccess(true);
      toast.success("Slab registered successfully!");
    } catch (error) {
      console.error("Registration error:", error);
      toast.error(error.response?.data?.detail || "Failed to register slab");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrint = () => {
    const printContent = printRef.current;
    const printWindow = window.open("", "", "width=400,height=600");
    printWindow.document.write(`
      <html>
        <head>
          <title>Slab QR Code - ${registeredSlab?.slab_id}</title>
          <style>
            body { font-family: 'JetBrains Mono', monospace; padding: 20px; text-align: center; }
            .slab-id { font-size: 24px; font-weight: bold; margin: 20px 0; }
            .quality { padding: 8px 16px; border-radius: 4px; display: inline-block; margin: 10px 0; font-weight: bold; }
            .commercial { background: #16A34A; color: white; }
            .low_commercial { background: #DC2626; color: white; }
            .details { font-size: 14px; margin-top: 10px; }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const handleRegisterAnother = () => {
    setShowSuccess(false);
    setRegisteredSlab(null);
    setFormData({
      slab_id: "",
      length: "",
      width: "",
      thickness: "",
      quality: "commercial",
      cutting_date: new Date().toISOString().split("T")[0],
      remarks: "",
    });
  };

  return (
    <div className="container-industrial">
      <div className="mb-6">
        <h1 className="section-heading text-slate-900 flex items-center gap-3">
          <Package className="h-10 w-10 text-amber-500" />
          REGISTER SLAB
        </h1>
        <p className="text-slate-600 text-lg mt-2">
          Register new granite slab at cutting stage
        </p>
      </div>

      <form onSubmit={handleSubmit} className="form-section max-w-2xl">
        {/* Slab ID */}
        <div className="space-y-2">
          <Label className="status-label">Slab ID *</Label>
          <div className="flex gap-2">
            <Input
              name="slab_id"
              value={formData.slab_id}
              onChange={handleChange}
              placeholder="GG-26-A-045781"
              className="input-industrial flex-1 font-mono tracking-widest"
              autoComplete="off"
              data-testid="slab-id-input"
            />
            <Button
              type="button"
              onClick={handleAutoGenerate}
              variant="outline"
              className="h-14 px-6 border-2 border-slate-300 hover:border-slate-900"
              data-testid="auto-generate-btn"
            >
              <RefreshCw className="h-5 w-5" />
            </Button>
          </div>
          <p className="text-sm text-slate-500">
            Format: GG-YY-X-NNNNNN (e.g., GG-26-A-045781)
          </p>
        </div>

        {/* Dimensions */}
        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label className="status-label">Length (inches) *</Label>
            <Input
              name="length"
              type="number"
              step="0.1"
              value={formData.length}
              onChange={handleChange}
              placeholder="96"
              className="input-industrial"
              autoComplete="off"
              data-testid="length-input"
            />
          </div>
          <div className="space-y-2">
            <Label className="status-label">Width (inches) *</Label>
            <Input
              name="width"
              type="number"
              step="0.1"
              value={formData.width}
              onChange={handleChange}
              placeholder="48"
              className="input-industrial"
              autoComplete="off"
              data-testid="width-input"
            />
          </div>
          <div className="space-y-2">
            <Label className="status-label">Thickness (inches) *</Label>
            <Input
              name="thickness"
              type="number"
              step="0.1"
              value={formData.thickness}
              onChange={handleChange}
              placeholder="1.5"
              className="input-industrial"
              autoComplete="off"
              data-testid="thickness-input"
            />
          </div>
        </div>

        {/* Calculated Area */}
        {formData.length && formData.width && (
          <div className="bg-slate-100 p-4 rounded-sm">
            <p className="status-label">Calculated Area</p>
            <p className="text-3xl font-bold text-slate-900">
              {calculateArea()} sq.ft
            </p>
          </div>
        )}

        {/* Quality Selection */}
        <div className="space-y-3">
          <Label className="status-label">Quality *</Label>
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => handleQualitySelect("commercial")}
              className={`quality-block commercial ${
                formData.quality === "commercial" ? "selected" : ""
              }`}
              data-testid="quality-commercial-btn"
            >
              <CheckCircle2
                className={`h-8 w-8 mb-2 ${
                  formData.quality === "commercial" ? "opacity-100" : "opacity-30"
                }`}
              />
              <span className="text-xl font-bold">COMMERCIAL</span>
              <span className="text-sm opacity-80 block">Green Tag</span>
            </button>
            <button
              type="button"
              onClick={() => handleQualitySelect("low_commercial")}
              className={`quality-block low-commercial ${
                formData.quality === "low_commercial" ? "selected" : ""
              }`}
              data-testid="quality-low-commercial-btn"
            >
              <CheckCircle2
                className={`h-8 w-8 mb-2 ${
                  formData.quality === "low_commercial" ? "opacity-100" : "opacity-30"
                }`}
              />
              <span className="text-xl font-bold">LOW COMMERCIAL</span>
              <span className="text-sm opacity-80 block">Red Tag</span>
            </button>
          </div>
        </div>

        {/* Cutting Date */}
        <div className="space-y-2">
          <Label className="status-label">Cutting Date *</Label>
          <Input
            name="cutting_date"
            type="date"
            value={formData.cutting_date}
            onChange={handleChange}
            className="input-industrial"
            data-testid="cutting-date-input"
          />
        </div>

        {/* Remarks */}
        <div className="space-y-2">
          <Label className="status-label">Remarks (Optional)</Label>
          <Textarea
            name="remarks"
            value={formData.remarks}
            onChange={handleChange}
            placeholder="Any additional notes..."
            className="min-h-[100px] text-lg border-2 border-slate-300 focus:border-slate-900 rounded-sm"
            data-testid="remarks-input"
          />
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          disabled={isLoading}
          className="w-full btn-industrial bg-slate-900 text-white hover:bg-slate-800"
          data-testid="register-slab-submit"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Registering...
            </>
          ) : (
            <>
              <Save className="mr-2 h-5 w-5" />
              REGISTER SLAB
            </>
          )}
        </Button>
      </form>

      {/* Success Dialog */}
      <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-600">
              <CheckCircle2 className="h-6 w-6" />
              Slab Registered Successfully!
            </DialogTitle>
          </DialogHeader>

          {registeredSlab && (
            <div className="space-y-6">
              {/* QR Code Section */}
              <div ref={printRef} className="text-center p-6 bg-white border-2 border-slate-200 rounded-sm">
                <QRCodeSVG
                  value={registeredSlab.slab_id}
                  size={180}
                  level="H"
                  className="mx-auto"
                />
                <p className="slab-id mt-4">{registeredSlab.slab_id}</p>
                <span
                  className={`quality ${
                    registeredSlab.quality === "commercial"
                      ? "commercial"
                      : "low_commercial"
                  }`}
                >
                  {registeredSlab.quality === "commercial"
                    ? "COMMERCIAL"
                    : "LOW COMMERCIAL"}
                </span>
                <p className="details mt-2">
                  {registeredSlab.length}" × {registeredSlab.width}" ×{" "}
                  {registeredSlab.thickness}"
                  <br />
                  <strong>{registeredSlab.area_sqft} sq.ft</strong>
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <Button
                  onClick={handlePrint}
                  className="flex-1 btn-industrial bg-amber-500 text-slate-900 hover:bg-amber-400"
                  data-testid="print-qr-btn"
                >
                  <Printer className="mr-2 h-5 w-5" />
                  PRINT QR
                </Button>
                <Button
                  onClick={handleRegisterAnother}
                  variant="outline"
                  className="flex-1 h-14 border-2 border-slate-300 hover:border-slate-900"
                  data-testid="register-another-btn"
                >
                  <RefreshCw className="mr-2 h-5 w-5" />
                  REGISTER ANOTHER
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SlabRegistration;
