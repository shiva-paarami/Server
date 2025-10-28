// controllers/gateEntryController.js
const { GateEntry, ItemDetail } = require("../models");

// ✅ Update PO number for all items under same challan & gate entry
exports.updatePO = async (req, res) => {
  try {
    const { vendorChallanNumber, gateEntryNumber, purchaseOrderNumber } = req.body;

    if (!vendorChallanNumber || !gateEntryNumber || !purchaseOrderNumber) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // 🔍 Update all ItemDetails for this challan + gate entry
    const [updatedCount] = await ItemDetail.update(
      { purchaseOrderNumber },
      { where: { vendorChallanNumber, gateEntryNumber } }
    );

    if (updatedCount === 0) {
      return res.status(404).json({ message: "No matching items found" });
    }

    res.json({
      message: "PO updated successfully",
      updatedCount,
    });
  } catch (err) {
    console.error("❌ PO update error:", err);
    res.status(500).json({ message: "Server error while updating PO" });
  }
};
