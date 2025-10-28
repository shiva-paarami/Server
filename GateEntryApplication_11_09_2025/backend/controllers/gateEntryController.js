const GateEntry = require("../models/gateEntry");
const ItemDetail = require("../models/itemDetail");
const User = require("../models/user");
const { sendGrnNotification } = require("./emailNotificationController");
const { Op } = require("sequelize");


// 1️⃣ Create a new GateEntry
const createGateEntry = async (req, res) => {
  try {
    const {
      entryType,
      gate,
      procurementType,
      vendorName_code,
      vendorChallanNumber,
      challanDate,
      mode_of_transports,
      transporter_name,
      gateEntryTime,
    } = req.body;

    const userId = req.user?.id;
    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    // ===== MAPPINGS =====
    const gateMap = { CSS: 1, DSS: 2, SFS: 3, "SFS-CHENNAI": 4, THANE: 5 };
    const inwardMap = {
      "1-STANDARD": 1,
      "2-SUB CONTRACTING": 2,
      "3-SERVICE": 3,
      OTHER: 4,
    };
    const outwardMap = {
      "S-SALES": 5,
      "N-NON-RETURNABLE": 6,
      "O-OUT-RETURNABLE": 7,
      OTHER: 8,
    };

    const gNum = gateMap[gate?.toUpperCase()] || 0;
    const isInward = entryType?.toUpperCase() === "INWARD";
    const procKey = procurementType === "Other" ? "OTHER" : procurementType.toUpperCase();
    const procCode = isInward ? (inwardMap[procKey] || 4) : (outwardMap[procKey] || 8);
    const typeCode = isInward ? "I" : "O";
    const key = `${gNum}-${procCode}`;

    // ===== MANUAL ENTRY STARTS =====
    const manualEntryCount = {
      // Inward
      "1-1": 0, "1-2": 0, "1-3": 0, "1-4": 0,
      "2-1": 0, "2-2": 0, "2-3": 0, "2-4": 0,
      "3-1": 825, "3-2":0, "3-3": 0, "3-4": 0,
      "4-1": 0, "4-2": 0, "4-3": 0, "4-4": 0,
      "5-1": 0, "5-2": 0, "5-3": 0, "5-4": 0,

      // Outward
      "1-5": 0, "1-6": 0, "1-7": 0, "1-8": 0,
      "2-5": 0, "2-6": 0, "2-7": 0, "2-8": 0,
      "3-5": 438, "3-6": 491, "3-7": 1251, "3-8": 0,
      "4-5": 0, "4-6": 0, "4-7": 0, "4-8": 0,
      "5-5": 0, "5-6": 0, "5-7": 0, "5-8": 0,
    };

    // ===== COUNT EXISTING SERIES =====
    const allMatching = await GateEntry.findAll();
    const count = allMatching.filter((e) => {
      const eg = e.gate === "OTHER"
        ? (e.otherGate || "").toUpperCase().trim()
        : (e.gate || "").toUpperCase().trim();
      const ep = e.procurementType === "Other"
        ? "OTHER"
        : (e.procurementType || "").toUpperCase().trim();
      const et = (e.entryType || "").toUpperCase();
      const gMatch = gateMap[eg] === gNum;
      const pMatch = (isInward ? inwardMap[ep] : outwardMap[ep]) === procCode;
      const tMatch = et === (isInward ? "INWARD" : "OUTWARD");
      return gMatch && pMatch && tMatch;
    }).length;

    const start = manualEntryCount[key] || 0;
    const running = start + count + 1;
    const series = `${gNum}${procCode}${running}`;
    const gateEntryNumber = `${typeCode}-${gNum}-${procCode}-${series}`;

    // ===== CREATE ENTRY =====
    const newGateEntry = await GateEntry.create({
      userId,
      entryType: entryType.toUpperCase(),
      gate,
      procurementType,
      vendorName_code,
      vendorChallanNumber,
      challanDate,
      mode_of_transports,
      transporter_name,
      gateEntryTime,
      gateEntryNumber,
    });

    // Update ItemDetails (link with gateEntryNumber)
    const [updatedCount] = await ItemDetail.update(
      { gateEntryNumber, vendorChallanNumber },
      { where: { userId, gateEntryNumber: null } }
    );

    const updatedItems = await ItemDetail.findAll({
      where: { gateEntryNumber },
      attributes: ["purchaseOrderNumber", "itemName", "quantity", "remarks"],
    });

    await sendGrnNotification({
      gateEntryNumber,
      vendorName_code,
      vendorChallanNumber,
      gate,
      items: updatedItems,
      createdBy: user.username || user.email,
    });

    return res.status(201).json({
      message: "Gate entry created successfully with proper series.",
      data: newGateEntry,
      updatedItemsCount: updatedCount,
    });
  } catch (err) {
    console.error("Error in createGateEntry:", err);
    return res.status(500).json({ error: "Server error" });
  }
};


// 2️⃣ Fetch all GateEntries
const fetchGateEntries = async (req, res) => {
  try {
    const gateEntries = await GateEntry.findAll({
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "username", "email"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });
    return res.status(200).json({ data: gateEntries });
  } catch (err) {
    console.error("Error fetching gate entries:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

// 3️⃣ Get GateEntry by ID
const getGateEntryById = async (req, res) => {
  try {
    const { id } = req.params;
    const gateEntry = await GateEntry.findByPk(id, {
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "username", "email"],
        },
      ],
    });

    if (!gateEntry) {
      return res.status(404).json({ error: "Gate entry not found" });
    }

    return res.status(200).json({ data: gateEntry });
  } catch (err) {
    console.error("Error fetching gate entry by ID:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

// Delete an item detail by ID using Sequelize
const deleteItemDetail = async (req, res) => {
  try {
    const { id } = req.params;

    const deletedCount = await ItemDetail.destroy({
      where: { id }
    });

    if (deletedCount === 0) {
      return res.status(404).json({ message: "Item not found" });
    }

    res.json({ message: "Item deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

const updateGateEntry = async (req, res) => {
  try {
    const { id } = req.params;
    let { itemDetails = [], deletedItemIds = [], ...formData } = req.body;

    const gateEntry = await GateEntry.findByPk(id);
    if (!gateEntry) {
      return res.status(404).json({ error: "Gate entry not found" });
    }

    // ===== FRONTEND DUPLICATE SAFEGUARD =====
    const seen = new Set();
    itemDetails = itemDetails.filter((item) => {
      const key = `${item.itemName}-${item.purchaseOrderNumber}-${item.quantity}-${item.remarks}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    // ===== GATE, PROCUREMENT, TYPE CODE MAPPINGS =====
    const gateMap = { CSS: 1, DSS: 2, SFS: 3, "SFS-CHENNAI": 4, THANE: 5 };
    const inwardMap = {
      "1-STANDARD": 1,
      "2-SUB CONTRACTING": 2,
      "3-SERVICE": 3,
      OTHER: 4,
    };
    const outwardMap = {
      "S-SALES": 5,
      "N-NON-RETURNABLE": 6,
      "O-OUT-RETURNABLE": 7,
      OTHER: 8,
    };

    const currentGate = gateEntry.gate === "OTHER"
      ? (gateEntry.otherGate || "").toUpperCase().trim()
      : gateEntry.gate.toUpperCase();

    const newGate = formData.gate === "OTHER"
      ? (formData.otherGate || "").toUpperCase().trim()
      : formData.gate.toUpperCase();

    const currentProc = gateEntry.procurementType === "Other"
      ? "OTHER"
      : gateEntry.procurementType.toUpperCase();

    const newProc = formData.procurementType === "Other"
      ? "OTHER"
      : formData.procurementType.toUpperCase();

    const currentType = gateEntry.entryType.toUpperCase();
    const newType = formData.entryType.toUpperCase();

    let newGateEntryNumber = gateEntry.gateEntryNumber;

    const isGateChanged = currentGate !== newGate;
    const isProcChanged = currentProc !== newProc;
    const isTypeChanged = currentType !== newType;

    // ===== REGENERATE GATE ENTRY NUMBER IF ANY CORE FIELD CHANGED =====
    if (isGateChanged || isProcChanged || isTypeChanged) {
      const gNum = gateMap[newGate] || 0;
      const isInward = newType === "INWARD";
      const procCode = isInward
        ? inwardMap[newProc] || 4
        : outwardMap[newProc] || 8;
      const typeCode = isInward ? "I" : "O";
      const key = `${gNum}-${procCode}`;

      const allMatching = await GateEntry.findAll();
      const count = allMatching.filter((e) => {
        const eg = e.gate === "OTHER"
          ? (e.otherGate || "").toUpperCase().trim()
          : (e.gate || "").toUpperCase().trim();
        const ep = e.procurementType === "Other"
          ? "OTHER"
          : (e.procurementType || "").toUpperCase().trim();
        const et = (e.entryType || "").toUpperCase();
        const gMatch = gateMap[eg] === gNum;
        const pMatch = (isInward ? inwardMap[ep] : outwardMap[ep]) === procCode;
        const tMatch = et === (isInward ? "INWARD" : "OUTWARD");
        return gMatch && pMatch && tMatch;
      }).length;
const manualEntryCount = {
  // Inward
  "1-1": 0,
  "1-2": 0,
  "1-3": 0,
  "1-4": 0,
  "2-1": 0,
  "2-2": 0,
  "2-3": 0,
  "2-4": 0,
  "3-1": 825,
  "3-2": 0,
  "3-3": 0,
  "3-4": 0,
  "4-1": 0,
  "4-2": 0,
  "4-3": 0,
  "4-4": 0,
  "5-1": 0,
  "5-2": 0,
  "5-3": 0,
  "5-4": 0,

  // Outward
  "1-5": 0,
  "1-6": 0,
  "1-7": 0,
  "1-8": 0,
  "2-5": 0,
  "2-6": 0,
  "2-7": 0,
  "2-8": 0,
  "3-5": 438,
  "3-6": 491,
  "3-7": 1251,
  "3-8": 0,
  "4-5": 0,
  "4-6": 0,
  "4-7": 0,
  "4-8": 0,
  "5-5": 0,
  "5-6": 0,
  "5-7": 0,
  "5-8": 0,
};

      const start = manualEntryCount[key] || 0;
      const running = start + count + 1;
      const series = `${gNum}${procCode}${running}`;
      newGateEntryNumber = `${typeCode}-${gNum}-${procCode}-${series}`;
    }

    // ===== UPDATE MAIN GATE ENTRY =====
    await GateEntry.update(
      {
        gate: formData.gate,
        otherGate: formData.otherGate || null,
        procurementType: formData.procurementType,
        vendorName_code: formData.vendorName_code,
        vendorChallanNumber: formData.vendorChallanNumber,
        challanDate: formData.challanDate,
        mode_of_transports: formData.mode_of_transports,
        transporter_name: formData.transporter_name,
        gateEntryTime: formData.gateEntryTime,
        entryType: formData.entryType.toUpperCase(),
        gateEntryNumber: newGateEntryNumber,
      },
      { where: { id } }
    );

    const updatedEntry = await GateEntry.findByPk(id);

    // ===== UPSERT ITEM DETAILS =====
    for (const item of itemDetails) {
      if (item.id) {
        // Update existing
        await ItemDetail.update(
          {
            purchaseOrderNumber: item.purchaseOrderNumber,
            itemName: item.itemName,
            quantity: item.quantity,
            remarks: item.remarks,
            gateEntryNumber: newGateEntryNumber,
          },
          {
            where: {
              id: item.id,
              vendorChallanNumber: updatedEntry.vendorChallanNumber,
            },
          }
        );
      } else {
        // Insert only if not existing
        const exists = await ItemDetail.findOne({
          where: {
            itemName: item.itemName,
            purchaseOrderNumber: item.purchaseOrderNumber,
            gateEntryNumber: newGateEntryNumber,
            vendorChallanNumber: updatedEntry.vendorChallanNumber,
          },
        });

        if (!exists) {
          await ItemDetail.create({
            purchaseOrderNumber: item.purchaseOrderNumber,
            itemName: item.itemName,
            quantity: item.quantity,
            remarks: item.remarks,
            gateEntryNumber: newGateEntryNumber,
            vendorChallanNumber: updatedEntry.vendorChallanNumber,
            userId: updatedEntry.userId,
          });
        }
      }
    }

    // ===== DELETE REMOVED ITEMS =====
    if (Array.isArray(deletedItemIds) && deletedItemIds.length > 0) {
      await ItemDetail.destroy({
        where: {
          id: deletedItemIds,
          vendorChallanNumber: updatedEntry.vendorChallanNumber,
          gateEntryNumber: updatedEntry.gateEntryNumber,
        },
      });
    }

    return res.status(200).json({
      message: "Gate entry updated successfully.",
      data: updatedEntry,
    });

  } catch (err) {
    console.error("Update Error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};


const viewGateEntryForm = async (req, res) => {
  try {
    const gateEntry = await GateEntry.findByPk(req.params.id, {
      include: [{ model: ItemDetail, as: "itemDetails" }],
    });

    if (!gateEntry) {
      return res.status(404).json({ success: false, message: "Not found" });
    }

    return res.status(200).json({ success: true, data: gateEntry });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

const deleteGateEntry = async (req, res) => {
  try {
    const { id } = req.params;
    const gateEntry = await GateEntry.findByPk(id);
    if (!gateEntry) {
      return res.status(404).json({ error: "Gate entry not found" });
    }

    // Delete related items by gateEntryNumber
    await ItemDetail.destroy({
      where: { gateEntryNumber: gateEntry.gateEntryNumber },
    });

    // Delete gate entry
    await gateEntry.destroy();

    return res.status(200).json({ message: "Gate entry and related items deleted successfully." });
  } catch (err) {
    console.error("Error deleting gate entry:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

// controller
// controllers/gateEntryController.js
const getGateEntryByNumber = async (req, res) => {
  try {
    const { gateEntryNumber } = req.params;

    console.log("🟡 Incoming Request to fetch gate entry");
    console.log("➡️  Raw gateEntryNumber param:", gateEntryNumber);
    console.log("➡️  Type of gateEntryNumber:", typeof gateEntryNumber);

    if (!gateEntryNumber) {
      console.warn("❗ gateEntryNumber is missing in params");
      return res.status(400).json({ error: "Gate Entry Number is required" });
    }

    // Optional: clean up/trim the value
    const trimmedNumber = gateEntryNumber.trim();
    console.log("🔍 Searching for gate entry number:", trimmedNumber);

    // Optional: show all records if needed (temporary)
    // const allGateEntries = await GateEntry.findAll({ attributes: ['gateEntryNumber'] });
    // console.log("📄 All GateEntryNumbers in DB:", allGateEntries.map(e => e.gateEntryNumber));

    const gateEntry = await GateEntry.findOne({
      where: { gateEntryNumber: trimmedNumber },
      include: [
        {
          model: ItemDetail,
          as: "itemDetails",
        },
      ],
    });

    if (!gateEntry) {
      console.warn("⚠️ No gate entry found in DB for:", trimmedNumber);
      return res.status(404).json({ error: "Gate entry not found" });
    }

    console.log("✅ Gate entry found:", gateEntry.gateEntryNumber);
    console.log("📦 Number of item details:", gateEntry.itemDetails?.length || 0);

    return res.status(200).json({
      gateEntry,
      itemDetails: gateEntry.itemDetails,
    });
  } catch (err) {
    console.error("❌ Error in getGateEntryByNumber:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

const updatePO = async (req, res) => {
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


module.exports = {
  createGateEntry,
  fetchGateEntries,
  getGateEntryById,
  updateGateEntry,
  deleteGateEntry,
  viewGateEntryForm,
  getGateEntryByNumber,
  deleteItemDetail,
  updatePO
 
};
