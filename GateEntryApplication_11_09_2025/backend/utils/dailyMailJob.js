const cron = require("node-cron");
const {
  sendDailySummary,
} = require("../controllers/consolidatedEmailController");

// Run every day at 18:00 IST
cron.schedule(
  "0 0 * * *", // minute 0, hour 0 → 12:00 AM
  async () => {
    try {
      console.log("⏳ Running daily summary mail job at 12 AM...");
      await sendDailySummary();
      console.log("✅ Daily summary job completed");
    } catch (err) {
      console.error("❌ Error in daily summary job:", err.message, err.stack);
    }
  },
  {
    scheduled: true,
    timezone: "Asia/Kolkata", // ensures IST midnight
  }
);
