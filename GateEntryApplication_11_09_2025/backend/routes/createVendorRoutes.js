const express = require("express");
const router = express.Router();
const vendorController = require("../controllers/createVendorController");

router.post("/", vendorController.createVendor);
router.get("/:id", vendorController.getVendorById);
router.put("/:id", vendorController.updateVendor);

module.exports = router;


