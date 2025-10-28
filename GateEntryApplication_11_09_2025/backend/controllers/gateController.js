const asyncHandler = require("express-async-handler");
const { Op } = require("sequelize");
const { User, GateEntry, ItemDetail } = require("../models");

const getGateEntriesByUserRole = asyncHandler(async (req, res) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized: User ID missing" });
  }

  const user = await User.findByPk(userId);

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  console.log(
    "👤 Logged-in user:",
    user.username,
    "| Role:",
    user.role,
    "| Gate:",
    user.gate
  );

  const baseQuery = {
    include: [
      {
        model: User,
        as: "user",
        attributes: ["id", "username", "email", "gate", "role"],
      },
      {
        model: ItemDetail,
        as: "itemDetails",
      },
    ],
    order: [["createdAt", "DESC"]],
  };

  // Admin can see all gate entries
  if (user.role === "admin") {
    const allEntries = await GateEntry.findAll(baseQuery);
    return res.status(200).json({
      isAdmin: true,
      gate: null,
      entries: allEntries,
    });
  }

  // Employee: Only entries matching their gate (case-insensitive for MySQL)
  const entries = await GateEntry.findAll({
    ...baseQuery,
    where: {
      gate: {
        [Op.like]: user.gate.toLowerCase().trim(),
      },
    },
  });

  console.log(`📦 Gate entries for gate '${user.gate}':`, entries.length);

  return res.status(200).json({
    isAdmin: false,
    gate: user.gate,
    entries,
  });
});


const repairSeries = async (req, res) => {
  try {
    // Fetch all entries ordered by gateEntryNumber
    const entries = await GateEntry.findAll({ order: [["id", "ASC"]] });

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
        "3-7": 1130,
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

    for (let entry of entries) {
      const entryType = entry.entryType.toUpperCase();
      const gateCode = gateMap[entry.gate.toUpperCase()] || 0;
      const procCode =
        entryType === "INWARD"
          ? inwardMap[entry.procurementType.toUpperCase()] || 4
          : outwardMap[entry.procurementType.toUpperCase()] || 8;

      const key = `${gateCode}-${procCode}`;
      const start = manualEntryCount[key] || 0;

      const runningNumber = start + 1;
      const seriesNumber = `${gateCode}${procCode}${runningNumber}`;
      const typeCode = entryType === "INWARD" ? "I" : "O";

      const newGateEntryNumber = `${typeCode}-${gateCode}-${procCode}-${seriesNumber}`;

      // Update DB only if changed
      if (entry.gateEntryNumber !== newGateEntryNumber) {
        await entry.update({ gateEntryNumber: newGateEntryNumber });
        console.log(`🔧 Fixed ${entry.gateEntryNumber} → ${newGateEntryNumber}`);
      }

      manualEntryCount[key] = runningNumber; // increment for next entry
    }

    res.json({ success: true, message: "Series repaired successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Repair failed", error: err.message });
  }
};

module.exports = {
  getGateEntriesByUserRole,
  repairSeries
};
