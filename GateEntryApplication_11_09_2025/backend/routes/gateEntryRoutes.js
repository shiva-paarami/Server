const express = require("express");
const router = express.Router();
const {
  createGateEntry,
  fetchGateEntries,
  getGateEntryById,
  updateGateEntry,
  deleteGateEntry,
  getGateEntryByNumber,
  updatePO,
} = require("../controllers/gateEntryController");
const { protect, admin } = require("../middleware/authMiddleware");

// specific first
router.post("/update-po", updatePO);

// then generic
router.post("/", protect, createGateEntry);
router.get("/user", protect, fetchGateEntries);
router.get("/gate-entry-number/:gateEntryNumber", getGateEntryByNumber);

// put these LAST
router.get("/:id", protect, getGateEntryById);
router.put("/:id", protect, updateGateEntry);
router.delete("/:id", protect, deleteGateEntry);

module.exports = router;
