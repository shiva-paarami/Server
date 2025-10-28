

const { Op } = require("sequelize");
const sendMail = require("../utils/mail");
const gateRecipients = require("../config/gateRecipients");

const GateEntry = require("../models/gateEntry");
const ItemDetail = require("../models/itemDetail");

// 🔹 Use a hosted/public URL for logo
const logo = "../assets/images/gala_logo.png";

// Utility: group entries by gate
function groupByGate(entries) {
  return entries.reduce((acc, entry) => {
    if (!acc[entry.gate]) acc[entry.gate] = [];
    acc[entry.gate].push(entry);
    return acc;
  }, {});
}

exports.sendDailySummary = async () => {
  try {
    // 1️⃣ Get today’s entries
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const entries = await GateEntry.findAll({
      where: {
        createdAt: { [Op.between]: [start, end] },
      },
      include: [{ model: ItemDetail, as: "itemDetails" }],
    });

    if (!entries.length) {
      console.log("ℹ️ No gate entries today. No emails sent.");
      return;
    }

    // 2️⃣ Group by gate (for departments)
    const grouped = groupByGate(entries);

    // 3️⃣ For each department, send summary
    for (const [gate, gateEntries] of Object.entries(grouped)) {
      const to = gateRecipients[gate];
      if (!to) continue;

      const rowsHtml = gateEntries
        .map(
          (e) => `
          <tr>
            <td>${e.gateEntryNumber}</td>
            <td>${e.vendorName_code}</td>
            <td>${e.vendorChallanNumber}</td>
            <td>${e.itemDetails?.map((i) => `${i.itemName} (${i.quantity})`).join(", ")}</td>
            <td>${e.userId}</td>
          </tr>`
        )
        .join("");

      const html = `
        <div style="font-family:Arial,sans-serif;max-width:700px;margin:auto;border:1px solid #ddd;border-radius:8px;">
          <div style="background:#28a745;color:#fff;padding:15px 20px;">
            <h2 style="margin:0;">📊 Daily Gate Summary – ${gate}</h2>
          </div>
          <div style="padding:20px;">
            <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;width:100%;">
              <thead style="background:#f4f4f4;">
                <tr>
                  <th>Gate Entry No</th>
                  <th>Vendor</th>
                  <th>Challan No</th>
                  <th>Items</th>
                  <th>Submitted By</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
          <div style="background:#f9f9f9;color:#555;padding:10px;text-align:center;font-size:12px;">
            Departmental Summary – Sent automatically
          </div>
        </div>
      `;

      await sendMail({
        to,
        subject: `📌 Daily Gate Summary – ${gate}`,
        html,
      });

      console.log(`✅ Daily summary sent to ${to} for gate ${gate}`);
    }

    // 4️⃣ Send consolidated ALL summary to Admin
    const adminEmail = process.env.MAIL_USER;
    if (adminEmail) {
      const totalEntries = entries.length;

      // build department blocks
      const departmentHtml = Object.entries(grouped)
        .map(([gate, gateEntries]) => {
          const rows = gateEntries
            .map(
              (e) => `
              <tr>
                <td>${e.gateEntryNumber}</td>
                <td>${e.vendorName_code}</td>
                <td>${e.vendorChallanNumber}</td>
                <td>${e.itemDetails?.map((i) => `${i.itemName} (${i.quantity})`).join(", ")}</td>
                <td>${e.userId}</td>
              </tr>`
            )
            .join("");

          return `
            <h4 style="color:#34495e; margin-top:20px;">${gate} Department (${gateEntries.length} Entries)</h4>
            <table width="100%" border="1" cellpadding="6" cellspacing="0" 
                   style="border-collapse:collapse; font-size:14px; margin-bottom:15px;">
              <thead style="background-color:#f2f2f2;">
                <tr>
                  <th>Gate Entry No</th>
                  <th>Vendor</th>
                  <th>Challan No</th>
                  <th>Items</th>
                  <th>Submitted By</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>`;
        })
        .join("");

      // build totals
      const totalsHtml = Object.entries(grouped)
        .map(([gate, gateEntries]) => `<li><b>${gate}:</b> ${gateEntries.length} entries</li>`)
        .join("");

      const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Daily Admin Summary</title>
      </head>
      <body style="font-family: Arial, sans-serif; margin:0; padding:20px; background:#f4f6f9;">
        <div style="max-width:700px; margin:auto; background:#ffffff; border-radius:8px; overflow:hidden; box-shadow:0 2px 6px rgba(0,0,0,0.1);">

          <!-- Header -->
          <div style="background:#2c3e50; padding:15px; text-align:center;">
            <img src="${logo}" alt="Company Logo" style="max-height:50px;">
            <h2 style="color:#ffffff; margin:10px 0 0; font-weight:normal;">Daily Admin Summary</h2>
          </div>

          <!-- Content -->
          <div style="padding:20px;">
            <h3 style="color:#2c3e50; margin-top:0;">All Today's Entries</h3>
            <p style="font-size:14px; color:#333;">
              <strong>Total Entries Today:</strong> ${totalEntries}
            </p>

            ${departmentHtml}

            <!-- Department Totals -->
            <h3 style="color:#2c3e50; margin-top:20px;">Department-wise Totals</h3>
            <ul style="font-size:14px; color:#333; padding-left:18px;">
              ${totalsHtml}
            </ul>

            <p style="font-size:12px; color:#888; margin-top:20px;">
              This is an automated daily summary mail. Please do not reply.
            </p>
          </div>
        </div>
      </body>
      </html>
      `;

      await sendMail({
        to: adminEmail,
        subject: "📌 Full Daily Gate Summary – All Gates",
        html,
      });

      console.log(`✅ Admin consolidated summary sent to ${adminEmail}`);
    }
  } catch (err) {
    console.error("❌ Error sending daily summary:", err);
  }
};
