import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import logo from "../assets/images/gala_logo.png";
import { useDispatch } from "react-redux";
import { logout, reset } from "../features/auth/authSlice";
import { useNavigate } from "react-router-dom";
import { updatePO } from "../features/gate/gateSlice";

const CreateGRN = () => {
  const [grnData, setGrnData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [assignedGate, setAssignedGate] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [filterField, setFilterField] = useState("select");
  const [searchTerm, setSearchTerm] = useState("");

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [savingIds, setSavingIds] = useState(new Set());

  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    fetchGateInfo();
    fetchGRNData();
  }, []);

  const fetchGateInfo = async () => {
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/gate-info`,
        { withCredentials: true }
      );
      setAssignedGate(res.data.gate);
      setIsAdmin(res.data.isAdmin);
    } catch (err) {
      console.error("Error fetching gate info", err);
    }
  };

  const fetchGRNData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/grn/data`,
        { withCredentials: true }
      );
      if (!Array.isArray(res.data)) throw new Error("Invalid data format");
      setGrnData(res.data);
    } catch (err) {
      console.error("Error fetching GRN data", err);
      setError("Could not load GRN data.");
    } finally {
      setLoading(false);
    }
  };

  const byGate = isAdmin
    ? grnData
    : grnData.filter((e) => e.gate === assignedGate);
  // --- Parse date safely
  const parseEntryDate = (entry) => {
    const raw = entry.grnDate || entry.createdAt || entry.date || null;
    if (!raw) return null;
    const d = new Date(raw);
    return isNaN(d.getTime()) ? null : d;
  };

  // --- Check if GRN is closed
  const isClosed = (entry) => {
    const status = (entry.grnStatus || "").toString().toLowerCase();
    return !!entry.grnNumber || ["closed", "complete", "done"].includes(status);
  };

  // --- Check if entry is within selected date range
  const matchesDateRange = (entry) => {
    const d = parseEntryDate(entry);
    if (!d) return !(fromDate || toDate);

    if (fromDate) {
      const from = new Date(fromDate + "T00:00:00");
      if (d < from) return false;
    }
    if (toDate) {
      const to = new Date(toDate + "T23:59:59");
      if (d > to) return false;
    }
    return true;
  };

  // --- Main filtered data
  const filtered = byGate.filter((entry) => {
    // 1️⃣ Filter by date range
    if (!matchesDateRange(entry)) return false;

    // 2️⃣ Filter by GRN status
    if (statusFilter !== "all") {
      if (statusFilter === "pending" && isClosed(entry)) return false;
      if (statusFilter === "closed" && !isClosed(entry)) return false;
    }

    // 3️⃣ Filter by search term
    const term = searchTerm.trim().toLowerCase();
    if (!term || filterField === "select") return true;

    switch (filterField) {
      case "vendorChallanNumber":
        return (entry.vendorChallanNumber || "").toLowerCase().includes(term);

      case "gateEntryNumber":
        return (entry.gateEntryNumber || "").toLowerCase().includes(term);

      case "grnNumber":
        return (entry.grnNumber || "").toLowerCase().includes(term);

      case "purchaseOrderNumber":
        return entry.items?.some((i) =>
          (i.purchaseOrderNumber || "").toLowerCase().includes(term)
        );

      case "vendorName_code":
        return (entry.vendorName_code || "").toLowerCase().includes(term);

      case "seriesNumber":
        // Supports formats like I-3-1-31834
        return (entry.gateEntryNumber || "")
          .split("-")
          .some((part) => part.toLowerCase().includes(term));

      default:
        return true;
    }
  });

  // --- Pagination logic
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginatedData = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // --- Get page numbers for pagination buttons
  const getPageNumbers = () => {
    const maxVisiblePages = 3;
    const half = Math.floor(maxVisiblePages / 2);
    let start = Math.max(1, currentPage - half);
    let end = Math.min(totalPages, start + maxVisiblePages - 1);
    if (end - start < maxVisiblePages - 1)
      start = Math.max(1, end - maxVisiblePages + 1);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  };

  const markSaving = (id) => setSavingIds((prev) => new Set(prev).add(id));
  const unmarkSaving = (id) =>
    setSavingIds((prev) => {
      const s = new Set(prev);
      s.delete(id);
      return s;
    });

  const saveGrn = async (entry, value) => {
    const id = entry.vendorChallanNumber;
    const grnVal = (value || "").trim();
    if (!grnVal) return;
    if (savingIds.has(id)) return;

    markSaving(id);
    setSubmitting(true);
    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/grn`,
        {
          vendorChallanNumber: entry.vendorChallanNumber,
          vendorName_code: entry.vendorName_code,
          grnNumber: grnVal,
        },
        { withCredentials: true }
      );
      await fetchGRNData();
    } catch (err) {
      console.error("❌ GRN Save Failed:", err);
      alert("Save failed");
    } finally {
      unmarkSaving(id);
      setSubmitting(false);
    }
  };

  const saveIfAllowed = (entry, value) => {
    if (!isAdmin && isClosed(entry)) return;
    saveGrn(entry, value);
  };

  const savePONumber = async (entry, item, value) => {
    const poVal = value.trim();
    if (!poVal) return;

    try {
      setSubmitting(true);
      await dispatch(
        updatePO({
          vendorChallanNumber: entry.vendorChallanNumber,
          gateEntryNumber: entry.gateEntryNumber,
          itemId: item,
          purchaseOrderNumber: poVal,
        })
      ).unwrap();

      await fetchGRNData(); // refresh after update
    } catch (err) {
      console.error("❌ PO Save Failed:", err);
      alert("Failed to save PO number");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await dispatch(logout()).unwrap();
      dispatch(reset());
      navigate("/login");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const handleBack = () => navigate("/dashboard");

  const pendingCount = byGate.filter(
    (e) => matchesDateRange(e) && !isClosed(e)
  ).length;
  const closedCount = byGate.filter(
    (e) => matchesDateRange(e) && isClosed(e)
  ).length;

  if (loading) return <p className="p-4 text-gray-600">Loading…</p>;
  if (error) return <p className="p-4 text-red-600">{error}</p>;

  const formatDate = (date) => {
    if (!date) return "-";
    const d = new Date(date);
    return isNaN(d.getTime()) ? "-" : d.toLocaleString();
  };
  // ✅ Export GRN data to Excel
  const exportToExcel = () => {
    const data = grnData.flatMap((entry) =>
      (entry.items || []).map((item) => ({
        Vendor: entry.vendorName_code,
        ChallanNo: entry.vendorChallanNumber,
        GateEntryNo: entry.gateEntryNumber,
        PONumber: item.purchaseOrderNumber || "-",
        Item: item.itemName,
        Quantity: item.quantity,
        Remarks: item.remarks || "-",
        GRNNo: entry.grnNumber || "-",
        Status: entry.grnStatus || (isClosed(entry) ? "Closed" : "Pending"),
        CreatedAt: formatDate(entry.grnDate || entry.createdAt),
      }))
    );

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "GRN Data");

    XLSX.writeFile(workbook, "GRN_Data.xlsx");
  };

  // ✅ Export GRN data to PDF

  const exportToPDF = () => {
    // Landscape so wide table fits
    const doc = new jsPDF({ orientation: "landscape", unit: "pt" });
    const margin = { top: 60, right: 30, bottom: 40, left: 30 };

    // Title
    doc.setFontSize(14);
    doc.text("GRN Report", margin.left, 30);
    doc.setFontSize(10);
    doc.text(`Generated: ${formatDate(new Date())}`, margin.left, 45);

    const head = [
      [
        "Vendor",
        "Challan No",
        "Gate Entry No",
        "PO Number",
        "Item",
        "Quantity",
        "Remarks",
        "GRN No",
        "Status",
        "Created At",
      ],
    ];

    const body = grnData.flatMap((entry) =>
      (entry.items || []).map((item) => [
        entry.vendorName_code || "-",
        entry.vendorChallanNumber || "-",
        entry.gateEntryNumber || "-",
        item.purchaseOrderNumber || "-",
        item.itemName || "-",
        item.quantity ?? "-",
        item.remarks || "-",
        entry.grnNumber || "-",
        entry.grnStatus || (isClosed(entry) ? "Closed" : "Pending"),
        formatDate(entry.grnDate || entry.createdAt),
      ])
    );

    autoTable(doc, {
      head,
      body,
      startY: 60,
      margin,
      styles: {
        fontSize: 8,
        cellPadding: 3,
        overflow: "linebreak",
        valign: "middle",
      },
      headStyles: {
        halign: "center",
        textColor: 255,
        fillColor: [66, 66, 66],
      },
      bodyStyles: { halign: "left" },

      // ✅ Scale table to fit page width automatically
      tableWidth: "auto",
      theme: "grid",
      didDrawPage: (data) => {
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        doc.setFontSize(9);
        doc.text(
          `Page ${doc.internal.getNumberOfPages()}`,
          pageWidth - margin.right,
          pageHeight - 15,
          { align: "right" }
        );
      },
    });

    doc.save("GRN_Report.pdf");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 md:p-6 flex flex-col">
      {/* Header Section */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-xl shadow-md p-4 mb-4 md:mb-6 flex flex-col sm:flex-row justify-between items-center gap-4"
      >
        <div className="flex items-center gap-3">
          <img src={logo} alt="Logo" className="h-10 md:h-12" />
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-gray-800">
              GRN Dashboard
            </h1>
            <p className="text-xs md:text-sm text-gray-600">
              {isAdmin
                ? "All Gates (Admin)"
                : `${assignedGate || "Unknown"} Gate`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 justify-center">
          <button
            onClick={handleBack}
            className="px-3 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors flex items-center gap-1 text-sm"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M9.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 1.414L7.414 9H15a1 1 0 110 2H7.414l2.293 2.293a1 1 0 010 1.414z"
                clipRule="evenodd"
              />
            </svg>
            Back
          </button>

          <button
            onClick={exportToExcel}
            className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center gap-1 text-sm"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
            Excel
          </button>

          <button
            onClick={exportToPDF}
            className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-1 text-sm"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
            PDF
          </button>

          <button
            onClick={handleLogout}
            className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors flex items-center gap-1 text-sm"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z"
                clipRule="evenodd"
              />
            </svg>
            Logout
          </button>
        </div>
      </motion.header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {/* Filters Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl shadow-md p-4 mb-4 md:mb-6"
        >
          <h2 className="text-lg font-semibold text-gray-800 mb-3">
            Filters & Search
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Search Field
              </label>
              <select
                value={filterField}
                onChange={(e) => setFilterField(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              >
                <option value="select">Select Field</option>
                <option value="vendorChallanNumber">Challan No</option>
                <option value="purchaseOrderNumber">PO Number</option>
                <option value="gateEntryNumber">Gate Entry No</option>
                <option value="grnNumber">GRN No</option>
                <option value="vendorName_code">Vendor Name</option>
                <option value="seriesNumber">Series Number</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Search Term
              </label>
              <input
                type="text"
                placeholder="Enter search term..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status Filter
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px- py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date Range
              </label>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                />
                <span className="self-center text-gray-500 text-sm">to</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="bg-yellow-100 text-yellow-800 px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 text-sm">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
              Pending: {pendingCount}
            </div>
            <div className="bg-green-100 text-green-800 px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 text-sm">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
              Closed: {closedCount}
            </div>
          </div>
        </motion.div>

        {/* Table Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-xl shadow-md overflow-hidden flex-1 flex flex-col"
        >
          <div className="overflow-x-auto flex-1">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                    Vendor
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                    Challan No
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                    Gate Entry No
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                    PO Number
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                    Item
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                    Quantity
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                    Remarks
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                    GRN No
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                    GRN Status
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b ">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {paginatedData.length === 0 ? (
                  <tr>
                    <td colSpan="10" className="px-4 py-6 text-center">
                      <div className="flex flex-col items-center justify-center text-gray-500">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-10 w-10 mb-2"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        <p className="text-sm md:text-base">No entries found</p>
                        <p className="text-xs md:text-sm">
                          Try adjusting your filters or search criteria
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedData.map((entry) =>
                    (entry.items || []).map((item, idx) => (
                      <tr
                        key={`${entry.vendorChallanNumber}-${idx}`}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        {idx === 0 && (
                          <>
                            <td
                              rowSpan={entry.items.length}
                              className="px-4 py-3 whitespace-nowrap text-xs md:text-sm font-medium text-gray-900 border-r align-middle"
                            >
                              {entry.vendorName_code}
                            </td>
                            <td
                              rowSpan={entry.items.length}
                              className="px-4 py-3 whitespace-nowrap text-xs md:text-sm text-gray-500 border-r align-middle"
                            >
                              {entry.vendorChallanNumber}
                            </td>
                            <td
                              rowSpan={entry.items.length}
                              className="px-4 py-3 whitespace-nowrap text-xs md:text-sm text-gray-500 border-r align-middle"
                            >
                              {entry.gateEntryNumber}
                            </td>
                          </>
                        )}
                        {/* ✅ PO Number column - merged across all items */}
                        {idx === 0 && (
                          <td
                            rowSpan={entry.items.length}
                            className="px-4 py-3 whitespace-nowrap text-xs md:text-sm text-gray-500 border-r align-middle text-center"
                          >
                            {entry.items[0].purchaseOrderNumber ? (
                              <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-md text-xs font-medium">
                                {entry.items[0].purchaseOrderNumber}
                              </span>
                            ) : (
                              <input
                                type="text"
                                placeholder="Enter PO"
                                className="border border-gray-300 rounded-lg px-2 py-1 w-20 md:w-28 text-center text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                disabled={submitting}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    const val = e.currentTarget.value.trim();
                                    if (val)
                                      savePONumber(entry, entry.items[0], val);
                                  }
                                }}
                                onBlur={(e) => {
                                  const val = e.currentTarget.value.trim();
                                  if (val)
                                    savePONumber(entry, entry.items[0], val);
                                }}
                              />
                            )}
                          </td>
                        )}

                        <td className="px-4 py-3 whitespace-nowrap text-xs md:text-sm text-gray-500 border-r">
                          {item.itemName}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-xs md:text-sm text-gray-500 border-r text-center">
                          <span className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded-md text-xs font-medium">
                            {item.quantity}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs md:text-sm text-gray-500 border-r max-w-xs truncate">
                          {item.remarks || (
                            <span className="text-gray-400 italic">-</span>
                          )}
                        </td>

                        {idx === 0 && (
                          <>
                            <td
                              rowSpan={entry.items.length}
                              className="px-4 py-3 whitespace-nowrap text-xs md:text-sm text-gray-500 border-r align-middle text-center"
                            >
                              {entry.grnNumber ? (
                                <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded-md text-xs font-medium">
                                  {entry.grnNumber}
                                </span>
                              ) : (
                                <input
                                  type="text"
                                  placeholder="Enter GRN"
                                  className="border border-gray-300 rounded-lg px-2 py-1 w-20 md:w-28 text-center text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                  disabled={
                                    submitting ||
                                    savingIds.has(entry.vendorChallanNumber) ||
                                    (!isAdmin && isClosed(entry))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      const val = e.currentTarget.value;
                                      saveIfAllowed(entry, val);
                                    }
                                  }}
                                  onBlur={(e) => {
                                    const val = e.currentTarget.value;
                                    saveIfAllowed(entry, val);
                                  }}
                                />
                              )}
                            </td>

                            <td
                              rowSpan={entry.items.length}
                              className="px-4 py-3 whitespace-nowrap text-xs md:text-sm font-medium border-r align-middle text-center"
                            >
                              <span
                                className={`px-2 py-1 rounded-full text-xs ${
                                  isClosed(entry)
                                    ? "bg-green-100 text-green-800"
                                    : "bg-yellow-100 text-yellow-800"
                                }`}
                              >
                                {entry.grnStatus ||
                                  (isClosed(entry) ? "Closed" : "Pending")}
                              </span>
                            </td>

                            <td
                              rowSpan={entry.items.length}
                              className="px-4 py-3 whitespace-nowrap text-xs md:text-sm text-gray-500 align-middle text-center"
                            >
                              {entry.grnNumber ? (
                                isAdmin ? (
                                  <button
                                    onClick={() => {
                                      const newVal = prompt(
                                        "Enter new GRN number:",
                                        entry.grnNumber
                                      );
                                      if (
                                        newVal &&
                                        newVal.trim() !== entry.grnNumber
                                      ) {
                                        saveGrn(entry, newVal.trim());
                                      }
                                    }}
                                    className="bg-yellow-500 hover:bg-yellow-600 text-white px-2 py-1 rounded-lg text-xs transition-colors"
                                  >
                                    Update
                                  </button>
                                ) : (
                                  <span className="text-gray-400">—</span>
                                )
                              ) : (
                                <span className="text-gray-400">—</span>
                              )}
                            </td>
                          </>
                        )}
                      </tr>
                    ))
                  )
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {filtered.length > itemsPerPage && (
            <div className="bg-gray-50 px-4 py-3 border-t">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-xs md:text-sm text-gray-700">
                  Showing{" "}
                  <span className="font-medium">
                    {(currentPage - 1) * itemsPerPage + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-medium">
                    {Math.min(currentPage * itemsPerPage, filtered.length)}
                  </span>{" "}
                  of <span className="font-medium">{filtered.length}</span>{" "}
                  results
                </div>

                <div className="flex flex-wrap gap-1.5 justify-center">
                  <button
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className="px-2 py-1 rounded-md border border-gray-300 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    First
                  </button>
                  <button
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(prev - 1, 1))
                    }
                    disabled={currentPage === 1}
                    className="px-2 py-1 rounded-md border border-gray-300 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Prev
                  </button>
                  {getPageNumbers().map((num) => (
                    <button
                      key={num}
                      onClick={() => setCurrentPage(num)}
                      className={`px-2 py-1 rounded-md text-xs font-medium transition-colors ${
                        currentPage === num
                          ? "bg-blue-600 text-white"
                          : "border border-gray-300 text-gray-700 bg-white hover:bg-gray-50"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                  <button
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                    }
                    disabled={currentPage === totalPages}
                    className="px-2 py-1 rounded-md border border-gray-300 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className="px-2 py-1 rounded-md border border-gray-300 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Last
                  </button>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
};

export default CreateGRN;
