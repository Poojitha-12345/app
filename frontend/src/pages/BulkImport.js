import React, { useState, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import axios from "axios";
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Download,
  X,
  Package,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const BulkImport = () => {
  const { getAuthHeaders } = useAuth();
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [parsedData, setParsedData] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [parseErrors, setParseErrors] = useState([]);

  const parseCSV = (text) => {
    const lines = text.split("\n").filter((line) => line.trim());
    if (lines.length < 2) {
      throw new Error("CSV must have header row and at least one data row");
    }

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const requiredHeaders = ["slab_id", "length", "width", "thickness", "quality", "cutting_date"];
    
    const missingHeaders = requiredHeaders.filter((h) => !headers.includes(h));
    if (missingHeaders.length > 0) {
      throw new Error(`Missing required columns: ${missingHeaders.join(", ")}`);
    }

    const data = [];
    const errors = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(",").map((v) => v.trim());
      if (values.length !== headers.length) {
        errors.push({ row: i + 1, error: "Column count mismatch" });
        continue;
      }

      const row = {};
      headers.forEach((header, idx) => {
        row[header] = values[idx];
      });

      // Validate row
      if (!row.slab_id) {
        errors.push({ row: i + 1, error: "Missing Slab ID" });
        continue;
      }

      if (!row.length || isNaN(parseFloat(row.length))) {
        errors.push({ row: i + 1, error: "Invalid length" });
        continue;
      }

      if (!row.width || isNaN(parseFloat(row.width))) {
        errors.push({ row: i + 1, error: "Invalid width" });
        continue;
      }

      if (!row.thickness || isNaN(parseFloat(row.thickness))) {
        errors.push({ row: i + 1, error: "Invalid thickness" });
        continue;
      }

      if (!["commercial", "low_commercial"].includes(row.quality?.toLowerCase())) {
        errors.push({ row: i + 1, error: "Quality must be 'commercial' or 'low_commercial'" });
        continue;
      }

      data.push({
        slab_id: row.slab_id.toUpperCase(),
        length: parseFloat(row.length),
        width: parseFloat(row.width),
        thickness: parseFloat(row.thickness),
        quality: row.quality.toLowerCase(),
        cutting_date: row.cutting_date || new Date().toISOString().split("T")[0],
        remarks: row.remarks || "",
      });
    }

    return { data, errors };
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    if (!selectedFile.name.endsWith(".csv")) {
      toast.error("Please select a CSV file");
      return;
    }

    setFile(selectedFile);
    setImportResult(null);
    setParseErrors([]);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const { data, errors } = parseCSV(event.target.result);
        setParsedData(data);
        setParseErrors(errors);
        
        if (data.length > 0) {
          toast.success(`Parsed ${data.length} slabs from CSV`);
        }
        if (errors.length > 0) {
          toast.warning(`${errors.length} rows had errors`);
        }
      } catch (error) {
        toast.error(error.message);
        setParsedData([]);
        setParseErrors([{ row: 0, error: error.message }]);
      }
    };
    reader.readAsText(selectedFile);
  };

  const handleImport = async () => {
    if (parsedData.length === 0) {
      toast.error("No valid data to import");
      return;
    }

    setIsUploading(true);
    setImportResult(null);

    try {
      const response = await axios.post(
        `${API}/slabs/bulk-import`,
        { slabs: parsedData },
        { headers: getAuthHeaders() }
      );

      setImportResult(response.data);
      
      if (response.data.success > 0) {
        toast.success(`Successfully imported ${response.data.success} slabs`);
      }
      if (response.data.failed > 0) {
        toast.warning(`${response.data.failed} slabs failed to import`);
      }
    } catch (error) {
      console.error("Import error:", error);
      toast.error(error.response?.data?.detail || "Import failed");
    } finally {
      setIsUploading(false);
    }
  };

  const handleClear = () => {
    setFile(null);
    setParsedData([]);
    setParseErrors([]);
    setImportResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const downloadTemplate = () => {
    const template = `slab_id,length,width,thickness,quality,cutting_date,remarks
GG-26-A-000001,96,48,1.5,commercial,2026-01-15,Sample slab 1
GG-26-A-000002,120,60,2,low_commercial,2026-01-16,Sample slab 2`;

    const blob = new Blob([template], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "slab_import_template.csv";
    link.click();
    URL.revokeObjectURL(link.href);
    toast.success("Template downloaded");
  };

  return (
    <div className="container-industrial">
      <div className="mb-6">
        <h1 className="section-heading text-slate-900 flex items-center gap-3">
          <Upload className="h-10 w-10 text-amber-500" />
          BULK IMPORT
        </h1>
        <p className="text-slate-600 text-lg mt-2">
          Import multiple slabs from CSV file
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Upload Section */}
        <div className="form-section">
          <h2 className="text-xl font-bold text-slate-900 mb-4">
            STEP 1: Upload CSV
          </h2>

          {/* Template Download */}
          <div className="mb-6 p-4 bg-slate-100 rounded-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-900">Need a template?</p>
                <p className="text-sm text-slate-600">Download our CSV template</p>
              </div>
              <Button
                onClick={downloadTemplate}
                variant="outline"
                className="h-12 border-2 border-slate-300 hover:border-slate-900"
                data-testid="download-template-btn"
              >
                <Download className="mr-2 h-4 w-4" />
                Template
              </Button>
            </div>
          </div>

          {/* File Upload */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="status-label">Select CSV File</Label>
              <div className="flex gap-2">
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="input-industrial file:mr-4 file:py-2 file:px-4 file:rounded-sm file:border-0 file:bg-slate-900 file:text-white file:font-bold file:cursor-pointer"
                  data-testid="file-input"
                />
                {file && (
                  <Button
                    onClick={handleClear}
                    variant="ghost"
                    size="icon"
                    className="h-14 w-14 text-slate-500 hover:text-red-600"
                    data-testid="clear-file-btn"
                  >
                    <X className="h-6 w-6" />
                  </Button>
                )}
              </div>
            </div>

            {file && (
              <div className="p-4 bg-green-50 border-l-4 border-green-600 rounded-sm">
                <div className="flex items-center gap-3">
                  <FileSpreadsheet className="h-8 w-8 text-green-600" />
                  <div>
                    <p className="font-bold text-green-900">{file.name}</p>
                    <p className="text-sm text-green-700">
                      {parsedData.length} valid rows ready to import
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Required Columns Info */}
          <div className="mt-6 p-4 bg-amber-50 border-l-4 border-amber-500 rounded-sm">
            <p className="font-bold text-amber-800 mb-2">Required Columns:</p>
            <ul className="text-sm text-amber-700 space-y-1">
              <li><code className="bg-amber-100 px-1 rounded">slab_id</code> - Unique ID (e.g., GG-26-A-000001)</li>
              <li><code className="bg-amber-100 px-1 rounded">length</code> - Length in inches</li>
              <li><code className="bg-amber-100 px-1 rounded">width</code> - Width in inches</li>
              <li><code className="bg-amber-100 px-1 rounded">thickness</code> - Thickness in inches</li>
              <li><code className="bg-amber-100 px-1 rounded">quality</code> - "commercial" or "low_commercial"</li>
              <li><code className="bg-amber-100 px-1 rounded">cutting_date</code> - Date (YYYY-MM-DD)</li>
              <li><code className="bg-amber-100 px-1 rounded">remarks</code> - Optional notes</li>
            </ul>
          </div>
        </div>

        {/* Preview & Import Section */}
        <div className="form-section">
          <h2 className="text-xl font-bold text-slate-900 mb-4">
            STEP 2: Review & Import
          </h2>

          {/* Parse Errors */}
          {parseErrors.length > 0 && (
            <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-600 rounded-sm">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-red-800">Parse Errors ({parseErrors.length})</p>
                  <ul className="text-sm text-red-700 mt-2 space-y-1 max-h-32 overflow-y-auto">
                    {parseErrors.slice(0, 10).map((err, idx) => (
                      <li key={idx}>Row {err.row}: {err.error}</li>
                    ))}
                    {parseErrors.length > 10 && (
                      <li>... and {parseErrors.length - 10} more errors</li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Data Preview */}
          {parsedData.length > 0 && (
            <div className="mb-4">
              <p className="status-label mb-2">Preview (First 5 rows)</p>
              <div className="max-h-64 overflow-auto border border-slate-200 rounded-sm">
                <table className="table-industrial text-sm">
                  <thead className="sticky top-0">
                    <tr>
                      <th>Slab ID</th>
                      <th>L×W×T</th>
                      <th>Quality</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedData.slice(0, 5).map((slab, idx) => (
                      <tr key={idx}>
                        <td className="font-mono">{slab.slab_id}</td>
                        <td>{slab.length}×{slab.width}×{slab.thickness}</td>
                        <td>
                          <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                            slab.quality === "commercial" 
                              ? "bg-green-100 text-green-700" 
                              : "bg-red-100 text-red-700"
                          }`}>
                            {slab.quality}
                          </span>
                        </td>
                        <td>{slab.cutting_date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {parsedData.length > 5 && (
                <p className="text-sm text-slate-500 mt-2">
                  ... and {parsedData.length - 5} more rows
                </p>
              )}
            </div>
          )}

          {/* Import Button */}
          <Button
            onClick={handleImport}
            disabled={isUploading || parsedData.length === 0}
            className="w-full btn-industrial bg-slate-900 text-white hover:bg-slate-800"
            data-testid="import-btn"
          >
            {isUploading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Importing {parsedData.length} slabs...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-5 w-5" />
                IMPORT {parsedData.length} SLABS
              </>
            )}
          </Button>

          {/* Import Result */}
          {importResult && (
            <div className={`mt-6 p-6 rounded-sm ${
              importResult.failed === 0 
                ? "bg-green-50 border-l-4 border-green-600" 
                : "bg-amber-50 border-l-4 border-amber-500"
            }`}>
              <div className="flex items-start gap-3">
                <CheckCircle2 className={`h-8 w-8 flex-shrink-0 ${
                  importResult.failed === 0 ? "text-green-600" : "text-amber-600"
                }`} />
                <div>
                  <p className="text-xl font-bold">Import Complete</p>
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div className="text-center p-3 bg-white rounded-sm">
                      <p className="text-3xl font-bold text-green-600">{importResult.success}</p>
                      <p className="text-sm text-slate-600">Successful</p>
                    </div>
                    <div className="text-center p-3 bg-white rounded-sm">
                      <p className="text-3xl font-bold text-red-600">{importResult.failed}</p>
                      <p className="text-sm text-slate-600">Failed</p>
                    </div>
                  </div>

                  {importResult.errors?.length > 0 && (
                    <div className="mt-4">
                      <p className="font-bold text-amber-800 mb-2">Failed Items:</p>
                      <ul className="text-sm space-y-1 max-h-32 overflow-y-auto">
                        {importResult.errors.map((err, idx) => (
                          <li key={idx} className="flex justify-between">
                            <span className="font-mono">{err.slab_id}</span>
                            <span className="text-red-600">{err.error}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BulkImport;
