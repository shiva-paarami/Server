const { GateEntry, ItemDetail, GRNItemList } = require("../models");

/**
 * Mass GRN Entry Controller
 * Accepts an array of { gateEntryNumber, grnNumber }
 */
exports.massEntryGRN = async (req, res) => {
  try {
    const { grns } = req.body;

    if (!Array.isArray(grns) || grns.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid data format" });
    }

    const results = [];

    for (const record of grns) {
      const { gateEntryNumber, grnNumber } = record;

      try {
        // ✅ Validate GRN Number
        if (!grnNumber || typeof grnNumber !== "string" || !grnNumber.trim()) {
          results.push({
            ...record,
            status: "error",
            message: "Invalid GRN number",
          });
          continue;
        }

        // 1️⃣ Find gate entry
        const gateEntry = await GateEntry.findOne({
          where: { gateEntryNumber },
        });
        if (!gateEntry) {
          results.push({
            ...record,
            status: "error",
            message: "Gate entry not found",
          });
          continue;
        }

        // 2️⃣ Check if GRN already exists for this gateEntry
        const existingGRN = await GRNItemList.findOne({
          where: { gateEntryNumber },
        });

        if (existingGRN) {
          // 🔄 Update existing GRN (but check duplicate grnNumber first)
          const duplicateGRN = await GRNItemList.findOne({
            where: { grnNumber },
          });

          if (
            duplicateGRN &&
            duplicateGRN.gateEntryNumber !== gateEntryNumber
          ) {
            results.push({
              ...record,
              status: "error",
              message: `Duplicate GRN number "${grnNumber}" already exists`,
            });
            continue;
          }

          await existingGRN.update({
            grnNumber,
            grnStatus: "closed",
            grnDate: new Date(),
          });

          results.push({
            ...record,
            status: "success",
            message: "Updated existing GRN",
          });
          continue;
        }

        // 3️⃣ If no GRN exists → create new GRN for each item detail
        const itemDetails = await ItemDetail.findAll({
          where: { gateEntryNumber },
        });

        if (!itemDetails || itemDetails.length === 0) {
          results.push({
            ...record,
            status: "error",
            message: "No item details found for this gate entry",
          });
          continue;
        }

        // ✅ Before creating → check duplicate grnNumber
        const duplicateGRN = await GRNItemList.findOne({
          where: { grnNumber },
        });
        if (duplicateGRN) {
          results.push({
            ...record,
            status: "error",
            message: `Duplicate GRN number "${grnNumber}" already exists`,
          });
          continue;
        }

        const grnRecords = itemDetails.map((item) => ({
          gateEntryNumber,
          grnNumber,
          vendorChallanNumber: gateEntry.vendorChallanNumber,
          vendorName_code: gateEntry.vendorName_code,
          grnStatus: "closed",
          grnDate: new Date(),
          purchaseOrderNumber: item.purchaseOrderNumber,
          itemName: item.itemName,
          quantity: item.quantity,
          remarks: item.remarks,
        }));

        await GRNItemList.bulkCreate(grnRecords);

        results.push({
          ...record,
          status: "success",
          message: "Created new GRN records",
        });
      } catch (err) {
        results.push({
          ...record,
          status: "error",
          message: err.message,
        });
      }
    }

    return res.json({
      success: true,
      message: "Batch GRN processing completed",
      results,
    });
  } catch (error) {
    console.error("❌ Mass GRN Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};
