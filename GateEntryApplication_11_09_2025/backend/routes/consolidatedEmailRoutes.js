const express = require("express");
const { sendDailySummary } = require("../controllers/consolidatedEmailController");

const router = express.Router();

// POST (for production use)
router.post("/send-daily-summary", async (req, res) => {
  try {
    await sendDailySummary();
    res.json({ message: "✅ Daily summary emails (Dept + Admin) sent successfully" });
  } catch (err) {
    console.error("❌ Error in consolidated mail route:", err);
    res.status(500).json({ error: err.message });
  }
});

// GET (for quick testing in browser)
router.get("/send-daily-summary", async (req, res) => {
  try {
    await sendDailySummary();
    res.json({ message: "✅ Daily summary emails (Dept + Admin) sent successfully [GET]" });
  } catch (err) {
    console.error("❌ Error in consolidated mail GET route:", err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

