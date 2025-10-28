
const { Vendor } = require("../models"); // Your Sequelize model
const { Op } = require("sequelize");
exports.searchVendors = async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: "Missing query" });

  try {
    const vendors = await Vendor.findAll({
      where: {
        [Op.or]: [
          { vendor_name: { [Op.like]: `%${q}%` } },
          { vendor_code: { [Op.like]: `%${q}%` } },
        ],
        vendor_status: "1",
      },
      order: [["vendor_name", "ASC"]],
    });

    res.json(
      vendors.map((v) => ({
        id: v.id,
        name: v.vendor_name,
        code: v.vendor_code,
      }))
    );
  } catch (err) {
    console.error("Vendor search failed:", err);
    res.status(500).json({ error: "Failed to search vendors" });
  }
};

// ✅ GET paginated & searchable vendors
exports.getVendors = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = "" } = req.query;

    const where = search
      ? {
          [Op.or]: [
            { vendor_name: { [Op.like]: `%${search}%` } },
            { vendor_code: { [Op.like]: `%${search}%` } },
          ],
        }
      : {};

    const { rows, count } = await Vendor.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
      order: [["vendor_name", "ASC"]],
    });

    res.json({ vendors: rows, total: count });
  } catch (err) {
    console.error("Error fetching vendors:", err);
    res.status(500).json({ error: "Failed to fetch vendors" });
  }
};

// ✅ CREATE vendor
exports.createVendor = async (req, res) => {
  try {
    const { vendor_code, vendor_name, vendor_status } = req.body;

    const vendor = await Vendor.create({
      vendor_code,
      vendor_name,
      vendor_status,
      vendor_created_date: new Date(),
      vendor_updated_date: new Date(),
    });

    res.status(201).json(vendor);
  } catch (err) {
    console.error("Error creating vendor:", err);
    res.status(500).json({ error: "Failed to create vendor" });
  }
};

// ✅ UPDATE vendor
exports.updateVendor = async (req, res) => {
  try {
    const { id } = req.params;
    const { vendor_code, vendor_name, vendor_status } = req.body;

    const vendor = await Vendor.findByPk(id);
    if (!vendor) return res.status(404).json({ error: "Vendor not found" });

    vendor.vendor_code = vendor_code;
    vendor.vendor_name = vendor_name;
    vendor.vendor_status = vendor_status;
    vendor.vendor_updated_date = new Date();

    await vendor.save();

    res.json(vendor);
  } catch (err) {
    console.error("Error updating vendor:", err);
    res.status(500).json({ error: "Failed to update vendor" });
  }
};

// ✅ DELETE vendor
exports.deleteVendor = async (req, res) => {
  try {
    const { id } = req.params;
    const vendor = await Vendor.findByPk(id);
    if (!vendor) return res.status(404).json({ error: "Vendor not found" });

    await vendor.destroy();
    res.json({ message: "Vendor deleted successfully" });
  } catch (err) {
    console.error("Error deleting vendor:", err);
    res.status(500).json({ error: "Failed to delete vendor" });
  }
};
