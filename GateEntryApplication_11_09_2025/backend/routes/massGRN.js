const express = require("express");
const { massEntryGRN } = require("../controllers/massGRNController");

const router = express.Router();

// ✅ Mass GRN entry API
router.post("/mass-grn", massEntryGRN);

module.exports = router;
