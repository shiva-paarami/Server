
const express = require("express");
const router = express.Router();
const vendorController = require("../controllers/vendorController");
const { searchVendors } = require("../controllers/vendorController");

router.get("/search", searchVendors);
// GET with pagination & search
router.get("/", vendorController.getVendors);

// CREATE vendor
router.post("/", vendorController.createVendor);

// UPDATE vendor
router.put("/:id", vendorController.updateVendor);

// DELETE vendor
router.delete("/:id", vendorController.deleteVendor);


module.exports = router;
