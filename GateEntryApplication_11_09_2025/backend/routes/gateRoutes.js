const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { getGateEntriesByUserRole } = require("../controllers/gateController");
const { repairSeries } = require("../controllers/gateController");
// router.get('/gate-info', protect, getGateInfo);
router.get("/gate-info", protect, getGateEntriesByUserRole);
router.post("/repair-series", repairSeries);
module.exports = router;
