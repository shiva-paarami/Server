const Vendor = require("../models/Vendor");

exports.createVendor = async (req, res) => {
  try {
    const vendor = await Vendor.create({
      vendor_code: req.body.vendor_code,
      vendor_name: req.body.vendor_name,
      vendor_status: req.body.vendor_status,
      vendor_created_date: new Date(),
      vendor_updated_date: new Date(),
    });
    res.json(vendor);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getVendorById = async (req, res) => {
  try {
    const vendor = await Vendor.findByPk(req.params.id);
    if (!vendor) return res.status(404).json({ error: "Vendor not found" });
    res.json(vendor);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateVendor = async (req, res) => {
  try {
    const vendor = await Vendor.findByPk(req.params.id);
    if (!vendor) return res.status(404).json({ error: "Vendor not found" });

    await vendor.update({
      vendor_code: req.body.vendor_code,
      vendor_name: req.body.vendor_name,
      vendor_status: req.body.vendor_status,
      vendor_updated_date: new Date(),
    });

    res.json(vendor);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
