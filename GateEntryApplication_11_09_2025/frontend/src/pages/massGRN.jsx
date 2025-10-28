import React, { useState } from "react";
import * as XLSX from "xlsx";
import { motion } from "framer-motion";
import {
  Upload,
  Save,
  FileText,
  CheckCircle,
  XCircle,
  Download,
  AlertCircle,
  Database,
  ChevronLeft,
  ChevronRight,
  Search,
  Filter,
} from "lucide-react";

const MassGRN = () => {
  const [excelData, setExcelData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [processedData, setProcessedData] = useState({
    successful: [],
    failed: [],
    skipped: [],
  });
  const [uploadStatus, setUploadStatus] = useState(null);

  // New states for filters, search, and pagination
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 50;

  // ✅ Handle Excel Upload
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadStatus(null);
    setProcessedData({ successful: [], failed: [], skipped: [] });

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(ws);

        if (data.length > 0) {
          const firstRow = data[0];
          if (!("gateEntryNumber" in firstRow) || !("grnNumber" in firstRow)) {
            setUploadStatus({
              type: "error",
              message:
                'Excel file must contain "gateEntryNumber" and "grnNumber" columns',
            });
            return;
          }
        }

        // Deduplicate by gateEntryNumber
        const uniqueData = [];
        const seen = new Set();
        for (const row of data) {
          if (!seen.has(row.gateEntryNumber)) {
            uniqueData.push(row);
            seen.add(row.gateEntryNumber);
          }
        }

        setExcelData(uniqueData);
        setUploadStatus({
          type: "success",
          message: `Loaded ${uniqueData.length} records (duplicates removed)`,
        });
      } catch (error) {
        console.error("Error processing file:", error);
        setUploadStatus({
          type: "error",
          message: "Failed to process the Excel file. Please check the format.",
        });
      }
    };
    reader.readAsBinaryString(file);
  };

  // ✅ Download Excel Template
  const downloadTemplate = () => {
    const templateData = [
      { gateEntryNumber: "GEN-001", grnNumber: "GRN-2023-001" },
      { gateEntryNumber: "GEN-002", grnNumber: "GRN-2023-002" },
    ];
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "GRN Template");
    XLSX.writeFile(wb, "GRN_Upload_Template.xlsx");
  };

  // ✅ Export results
  const exportResults = () => {
    const ws = XLSX.utils.json_to_sheet([
      ...processedData.successful.map((r) => ({ ...r, result: "success" })),
      ...processedData.failed.map((r) => ({ ...r, result: "failed" })),
      ...processedData.skipped.map((r) => ({ ...r, result: "skipped" })),
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Results");
    XLSX.writeFile(wb, "GRN_Results.xlsx");
  };

  // ✅ Save to DB
  const handleSave = async () => {
    if (!excelData.length) {
      setUploadStatus({
        type: "error",
        message: "Please upload an Excel file first!",
      });
      return;
    }

    setLoading(true);
    setUploadStatus(null);

    try {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
      const endpoint = `${API_URL}/api/mass-grn`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ grns: excelData }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.message || "Server error");

      if (result.results) {
        const successful = result.results.filter((r) => r.status === "success");
        const failed = result.results.filter((r) => r.status === "error");
        const skipped = result.results.filter((r) => r.status === "skipped");

        setProcessedData({ successful, failed, skipped });

        setUploadStatus({
          type: "success",
          message: `Processed ${excelData.length} records: 
            ${successful.length} success, 
            ${failed.length} failed, 
            ${skipped.length} skipped`,
        });
      }
    } catch (error) {
      console.error("Upload error:", error);
      setUploadStatus({
        type: "error",
        message: error.message.includes("Failed to fetch")
          ? "Cannot connect to server. Please check if backend is running."
          : error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  // ✅ Filtering + Search + Pagination
  const filteredData = excelData
    .filter((row) => {
      const isSuccess = processedData.successful.find(
        (r) => r.gateEntryNumber === row.gateEntryNumber
      );
      const isFailed = processedData.failed.find(
        (r) => r.gateEntryNumber === row.gateEntryNumber
      );
      const isSkipped = processedData.skipped.find(
        (r) => r.gateEntryNumber === row.gateEntryNumber
      );

      if (filter === "success") return isSuccess;
      if (filter === "failed") return isFailed;
      if (filter === "skipped") return isSkipped;
      if (filter === "pending") return !isSuccess && !isFailed && !isSkipped;
      return true;
    })
    .filter((row) =>
      row.gateEntryNumber?.toLowerCase().includes(search.toLowerCase())
    );

  const paginatedData = filteredData.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-6xl bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-3">
                <FileText className="h-8 w-8" /> Mass GRN Upload
              </h1>
              <p className="text-indigo-100 mt-1">
                Upload Excel to update GRNs in bulk
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={downloadTemplate}
                className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
              >
                <Download className="h-4 w-4" /> Template
              </button>
              <button
                onClick={exportResults}
                className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
              >
                <Database className="h-4 w-4" /> Export
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Upload Section */}
          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
            <label className="block cursor-pointer group">
              <div className="border-2 border-dashed border-slate-300 p-8 rounded-xl text-center transition-all duration-300 group-hover:border-indigo-400 group-hover:bg-indigo-50/50">
                <div className="flex flex-col items-center justify-center gap-3">
                  <div className="p-3 bg-indigo-100 rounded-full group-hover:bg-indigo-200 transition-colors">
                    <Upload className="h-8 w-8 mx-auto text-indigo-600" />
                  </div>
                  <p className="text-slate-600 mt-2 font-medium">
                    {excelData.length
                      ? `${excelData.length} records ready to process`
                      : "Drag & drop your Excel file or click to browse"}
                  </p>
                  <p className="text-slate-400 text-sm mt-1">
                    Supports .xlsx, .xls files
                  </p>
                </div>
              </div>
              <input
                type="file"
                accept=".xlsx, .xls"
                className="hidden"
                onChange={handleFileUpload}
              />
            </label>
          </div>

          {/* Status Message */}
          {uploadStatus && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 rounded-xl flex items-start gap-3 ${
                uploadStatus.type === "success"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-rose-50 text-rose-800 border border-rose-200"
              }`}
            >
              {uploadStatus.type === "success" ? (
                <CheckCircle className="h-5 w-5 mt-0.5 text-emerald-500 flex-shrink-0" />
              ) : (
                <XCircle className="h-5 w-5 mt-0.5 text-rose-500 flex-shrink-0" />
              )}
              <p>{uploadStatus.message}</p>
            </motion.div>
          )}

          {/* Filters + Search */}
          {excelData.length > 0 && (
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <div className="relative">
                  <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <select
                    value={filter}
                    onChange={(e) => {
                      setFilter(e.target.value);
                      setPage(1);
                    }}
                    className="pl-10 pr-4 py-2 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 w-full sm:w-auto"
                  >
                    <option value="all">All Records</option>
                    <option value="success">Successful</option>
                    <option value="failed">Failed</option>
                    <option value="skipped">Skipped</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>

                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search Gate Entry Number..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 w-full"
                  />
                </div>
              </div>

              <div className="text-slate-500 text-sm w-full sm:w-auto text-center sm:text-right">
                Showing {Math.min(filteredData.length, pageSize)} of{" "}
                {filteredData.length} records
              </div>
            </div>
          )}

          {/* Preview Table */}
          {excelData.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="overflow-hidden border border-slate-200 rounded-xl shadow-sm"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="p-4 text-left font-semibold text-slate-700">
                        Gate Entry No
                      </th>
                      <th className="p-4 text-left font-semibold text-slate-700">
                        GRN Number
                      </th>
                      <th className="p-4 text-left font-semibold text-slate-700">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {paginatedData.map((row, idx) => {
                      const isSuccess = processedData.successful.find(
                        (r) => r.gateEntryNumber === row.gateEntryNumber
                      );
                      const isFailed = processedData.failed.find(
                        (r) => r.gateEntryNumber === row.gateEntryNumber
                      );
                      const isSkipped = processedData.skipped.find(
                        (r) => r.gateEntryNumber === row.gateEntryNumber
                      );

                      return (
                        <tr
                          key={idx}
                          className="hover:bg-slate-50 transition-colors"
                        >
                          <td className="p-4 font-medium text-slate-900">
                            {row.gateEntryNumber}
                          </td>
                          <td className="p-4 text-slate-700">
                            {row.grnNumber}
                          </td>
                          <td className="p-4">
                            {isSuccess && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                                <CheckCircle className="h-3.5 w-3.5" /> Success
                              </span>
                            )}
                            {isFailed && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-100 text-rose-800">
                                <XCircle className="h-3.5 w-3.5" /> Failed
                              </span>
                            )}
                            {isSkipped && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                                <AlertCircle className="h-3.5 w-3.5" /> Skipped
                              </span>
                            )}
                            {!isSuccess && !isFailed && !isSkipped && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
                                Pending
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {/* Pagination */}
          {filteredData.length > pageSize && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-sm text-slate-600">
                Page {page} of {Math.ceil(filteredData.length / pageSize)} •{" "}
                {filteredData.length} records
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 rounded-lg border border-slate-300 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-1">
                  {Array.from(
                    {
                      length: Math.min(
                        5,
                        Math.ceil(filteredData.length / pageSize)
                      ),
                    },
                    (_, i) => {
                      const pageNumber = i + 1;
                      return (
                        <button
                          key={i}
                          onClick={() => setPage(pageNumber)}
                          className={`w-8 h-8 rounded-lg text-sm ${
                            page === pageNumber
                              ? "bg-indigo-600 text-white"
                              : "border border-slate-300 hover:bg-slate-100"
                          } transition-colors`}
                        >
                          {pageNumber}
                        </button>
                      );
                    }
                  )}
                  {Math.ceil(filteredData.length / pageSize) > 5 && (
                    <span className="px-2">...</span>
                  )}
                </div>

                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page * pageSize >= filteredData.length}
                  className="p-2 rounded-lg border border-slate-300 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Save Button */}
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            onClick={handleSave}
            disabled={loading || !excelData.length}
            className={`w-full py-4 rounded-xl font-semibold text-lg flex items-center justify-center gap-3 transition-all ${
              loading || !excelData.length
                ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                : "bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-lg hover:shadow-xl"
            }`}
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                Processing...
              </>
            ) : (
              <>
                <Save className="h-5 w-5" /> Update GRNs
              </>
            )}
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
};

export default MassGRN;
