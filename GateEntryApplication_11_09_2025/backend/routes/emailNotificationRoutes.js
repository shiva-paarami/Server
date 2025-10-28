// routes/emailNotificationRoutes.js
const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const router = express.Router();
// const auth    = require("../middleware/auth"); // optional
const ctrl = require("../controllers/emailNotificationController");

router.post("/grn", protect, ctrl.sendGrnNotification);

module.exports = router;
