import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchGateEntries,
  submitGateEntry,
  updateGateEntry,
} from "../features/gate/gateSlice";
import { logout, reset } from "../features/auth/authSlice";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import logo from "../assets/images/gala_logo.png";
import AsyncSelect from "react-select/async";

// Import Heroicons
import {
  ArrowLeftIcon,
  TrashIcon,
  PlusCircleIcon,
  ClipboardListIcon,
  LogoutIcon,
  ChevronRightIcon,
  TruckIcon,
  CalendarIcon,
  IdentificationIcon,
  UserIcon,
  CubeIcon,
  DocumentTextIcon,
} from "@heroicons/react/outline";

export default function GateEntryFormPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id: editIdParam, gateEntryNumber } = useParams();
  const editId = editIdParam ? Number(editIdParam) : null;

  const {
    entries: gateData = [],
    loading,
    error,
  } = useSelector((state) => state.gate || {});
  const { user } = useSelector((state) => state.auth || {});

  const today = new Date().toISOString().split("T")[0];

  const [selectedVendor, setSelectedVendor] = useState(null);
  const [rawGateEntry, setRawGateEntry] = useState(null);

  useEffect(() => {
    if (!user) {
      navigate("/login");
    } else {
      dispatch(fetchGateEntries());
    }
  }, [user, navigate, dispatch]);

  const [formData, setFormData] = useState({
    entryType: "",
    gate: "",
    otherGate: "",
    procurementType: "",
    otherProcurement: "",
    vendorName_code: "",
    vendorChallanNumber: "",
    challanDate: today,
    mode_of_transports: "",
    otherTransport: "",
    transporter_name: "",
  });

  const [showItems, setShowItems] = useState(false);
  const [items, setItems] = useState([
    { purchaseOrderNumber: "", itemName: "", quantity: "", remarks: "" },
  ]);
  const [itemSubmitting, setItemSubmitting] = useState(false);
  const [itemError, setItemError] = useState(null);
  const [itemsSaved, setItemsSaved] = useState(false);

  useEffect(() => {
    if (gateEntryNumber) {
      const fetchGateEntry = async () => {
        try {
          const { data } = await axios.get(
            `${
              import.meta.env.VITE_API_URL
            }/api/gate-entry-form/gate-entry-number/${gateEntryNumber}`,
            { withCredentials: true }
          );

          const { gateEntry, itemDetails } = data;
          setRawGateEntry({ gateEntry, itemDetails });

          setFormData((prev) => ({
            ...prev,
            entryType: gateEntry.entryType || "",
          }));
        } catch (error) {
          console.error("❌ Failed to fetch gate entry by number:", error);
        }
      };

      fetchGateEntry();
    }
  }, [gateEntryNumber]);

  useEffect(() => {
    if (!rawGateEntry || !formData.entryType) return;

    const { gateEntry, itemDetails } = rawGateEntry;

    const isKnownGate = ["CSS", "DSS", "SFS", "SFS-CHENNAI", "THANE"].includes(
      gateEntry.gate
    );

    setFormData((prev) => ({
      ...prev,
      entryType: gateEntry.entryType === "INWARD" ? "Inward" : "Outward",
      gate: isKnownGate ? gateEntry.gate : "OTHER",
      otherGate: isKnownGate ? "" : gateEntry.gate,
      procurementType: gateEntry.procurementType || "",
      vendorName_code: gateEntry.vendorName_code || "",
      vendorChallanNumber: gateEntry.vendorChallanNumber,
      challanDate: gateEntry.challanDate
        ? gateEntry.challanDate.split("T")[0]
        : today,
      mode_of_transports: gateEntry.mode_of_transports || "",
      transporter_name: gateEntry.transporter_name || "",
      otherTransport: gateEntry.otherTransport || "",
      gateEntryNumber: gateEntry.gateEntryNumber || "",
    }));

    if (gateEntry.vendorName_code) {
      setSelectedVendor({
        label: gateEntry.vendorName_code,
        value: gateEntry.vendorName_code,
      });
    }

    setItems(itemDetails || []);
  }, [formData.entryType, rawGateEntry]);

  const procurementOptions =
    formData.entryType === "Inward"
      ? [
          { value: "1-Standard", label: "1-Standard" },
          { value: "2-Sub Contracting", label: "2-Sub Contracting" },
          { value: "3-Service", label: "3-Service" },
          { value: "Other", label: "Other" },
        ]
      : formData.entryType === "Outward"
      ? [
          { value: "S-Sales", label: "S-Sales" },
          { value: "N-Non-Returnable", label: "N-Non-Returnable" },
          { value: "O-Out-Returnable", label: "O-Out-Returnable" },
          { value: "Other", label: "Other" },
        ]
      : [];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((f) => ({ ...f, [name]: value }));
  };

  const handleLogout = async () => {
    await axios.post(
      `${import.meta.env.VITE_API_URL}/api/auth/logout`,
      {},
      { withCredentials: true }
    );
    dispatch(logout());
    dispatch(reset());
    navigate("/login");
  };

  const handleItemChange = (i, field, val) =>
    setItems((arr) =>
      arr.map((r, idx) =>
        idx === i ? { ...r, [field]: val.toUpperCase() } : r
      )
    );

  const addItemRow = () =>
    setItems((arr) => [
      ...arr,
      { purchaseOrderNumber: "", itemName: "", quantity: "", remarks: "" },
    ]);

  const removeItemRow = async (i) => {
    if (typeof i !== "number" || i < 0 || i >= items.length) {
      console.error("❌ Invalid index passed to removeItemRow:", i);
      return;
    }

    const itemToRemove = items[i];

    if (editId && itemToRemove?.id) {
      try {
        await axios.delete(
          `${import.meta.env.VITE_API_URL}/api/item-details/${itemToRemove.id}`,
          { withCredentials: true }
        );
      } catch (err) {
        console.error("❌ Failed to delete item from DB:", err);
        return;
      }
    }

    setItems((arr) => arr.filter((_, idx) => idx !== i));
  };

  const submitItems = async () => {
    setItemSubmitting(true);
    setItemsSaved(true);
    setItemError(null);
    try {
      if (editId) {
        const newItems = items.filter((item) => !item.id);
      } else {
        await axios.post(
          `${import.meta.env.VITE_API_URL}/api/item-details`,
          { items },
          { withCredentials: true }
        );
      }
      setShowItems(false);
    } catch {
      setItemError("Failed to add items.");
    } finally {
      setItemSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const gateMap = { CSS: 1, DSS: 2, SFS: 3, "SFS-CHENNAI": 4, THANE: 5 };
    const inwardMap = {
      "1-STANDARD": 1,
      "2-SUB CONTRACTING": 2,
      "3-SERVICE": 3,
      OTHER: 4,
    };
    const outwardMap = {
      "S-SALES": 5,
      "N-NON-RETURNABLE": 6,
      "O-OUT-RETURNABLE": 7,
      OTHER: 8,
    };

    const manualEntryCount = {
      "1-1": 0,
      "1-2": 0,
      "1-3": 0,
      "1-4": 0,
      "2-1": 0,
      "2-2": 0,
      "2-3": 0,
      "2-4": 0,
      "3-1": 825,
      "3-2": 0,
      "3-3": 0,
      "3-4": 0,
      "4-1": 0,
      "4-2": 0,
      "4-3": 0,
      "4-4": 0,
      "5-1": 0,
      "5-2": 0,
      "5-3": 0,
      "5-4": 0,
      "1-5": 0,
      "1-6": 0,
      "1-7": 0,
      "1-8": 0,
      "2-5": 0,
      "2-6": 0,
      "2-7": 0,
      "2-8": 0,
      "3-5": 438,
      "3-6": 491,
      "3-7": 1251,
      "3-8": 0,
      "4-5": 0,
      "4-6": 0,
      "4-7": 0,
      "4-8": 0,
      "5-5": 0,
      "5-6": 0,
      "5-7": 0,
      "5-8": 0,
    };

    const gateCode =
      formData.gate === "OTHER"
        ? formData.otherGate.trim().toUpperCase()
        : formData.gate.trim().toUpperCase();

    const gNum = gateMap[gateCode] || 0;
    const typeCode = formData.entryType === "Inward" ? "I" : "O";
    const isInward = formData.entryType === "Inward";

    const procKey =
      formData.procurementType === "Other"
        ? "OTHER"
        : formData.procurementType.trim().toUpperCase();

    const procCode = isInward
      ? inwardMap[procKey] || 4
      : outwardMap[procKey] || 8;

    const key = `${gNum}-${procCode}`;
    const startOffset = manualEntryCount[key] || 0;

    const filtered = gateData.filter((entry) => {
      const entryGate = (entry.gate || "").trim().toUpperCase();
      const entryProc = (entry.procurementType || "").trim().toUpperCase();
      const entryType = (entry.entryType || "").trim().toUpperCase();

      const entryGateNum = gateMap[entryGate] || 0;
      const entryProcCode =
        entryType === "INWARD"
          ? inwardMap[entryProc] || 4
          : outwardMap[entryProc] || 8;

      return (
        entryGateNum === gNum &&
        entryProcCode === procCode &&
        entryType === (isInward ? "INWARD" : "OUTWARD")
      );
    });

    let lastNum = startOffset;
    if (filtered.length > 0) {
      const lastEntry = filtered[filtered.length - 1];
      if (lastEntry) {
        const parts = lastEntry.gateEntryNumber.split("-");
        const lastPart = parts[parts.length - 1];
        lastNum = parseInt(lastPart.replace(/\D/g, ""), 10) || startOffset;
      }
    }

    const nextRunning = lastNum + 1;
    const seriesNumber = `${gNum}${procCode}${nextRunning}`;
    const generatedGateEntryNumber = `${typeCode}-${gNum}-${procCode}-${seriesNumber}`;

    console.log("Generated Number:", generatedGateEntryNumber);

    const now = new Date().toISOString();

    const payload = {
      entryType: formData.entryType.toUpperCase(),
      gate: gateCode,
      procurementType: procKey,
      vendorName_code: formData.vendorName_code.toUpperCase(),
      vendorChallanNumber: formData.vendorChallanNumber.toUpperCase(),
      challanDate: formData.challanDate,
      mode_of_transports:
        formData.mode_of_transports === "Other"
          ? formData.otherTransport.toUpperCase()
          : formData.mode_of_transports.toUpperCase(),
      gateEntryTime: now,
      gateEntryNumber: generatedGateEntryNumber,
      transporter_name: formData.transporter_name.trim().toUpperCase(),
      userId: user.id,
    };

    if (editId) {
      const uniqueItems = [];
      const seen = new Set();

      for (const item of items) {
        const key = `${item.itemName}-${item.purchaseOrderNumber}-${item.quantity}-${item.remarks}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueItems.push(item);
        }
      }

      dispatch(
        updateGateEntry({
          id: editId,
          updatedData: { ...payload, itemDetails: uniqueItems },
        })
      );
    } else {
      dispatch(submitGateEntry(payload));
    }

    navigate("/dashboard");
  };

  const loadVendorOptions = async (inputValue) => {
    if (!inputValue) return [];
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/vendors/search?q=${inputValue}`,
        { withCredentials: true }
      );
      return res.data.map((vendor) => ({
        label: `${vendor.name} (${vendor.code})`,
        value: vendor.name,
      }));
    } catch (err) {
      console.error("Failed to load vendors", err);
      return [];
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 md:p-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-md p-4 mb-6 flex flex-col md:flex-row justify-between items-center">
        <div className="flex items-center gap-4 mb-4 md:mb-0">
          <img src={logo} alt="Logo" className="h-10 md:h-12" />
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-gray-800">
              {gateEntryNumber ? "Edit Gate Entry" : "New Gate Entry"}
            </h2>
            <p className="text-sm text-gray-600">
              {user?.name || "User"} • {user?.role || "Role"}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            <span className="hidden md:inline">Back to Dashboard</span>
          </button>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
          >
            <LogoutIcon className="h-4 w-4" />
            <span className="hidden md:inline">Logout</span>
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!showItems ? (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-xl shadow-md p-6 mb-6"
          >
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-2">
                Entry Details
              </h3>
              <p className="text-sm text-gray-600">
                Fill in the basic information for this gate entry
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Entry Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <IdentificationIcon className="h-5 w-5 inline mr-1 text-blue-500" />
                    Entry Type
                  </label>
                  <div className="flex gap-4">
                    {["Inward", "Outward"].map((opt) => (
                      <label
                        key={opt}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="entryType"
                          value={opt}
                          checked={formData.entryType === opt}
                          onChange={handleChange}
                          required
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                        />
                        <span className="text-sm font-medium text-gray-700">
                          {opt}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Gate */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <CubeIcon className="h-5 w-5 inline mr-1 text-blue-500" />
                    Gate
                  </label>
                  <select
                    name="gate"
                    value={formData.gate}
                    onChange={handleChange}
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  >
                    <option value="" disabled hidden>
                      Select Gate
                    </option>
                    {["CSS", "DSS", "SFS", "SFS-CHENNAI", "THANE", "OTHER"].map(
                      (g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      )
                    )}
                  </select>
                  {formData.gate === "OTHER" && (
                    <input
                      type="text"
                      name="otherGate"
                      placeholder="Enter Gate Name"
                      value={formData.otherGate}
                      onChange={handleChange}
                      required
                      className="mt-2 w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  )}
                </div>

                {/* Procurement Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <DocumentTextIcon className="h-5 w-5 inline mr-1 text-blue-500" />
                    Procurement Type
                  </label>
                  <select
                    name="procurementType"
                    value={formData.procurementType}
                    onChange={handleChange}
                    required
                    disabled={!formData.entryType}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
                  >
                    <option value="" disabled hidden>
                      Select Procurement
                    </option>
                    {procurementOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  {formData.procurementType === "Other" && (
                    <input
                      type="text"
                      name="otherProcurement"
                      placeholder="Enter Procurement"
                      value={formData.otherProcurement}
                      onChange={handleChange}
                      required
                      className="mt-2 w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  )}
                </div>

                {/* Vendor Name/Code */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <UserIcon className="h-5 w-5 inline mr-1 text-blue-500" />
                    Vendor Name / Code
                  </label>
                  <AsyncSelect
                    cacheOptions
                    defaultOptions
                    loadOptions={loadVendorOptions}
                    onChange={(option) => {
                      setSelectedVendor(option);
                      setFormData((prev) => ({
                        ...prev,
                        vendorName_code: option?.value || "",
                      }));
                    }}
                    value={
                      selectedVendor
                        ? {
                            label: selectedVendor.label,
                            value: selectedVendor.value,
                          }
                        : null
                    }
                    placeholder="Start typing vendor name or code..."
                    className="react-select-container"
                    classNamePrefix="react-select"
                    required
                    styles={{
                      control: (base) => ({
                        ...base,
                        minHeight: "44px",
                        borderRadius: "0.5rem",
                        borderColor: "#D1D5DB",
                        "&:hover": {
                          borderColor: "#D1D5DB",
                        },
                      }),
                    }}
                  />
                </div>

                {/* Vendor Challan Number */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <DocumentTextIcon className="h-5 w-5 inline mr-1 text-blue-500" />
                    Vendor Challan Number
                  </label>
                  <input
                    type="text"
                    name="vendorChallanNumber"
                    value={formData.vendorChallanNumber}
                    onChange={handleChange}
                    placeholder="Enter Vendor Challan Number"
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"

                    // disabled={!!editId}
                  />
                </div>

                {/* Challan Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <CalendarIcon className="h-5 w-5 inline mr-1 text-blue-500" />
                    Challan Date
                  </label>
                  <input
                    type="date"
                    name="challanDate"
                    value={formData.challanDate}
                    onChange={handleChange}
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  />
                </div>

                {/* Mode of Transport */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <TruckIcon className="h-5 w-5 inline mr-1 text-blue-500" />
                    Mode of Transport
                  </label>
                  <select
                    name="mode_of_transports"
                    value={formData.mode_of_transports}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  >
                    <option value="" disabled hidden>
                      Select Mode
                    </option>
                    {["ROAD", "RAIL", "AIR", "COURIER", "Other"].map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  {formData.mode_of_transports === "Other" && (
                    <input
                      type="text"
                      name="otherTransport"
                      value={formData.otherTransport}
                      onChange={handleChange}
                      required
                      className="mt-2 w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                      placeholder="Enter Transport"
                    />
                  )}
                </div>

                {/* Transporter Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <TruckIcon className="h-5 w-5 inline mr-1 text-blue-500" />
                    Transporter Name
                  </label>
                  <input
                    type="text"
                    name="transporter_name"
                    value={formData.transporter_name}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="Enter Transporter Name"
                  />
                </div>
              </div>

              {/* Item Details Toggle */}
              <div className="pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setShowItems(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <ClipboardListIcon className="h-5 w-5" />
                  Item Details
                  <ChevronRightIcon className="h-4 w-4" />
                </button>
              </div>

              {/* Submit / Cancel */}
              <div className="flex flex-col-reverse md:flex-row justify-end gap-4 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-6 py-2 rounded-lg text-white transition-colors ${
                    editId || itemsSaved
                      ? "bg-blue-600 hover:bg-blue-700"
                      : "bg-gray-400 cursor-not-allowed"
                  }`}
                  disabled={!editId && !itemsSaved}
                >
                  {editId ? "Update Entry" : "Submit Entry"}
                </button>
              </div>
            </form>

            {loading && (
              <div className="mt-6 p-4 bg-blue-50 rounded-lg flex items-center gap-3">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                <span className="text-blue-700">Submitting…</span>
              </div>
            )}

            {error && (
              <div className="mt-6 p-4 bg-red-50 rounded-lg text-red-700">
                {error}
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="items"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-xl shadow-md p-6"
          >
            <div className="mb-6">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">
                    Item Details
                  </h3>
                  <p className="text-sm text-gray-600">
                    For Vendor Challan:{" "}
                    <span className="font-medium text-blue-600">
                      {formData.vendorChallanNumber}
                    </span>
                  </p>
                </div>
                <button
                  onClick={addItemRow}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <PlusCircleIcon className="h-5 w-5" />
                  Add Row
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      PO Number
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Item Name
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Quantity
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Remarks
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {items.map((item, index) => (
                    <tr
                      key={item.id || index}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <input
                          type="text"
                          value={item.purchaseOrderNumber}
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              "purchaseOrderNumber",
                              e.target.value
                            )
                          }
                          className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                          required
                        />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <input
                          type="text"
                          value={item.itemName}
                          onChange={(e) =>
                            handleItemChange(index, "itemName", e.target.value)
                          }
                          className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                          required
                        />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <input
                          type="text"
                          value={item.quantity}
                          onChange={(e) =>
                            handleItemChange(index, "quantity", e.target.value)
                          }
                          className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                          required
                          min="1"
                        />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <input
                          type="text"
                          value={item.remarks}
                          onChange={(e) =>
                            handleItemChange(index, "remarks", e.target.value)
                          }
                          className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                        />
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          onClick={() => removeItemRow(index)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-700 rounded-md hover:bg-red-200 transition-colors"
                        >
                          <TrashIcon className="h-4 w-4" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col-reverse md:flex-row justify-end gap-4 mt-6 pt-6 border-t border-gray-200">
              <button
                onClick={() => setShowItems(false)}
                className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Back to Form
              </button>
              <button
                onClick={submitItems}
                className="flex items-center justify-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                disabled={itemSubmitting}
              >
                {itemSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Saving...
                  </>
                ) : (
                  "Save Items"
                )}
              </button>
            </div>

            {itemError && (
              <div className="mt-4 p-4 bg-red-50 rounded-lg text-red-700">
                {itemError}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
