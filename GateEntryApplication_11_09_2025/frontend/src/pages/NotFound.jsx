// src/pages/NotFound.jsx
import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { AlertTriangle } from "lucide-react";

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <motion.div
      className="min-h-screen flex flex-col items-center justify-center bg-white text-center px-4"
      initial={{ opacity: 0, y: -50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <AlertTriangle size={64} className="text-red-500 mb-4 animate-bounce" />
      <h1 className="text-6xl font-bold text-gray-800 mb-2">404</h1>
      <p className="text-2xl text-gray-600 mb-4">Page Not Found</p>
      <p className="text-gray-500 mb-6">
        The page you're looking for doesn’t exist or has been moved.
      </p>
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => navigate("/")}
        className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
      >
        Go to Home
      </motion.button>
    </motion.div>
  );
};

export default NotFound;
