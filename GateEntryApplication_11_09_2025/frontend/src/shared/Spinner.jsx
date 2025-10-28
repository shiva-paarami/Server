import React from "react";

export default function Spinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-200">
      <div className="relative">
        {/* Modern spinner with gradient and shadow */}
        <div className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 animate-spin shadow-lg shadow-blue-500/30">
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-slate-50 rounded-full"></div>
        </div>

        {/* Optional: Pulsing effect around the spinner */}
        <div className="absolute -inset-2 rounded-full bg-blue-500/30 animate-ping"></div>

        {/* Optional: Loading text with fade animation */}
        <p className="text-center mt-6 text-slate-700 font-medium animate-pulse">
          Loading...
        </p>
      </div>
    </div>
  );
}
