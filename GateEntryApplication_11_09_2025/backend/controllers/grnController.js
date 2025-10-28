const { GateEntry, ItemDetail, GRNItemList, User } = require("../models");
const asyncHandler = require("express-async-handler");

// ✅ GET all GRN data filtered by user's gate (or all if admin)
exports.getGRNData = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    const isAdmin = user.role === "admin";

    const entries = await GateEntry.findAll({
      attributes: [
        "vendorName_code",
        "vendorChallanNumber",
        "gateEntryNumber",
        "gate",
        "createdAt",
      ],
      include: [
        {
          model: ItemDetail,
          as: "itemDetails",
          required: true,
          attributes: [
            "purchaseOrderNumber",
            "itemName",
            "quantity",
            "remarks",
          ],
        },
        {
          model: GRNItemList,
          as: "grnItems",
          required: false,
          attributes: ["grnNumber", "grnStatus", "grnDate", "createdAt"],
        },
      ],
      order: [
        ["vendorChallanNumber", "ASC"],
        [{ model: ItemDetail, as: "itemDetails" }, "itemName", "ASC"],
      ],
    });

    // ✅ Filter based on user's assigned gate
    const visibleEntries = entries.filter((e) => {
      if (isAdmin) return true;
      return e.gate?.trim().toLowerCase() === user.gate?.trim().toLowerCase();
    });

    // ✅ Flatten GRNs so each GRN becomes its own record
    const formatted = [];
    visibleEntries.forEach((e) => {
      if (e.grnItems.length > 0) {
        e.grnItems.forEach((grn) => {
          formatted.push({
            vendorName_code: e.vendorName_code,
            vendorChallanNumber: e.vendorChallanNumber,
            gateEntryNumber: e.gateEntryNumber,
            gate: e.gate,
            createdAt: e.createdAt,
            grnNumber: grn.grnNumber,
            grnDate: grn.grnDate || grn.createdAt,
            grnStatus: grn.grnStatus,
            items: e.itemDetails.map((i) => ({
              purchaseOrderNumber: i.purchaseOrderNumber,
              itemName: i.itemName,
              quantity: i.quantity,
              remarks: i.remarks,
            })),
          });
        });
      } else {
        // ✅ If no GRN yet, return entry with "pending"
        formatted.push({
          vendorName_code: e.vendorName_code,
          vendorChallanNumber: e.vendorChallanNumber,
          gateEntryNumber: e.gateEntryNumber,
          gate: e.gate,
          createdAt: e.createdAt,
          grnNumber: null,
          grnDate: null,
          grnStatus: "pending",
          items: e.itemDetails.map((i) => ({
            purchaseOrderNumber: i.purchaseOrderNumber,
            itemName: i.itemName,
            quantity: i.quantity,
            remarks: i.remarks,
          })),
        });
      }
    });

    return res.json(formatted);
  } catch (err) {
    console.error("❌ Failed to fetch GRN data:", err);
    return res.status(500).json({ error: "Failed to fetch GRN data" });
  }
};

// ✅ SAVE GRN with duplicate check + access control
exports.saveGRN = async (req, res) => {
  try {
    const userId = req.user.id;
    const { vendorChallanNumber, vendorName_code, grnNumber } = req.body;

    // 🔐 Get user and validate
    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    const isAdmin = user.role === "admin";

    // ❌ Duplicate GRN number check
    const existingGRN = await GRNItemList.findOne({
      where: { grnNumber },
    });

    if (existingGRN) {
      return res
        .status(400)
        .json({ error: `Duplicate GRN number: ${grnNumber} already exists` });
    }

    // 🔍 Find gate entry based on challan + vendor
    const gateEntry = await GateEntry.findOne({
      where: { vendorChallanNumber, vendorName_code },
    });

    if (!gateEntry) {
      return res
        .status(404)
        .json({ error: "Gate entry not found for given vendor & challan" });
    }

    // 🚫 Gate-level access control
    if (
      !isAdmin &&
      gateEntry.gate?.trim().toLowerCase() !== user.gate?.trim().toLowerCase()
    ) {
      return res
        .status(403)
        .json({ error: `Access denied for gate ${gateEntry.gate}` });
    }

    // 📦 Get all items for this gate entry
    const itemDetails = await ItemDetail.findAll({
      where: { gateEntryNumber: gateEntry.gateEntryNumber },
    });

    if (!itemDetails || itemDetails.length === 0) {
      return res
        .status(400)
        .json({ error: "No item details found for gate entry" });
    }

    // 🧹 Delete any old GRN entries for the same challan + vendor + gateEntryNumber
    await GRNItemList.destroy({
      where: {
        vendorChallanNumber,
        vendorName_code,
        gateEntryNumber: gateEntry.gateEntryNumber, // ✅ important
      },
    });

    // 📝 Create GRN records
    const grnRecords = itemDetails.map((item) => ({
      vendorChallanNumber,
      vendorName_code,
      gateEntryNumber: gateEntry.gateEntryNumber,
      grnNumber,
      grnStatus: "closed",
      grnDate: new Date(),
      purchaseOrderNumber: item.purchaseOrderNumber,
      itemName: item.itemName,
      quantity: item.quantity,
      remarks: item.remarks,
    }));

    await GRNItemList.bulkCreate(grnRecords);

    return res
      .status(200)
      .json({ success: true, message: "GRN saved successfully" });
  } catch (err) {
    console.error("❌ Error saving GRN:", err);
    return res.status(500).json({ error: "Failed to save GRN" });
  }
};

// ✅ VIEW GRN by gateEntryNumber with access check
exports.viewGRN = asyncHandler(async (req, res) => {
  try {
    const user = req.user;
    const gateEntryNumber = req.params.gateEntryNumber;

    if (!gateEntryNumber) {
      return res.status(400).json({ message: "gateEntryNumber is required" });
    }

    const gateEntry = await GateEntry.findOne({
      where: { gateEntryNumber },
      include: [
        {
          model: GRNItemList,
          as: "grnItems",
          required: true,
          attributes: [
            "grnNumber",
            "grnStatus",
            "grnDate",
            "purchaseOrderNumber",
            "itemName",
            "quantity",
            "remarks",
            "createdAt",
          ],
        },
      ],
    });

    if (!gateEntry) {
      return res
        .status(404)
        .json({ message: "GRN not found for this gateEntryNumber" });
    }

    const entryGate = gateEntry.gate;

    if (
      user.role !== "admin" &&
      entryGate?.trim().toLowerCase() !== user.gate?.trim().toLowerCase()
    ) {
      return res
        .status(403)
        .json({ message: `Access denied for gate ${entryGate}` });
    }

    return res.json(gateEntry);
  } catch (err) {
    console.error("Error in viewGRN:", err);
    return res.status(500).json({ message: "Server error" });
  }
});
