import { useDispatch, useSelector } from "react-redux";
import { logout, reset } from "../features/auth/authSlice";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { useState, useEffect } from "react";
import logo from "../assets/images/gala_logo.png";
import { fetchGateEntries, deleteGateEntry } from "../features/gate/gateSlice";

// Import Heroicons (install with: npm install @heroicons/react)
import {
  MenuAlt2Icon,
  XIcon,
  PlusCircleIcon,
  ClipboardListIcon,
  LogoutIcon,
  UsersIcon,
  UserAddIcon,
  SearchIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
} from "@heroicons/react/outline";

export default function ResponsiveDashboardPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const { user } = useSelector((state) => state.auth || {});
  const {
    entries: gateData = [],
    loading: isLoading,
    error,
  } = useSelector((state) => state.gate || {});

  const [currentPage, setCurrentPage] = useState(1);
  const entriesPerPage = 10;
  const isAdmin = user?.role === "admin";
  const [searchTerm, setSearchTerm] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate("/login");
    } else {
      dispatch(fetchGateEntries());
    }
  }, [user, navigate, dispatch, location]);

  const handleLogout = async () => {
    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/auth/logout`,
        {},
        { withCredentials: true }
      );
      dispatch(logout());
      dispatch(reset());
      navigate("/login");
    } catch (err) {
      console.error("Logout failed:", err.message);
    }
  };

  const handleUpdate = (id, gateEntryNumber) =>
    navigate(`/gate-entry-form/${id}/gate-entry-number/${gateEntryNumber}`);

  const handleDelete = (id) => {
    if (window.confirm("Are you sure you want to delete this entry?")) {
      dispatch(deleteGateEntry(id));
    }
  };

  // Calculate gate-wise counts
  const gateWiseCounts = gateData.reduce((acc, entry) => {
    const gate = entry.gate || "Unknown";
    acc[gate] = (acc[gate] || 0) + 1;
    return acc;
  }, {});

  // Filter and paginate - FIXED: Trim search term before filtering
  const filteredData = gateData.filter((entry) => {
    const trimmedSearchTerm = searchTerm.trim().toLowerCase();
    if (!trimmedSearchTerm) return true;

    return (
      entry.entryType?.toLowerCase().includes(trimmedSearchTerm) ||
      false ||
      entry.gate?.toLowerCase().includes(trimmedSearchTerm) ||
      false ||
      entry.procurementType?.toLowerCase().includes(trimmedSearchTerm) ||
      false ||
      entry.vendorName_code?.toLowerCase().includes(trimmedSearchTerm) ||
      false ||
      entry.vendorChallanNumber?.toLowerCase().includes(trimmedSearchTerm) ||
      false ||
      entry.challanDate?.toLowerCase().includes(trimmedSearchTerm) ||
      false ||
      entry.mode_of_transports?.toLowerCase().includes(trimmedSearchTerm) ||
      false ||
      entry.gateEntryNumber
        ?.toString()
        .toLowerCase()
        .includes(trimmedSearchTerm) ||
      false
    );
  });

  const indexOfLast = currentPage * entriesPerPage;
  const indexOfFirst = indexOfLast - entriesPerPage;
  const currentEntries = filteredData.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.ceil(filteredData.length / entriesPerPage);

  // Get visible page numbers for pagination
  const getPageNumbers = () => {
    const maxVisiblePages = 5;
    const half = Math.floor(maxVisiblePages / 2);
    let start = Math.max(1, currentPage - half);
    let end = Math.min(totalPages, start + maxVisiblePages - 1);
    if (end - start < maxVisiblePages - 1) {
      start = Math.max(1, end - maxVisiblePages + 1);
    }
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Mobile sidebar backdrop */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-gray-900 bg-opacity-50 z-20 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        ></div>
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-30 bg-white shadow-xl flex flex-col transition-all duration-300 transform ${
          sidebarOpen ? "w-64" : "w-16"
        } ${
          mobileSidebarOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex items-center justify-between px-4 py-5 border-b border-gray-200">
          {sidebarOpen && (
            <div className="flex items-center gap-3">
              <img src={logo} alt="Logo" className="h-10" />
              <h1 className="text-xl font-bold text-gray-800 select-none">
                Gate Entry
              </h1>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen((open) => !open)}
            aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            className="p-1 rounded-lg hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          >
            {sidebarOpen ? (
              <XIcon className="h-6 w-6 text-gray-600" />
            ) : (
              <MenuAlt2Icon className="h-6 w-6 text-gray-600" />
            )}
          </button>
        </div>
        <nav className="flex flex-col flex-grow p-3 space-y-1">
          <button
            onClick={() => navigate("/gate-entry-form")}
            className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium hover:bg-blue-100 hover:text-blue-700 transition-all ${
              !sidebarOpen && "justify-center"
            }`}
          >
            <PlusCircleIcon className="h-5 w-5 flex-shrink-0" />
            {sidebarOpen && "Add Entry"}
          </button>

          <button
            onClick={() => navigate("/createGRN")}
            className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium hover:bg-purple-100 hover:text-purple-700 transition-all ${
              !sidebarOpen && "justify-center"
            }`}
          >
            <ClipboardListIcon className="h-5 w-5 flex-shrink-0" />
            {sidebarOpen && "GRN Dashboard"}
          </button>

          {isAdmin && (
            <button
              onClick={() => navigate("/create-vendor")}
              className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium hover:bg-green-100 hover:text-green-700 transition-all ${
                !sidebarOpen && "justify-center"
              }`}
            >
              <UserAddIcon className="h-5 w-5 flex-shrink-0" />
              {sidebarOpen && "Create Vendor"}
            </button>
          )}

          {isAdmin && (
            <button
              onClick={() => navigate("/vendor-list")}
              className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium hover:bg-blue-100 hover:text-blue-700 transition-all ${
                !sidebarOpen && "justify-center"
              }`}
            >
              <UsersIcon className="h-5 w-5 flex-shrink-0" />
              {sidebarOpen && "Vendor List"}
            </button>
          )}

          <button
            onClick={() => navigate("/massGRN")}
            className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium hover:bg-yellow-100 hover:text-yellow-700 transition-all ${
              !sidebarOpen && "justify-center"
            }`}
          >
            <ClipboardListIcon className="h-5 w-5 flex-shrink-0" />
            {sidebarOpen && "Mass GRN"}
          </button>

          <button
            onClick={handleLogout}
            className={`mt-auto flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium hover:bg-red-100 hover:text-red-700 transition-all ${
              !sidebarOpen && "justify-center"
            }`}
          >
            <LogoutIcon className="h-5 w-5 flex-shrink-0" />
            {sidebarOpen && "Logout"}
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-grow p-4 lg:p-6 overflow-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                className="lg:hidden p-1 rounded-md hover:bg-gray-100"
                onClick={() => setMobileSidebarOpen(true)}
              >
                <MenuAlt2Icon className="h-6 w-6 text-gray-600" />
              </button>
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-gray-800">
                  Gate Entry Records
                </h2>
                <p className="text-xs text-gray-600">
                  {filteredData.length} entries found
                </p>
              </div>
            </div>

            <div className="relative w-full md:w-auto">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <SearchIcon className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search entries..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-10 pr-4 py-2 w-full md:w-64 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-blue-500">
            <div className="text-sm text-gray-600">Total Entries</div>
            <div className="text-2xl font-bold text-gray-800">
              {gateData.length}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-green-500">
            <div className="text-sm text-gray-600">Inward Entries</div>
            <div className="text-2xl font-bold text-gray-800">
              {gateData.filter((entry) => entry.entryType === "INWARD").length}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-red-500">
            <div className="text-sm text-gray-600">Outward Entries</div>
            <div className="text-2xl font-bold text-gray-800">
              {gateData.filter((entry) => entry.entryType === "OUTWARD").length}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-purple-500">
            <div className="text-sm text-gray-600">Filtered Results</div>
            <div className="text-2xl font-bold text-gray-800">
              {filteredData.length}
            </div>
          </div>
        </div>

        {/* Gate-wise Counts */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Gate-wise Entry Counts
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {Object.entries(gateWiseCounts).map(([gate, count]) => (
              <div key={gate} className="bg-gray-50 rounded-lg p-3 text-center">
                <div className="text-sm text-gray-600">{gate}</div>
                <div className="text-xl font-bold text-gray-800">{count}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Table Container */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {isLoading && (
            <div className="p-8 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
              <p className="mt-2 text-gray-600">Loading entries...</p>
            </div>
          )}

          {error && (
            <div className="p-8 text-center">
              <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-red-100 text-red-600 mb-3">
                <XIcon className="h-6 w-6" />
              </div>
              <p className="text-red-600">{error}</p>
              <button
                onClick={() => dispatch(fetchGateEntries())}
                className="mt-3 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                Try Again
              </button>
            </div>
          )}

          {!isLoading && !error && filteredData.length === 0 && (
            <div className="p-8 text-center">
              <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-gray-100 text-gray-600 mb-3">
                <SearchIcon className="h-6 w-6" />
              </div>
              <p className="text-gray-600">No matching entries found.</p>
              <p className="text-sm text-gray-500 mt-1">
                Try adjusting your search query
              </p>
            </div>
          )}

          {!isLoading && !error && filteredData.length > 0 && (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Entry Type
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Gate
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Procurement
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Vendor
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Challan No.
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Challan Date
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Transport
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Entry No.
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Entry Time
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {currentEntries.map((entry) => (
                      <tr
                        key={entry.id}
                        className={`hover:bg-gray-50 transition-colors ${
                          entry.entryType === "INWARD"
                            ? "bg-green-50 hover:bg-green-100"
                            : entry.entryType === "OUTWARD"
                            ? "bg-red-50 hover:bg-red-100"
                            : ""
                        }`}
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              entry.entryType === "INWARD"
                                ? "bg-green-100 text-green-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {entry.entryType}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                          {entry.gate}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                          {entry.procurementType}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                          {entry.vendorName_code}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700 font-medium">
                          {entry.vendorChallanNumber}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                          {entry.challanDate}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                          {entry.mode_of_transports}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700 font-medium">
                          {entry.gateEntryNumber}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                          {new Date(entry.gateEntryTime).toLocaleString(
                            "en-IN",
                            {
                              timeZone: "Asia/Kolkata",
                              hour12: true,
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium">
                          <div className="flex justify-center gap-2">
                            <button
                              onClick={() =>
                                handleUpdate(entry.id, entry.gateEntryNumber)
                              }
                              className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                            >
                              Update
                            </button>
                            {isAdmin && (
                              <button
                                onClick={() => handleDelete(entry.id)}
                                className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="text-sm text-gray-700">
                      Showing{" "}
                      <span className="font-medium">{indexOfFirst + 1}</span> to{" "}
                      <span className="font-medium">
                        {Math.min(indexOfLast, filteredData.length)}
                      </span>{" "}
                      of{" "}
                      <span className="font-medium">{filteredData.length}</span>{" "}
                      results
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setCurrentPage(1)}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <span className="sr-only">First</span>
                        <ChevronDoubleLeftIcon className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() =>
                          setCurrentPage((p) => Math.max(1, p - 1))
                        }
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-2 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <span className="sr-only">Previous</span>
                        <ChevronLeftIcon className="h-4 w-4" />
                      </button>

                      {getPageNumbers().map((pageNum) => (
                        <button
                          key={pageNum}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`relative inline-flex items-center px-3 py-2 border text-sm font-medium transition-colors ${
                            currentPage === pageNum
                              ? "z-10 bg-blue-600 border-blue-600 text-white"
                              : "bg-white border-gray-300 text-gray-500 hover:bg-gray-50"
                          }`}
                        >
                          {pageNum}
                        </button>
                      ))}

                      <button
                        onClick={() =>
                          setCurrentPage((p) => Math.min(totalPages, p + 1))
                        }
                        disabled={currentPage === totalPages}
                        className="relative inline-flex items-center px-2 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <span className="sr-only">Next</span>
                        <ChevronRightIcon className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() => setCurrentPage(totalPages)}
                        disabled={currentPage === totalPages}
                        className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <span className="sr-only">Last</span>
                        <ChevronDoubleRightIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
