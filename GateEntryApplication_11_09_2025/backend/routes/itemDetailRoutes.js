// // backend/routes/itemDetailRoutes.js

const express = require("express");
const router = express.Router();
const { createItemDetails } = require("../controllers/itemDetailController"); // ✅ Correct import
const { protect } = require("../middleware/authMiddleware");
const { deleteItemDetail } = require("../controllers/gateEntryController");

// Create item(s)
router.post("/", protect, createItemDetails);
// Delete single item by ID
router.delete("/:id", deleteItemDetail);

module.exports = router;
