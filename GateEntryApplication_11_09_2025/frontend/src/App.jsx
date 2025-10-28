// src/App.jsx
import React, { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";

import ProtectedRoute from "./components/ProtectedRoute";
import Spinner from "./shared/Spinner";
import VendorList from "./pages/VendorList";

// Lazy loaded components
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Unauthorized = lazy(() => import("./pages/Unauthorized"));
const NotFound = lazy(() => import("./pages/NotFound"));
const CreateGRN = lazy(() => import("./pages/CreateGRN"));
const GateEntryFormPage = lazy(() => import("./pages/GateEntryFormPage"));
const CreateVendorMaster = lazy(() => import("./pages/CreateVendorMaster"));
const MassGRN = lazy(() => import("./pages/massGRN"));
export default function App() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/unauthorized" element={<Unauthorized />} />
        <Route
          path="/createGRN"
          element={
            <ProtectedRoute>
              <CreateGRN />
            </ProtectedRoute>
          }
        />
        <Route path="/gate-entry-form" element={<GateEntryFormPage />} />
        {/* <Route path="/gate-entry-form/:id" element={<GateEntryFormPage />} />
       <Route path="/gate-entry-form/gate-entry-number/:gateEntryNumber" element={<GateEntryFormPage />}/> */}
        <Route
          path="/gate-entry-form/:id/gate-entry-number/:gateEntryNumber"
          element={<GateEntryFormPage />}
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute roles={["admin", "employee"]}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route path="/vendor-list" element={<VendorList />} />
        {/* <Route path="/vendor" element={<CreateVendorMaster />} /> {/* create */}
        {/* <Route path="/vendor/:id" element={<CreateVendorMaster />} /> edit */}
        <Route path="/create-vendor" element={<CreateVendorMaster />} />
        <Route
          path="/create-vendor/:id"
          element={<CreateVendorMaster />}
        />{" "}
        {/* edit */}
        <Route path="/massGRN" element={<MassGRN />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
