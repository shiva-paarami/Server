require("dotenv").config();
const express = require("express");
const cookieParser = require("cookie-parser");
const session = require("express-session");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const gateEntryRoutes = require("./routes/gateEntryRoutes");
const itemDetails = require("./routes/itemDetailRoutes");
const grnRoutes = require("./routes/grnRoutes");
const gateRoutes = require("./routes/gateRoutes");
const emailRoutes = require("./routes/emailNotificationRoutes");
const { generateCsrfToken } = require("./middleware/csrfMiddleware");
// const { resetPassword } = require('./controllers/authController');
const resetPassword = require("./routes/authRoutes");
const vendorRoutes = require("./routes/vendorRoutes");
const itemDetailRoutes = require("./routes/itemDetailRoutes");
const createVendorRoutes = require("./routes/createVendorRoutes");
const consolidatedEmailRoutes = require("./routes/consolidatedEmailRoutes");
const massGRNRoutes = require("./routes/massGRN");
// const updatePO =require("./routes/gateEntryRoutes")
const app = express();
require("./utils/dailyMailJob");
// ✅ CORS Middleware (must be first)
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true, // required for cookies
  })
);

// ✅ Body and Cookie Parsing
app.use(express.json());
app.use(cookieParser());

// ✅ Handle CORS preflight (OPTIONS) requests
app.use((req, res, next) => {
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

// ✅ SESSION Middleware (required for CSRF token storage)
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "Lax",
    },
  })
);

// ✅ CSRF Token Route
app.get("/api/csrf-token", generateCsrfToken);

// ✅ Main Application Routes
app.use("/api/auth", authRoutes);
app.use("/api/entry", gateEntryRoutes);
app.use("/api/item-details", itemDetails);
app.use("/api/grn", grnRoutes);
app.use("/api/notify", emailRoutes);
app.use("/api", gateRoutes);
app.use("/api/rest-password", resetPassword);
app.use("/api/vendors", vendorRoutes);
app.use("/api/itemdetails", itemDetailRoutes);
app.use("/api/gate-entry-form", require("./routes/gateEntryRoutes"));
app.use("/api/vendor", createVendorRoutes);
app.use("/api/consolidated", consolidatedEmailRoutes);
app.use("/api/gate-entry", gateEntryRoutes);
app.use("/api", massGRNRoutes);

// app.use("/api/mass-grn", massGRNRoutes);
// ✅ Global Error Handler
app.use((err, req, res, next) => {
  console.error("🚨 Error:", err.message);
  res.status(res.statusCode || 500).json({ error: err.message });
});

// ✅ Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
