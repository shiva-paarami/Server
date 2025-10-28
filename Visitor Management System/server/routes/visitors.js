const express = require('express');
const router = express.Router();
const db = require('../database');
const smsService = require('../services/smsService');

// Send OTP to visitor
router.post('/send-otp', (req, res) => {
  const { mobile } = req.body;

  // Validate mobile number
  if (!mobile || mobile.length !== 10) {
    return res.status(400).json({ success: false, message: 'Please provide a valid 10-digit mobile number' });
  }

  // Generate OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  // Send OTP via simulated SMS
  smsService.sendOTP(mobile, otp)
    .then(() => {
      res.json({ success: true, message: 'OTP sent successfully' });
    })
    .catch(error => {
      res.status(500).json({ success: false, message: 'Failed to send OTP', error });
    });
});

// Verify OTP
router.post('/verify-otp', (req, res) => {
  const { mobile, otp } = req.body;

  // Validate input
  if (!mobile || !otp) {
    return res.status(400).json({ success: false, message: 'Mobile number and OTP are required' });
  }

  // Verify OTP using our service
  const result = smsService.verifyOTP(mobile, otp);

  if (result.success) {
    // Check if visitor exists
    db.get('SELECT * FROM visitors WHERE mobile = ?', [mobile], (err, row) => {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ success: false, message: 'Database error', error: err.message });
      } else {
        res.json({
          success: true,
          isRepeat: !!row,
          profile: row || null
        });
      }
    });
  } else {
    res.status(400).json({ success: false, message: result.message });
  }
});

// Create new visit
router.post('/create-visit', (req, res) => {
  const visitData = req.body;

  // Validate required fields
  if (!visitData.mobile || !visitData.name || !visitData.organization || !visitData.host || !visitData.purpose || !visitData.gate) {
    return res.status(400).json({ success: false, message: 'Missing required fields' });
  }

  // First check if visitor exists or create new
  db.get('SELECT id FROM visitors WHERE mobile = ?', [visitData.mobile], (err, row) => {
    if (err) {
      console.error('Database error:', err);
      res.status(500).json({ success: false, message: 'Database error', error: err.message });
      return;
    }

    let visitorId;
    if (row) {
      visitorId = row.id;
      // Update visitor details if needed
      db.run('UPDATE visitors SET name = ?, organization = ?, id_type = ?, id_number = ? WHERE id = ?',
        [visitData.name, visitData.organization, visitData.idType, visitData.idNumber, visitorId],
        function (err) {
          if (err) {
            console.error('Database error:', err);
            res.status(500).json({ success: false, message: 'Database error', error: err.message });
            return;
          }
        });
    } else {
      // Create new visitor
      db.run('INSERT INTO visitors (mobile, name, organization, id_type, id_number) VALUES (?, ?, ?, ?, ?)',
        [visitData.mobile, visitData.name, visitData.organization, visitData.idType, visitData.idNumber],
        function (err) {
          if (err) {
            console.error('Database error:', err);
            res.status(500).json({ success: false, message: 'Database error', error: err.message });
            return;
          }
          visitorId = this.lastID;

          // Now create the visit record
          createVisitRecord(visitorId, visitData, res);
        });
      return;
    }

    // Create the visit record for existing visitor
    createVisitRecord(visitorId, visitData, res);
  });
});

// Get today's visits
router.get('/today-visits', (req, res) => {
  const { gate, status } = req.query;

  let query = `
    SELECT v.*, vis.name as visitor_name, vis.mobile, h.name as host_name 
    FROM visits v 
    JOIN visitors vis ON v.visitor_id = vis.id 
    JOIN hosts h ON v.host_id = h.id 
    WHERE DATE(v.time_in) = DATE('now') 
  `;

  let params = [];

  if (gate) {
    query += ' AND v.gate = ?';
    params.push(gate);
  }

  if (status === 'in') {
    query += ' AND v.time_out IS NULL';
  } else if (status === 'out') {
    query += ' AND v.time_out IS NOT NULL';
  }

  query += ' ORDER BY v.time_in DESC';

  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      res.status(500).json({ success: false, message: 'Database error', error: err.message });
    } else {
      res.json({ success: true, visits: rows });
    }
  });
});

// Mark exit
// router.post('/mark-exit', (req, res) => {
//   const { visitId } = req.body;

//   if (!visitId) {
//     return res.status(400).json({ success: false, message: 'Visit ID is required' });
//   }

//   db.run('UPDATE visits SET time_out = CURRENT_TIMESTAMP WHERE visit_id = ?', 
//     [visitId], 
//     function(err) {
//       if (err) {
//         console.error('Database error:', err);
//         res.status(500).json({ success: false, message: 'Database error', error: err.message });
//       } else if (this.changes === 0) {
//         res.status(404).json({ success: false, message: 'Visit record not found' });
//       } else {
//         res.json({ success: true, message: 'Exit recorded successfully' });
//       }
//     });
// });

// Mark exit
// router.post('/mark-exit', (req, res) => {
//   const { visitId } = req.body;

//   if (!visitId) {
//     return res.status(400).json({ success: false, message: 'Visit ID is required' });
//   }

//   // First get the visit details to verify
//   db.get('SELECT * FROM visits WHERE visit_id = ? AND time_out IS NULL', [visitId], (err, visit) => {
//     if (err) {
//       console.error('Database error:', err);
//       return res.status(500).json({ success: false, message: 'Database error', error: err.message });
//     }

//     if (!visit) {
//       return res.status(404).json({ success: false, message: 'Active visit not found with this ID' });
//     }

//     // Use current time (already in IST due to server timezone setting)
//     const exitTime = new Date().toISOString().replace('T', ' ').substring(0, 19);

//     // Update the exit time
//     db.run('UPDATE visits SET time_out = ? WHERE visit_id = ?',
//       [exitTime, visitId],
//       function (err) {
//         if (err) {
//           console.error('Database error:', err);
//           res.status(500).json({ success: false, message: 'Database error', error: err.message });
//         } else {
//           res.json({
//             success: true,
//             message: 'Exit recorded successfully',
//             exitTime: exitTime
//           });

//           // Log the exit activity
//           console.log(`Visit ${visitId} marked as exited at ${exitTime} (IST)`);
//         }
//       }
//     );
//   });
// });

router.post('/mark-exit', (req, res) => {
  const { visitId } = req.body;

  if (!visitId) {
    return res.status(400).json({ success: false, message: 'Visit ID is required' });
  }

  // First get the visit details to verify
  db.get('SELECT * FROM visits WHERE visit_id = ? AND time_out IS NULL', [visitId], (err, visit) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ success: false, message: 'Database error', error: err.message });
    }

    if (!visit) {
      return res.status(404).json({ success: false, message: 'Active visit not found with this ID' });
    }

    // Get current time in IST (not UTC)
    const now = new Date();
    
    // Convert to IST (UTC +5:30)
    const istOffset = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
    const istTime = new Date(now.getTime() + istOffset);
    
    // Format as YYYY-MM-DD HH:MM:SS for SQLite
    const year = istTime.getUTCFullYear();
    const month = String(istTime.getUTCMonth() + 1).padStart(2, '0');
    const day = String(istTime.getUTCDate()).padStart(2, '0');
    const hours = String(istTime.getUTCHours()).padStart(2, '0');
    const minutes = String(istTime.getUTCMinutes()).padStart(2, '0');
    const seconds = String(istTime.getUTCSeconds()).padStart(2, '0');
    
    const exitTime = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;

    // Update the exit time
    db.run('UPDATE visits SET time_out = ? WHERE visit_id = ?',
      [exitTime, visitId],
      function (err) {
        if (err) {
          console.error('Database error:', err);
          res.status(500).json({ success: false, message: 'Database error', error: err.message });
        } else {
          res.json({
            success: true,
            message: 'Exit recorded successfully',
            exitTime: exitTime
          });

          // Log the exit activity
          console.log(`Visit ${visitId} marked as exited at ${exitTime} (IST)`);
        }
      }
    );
  });
});

// Search visitors
router.get('/search', (req, res) => {
  const { query } = req.query;

  if (!query) {
    return res.status(400).json({ success: false, message: 'Search query is required' });
  }

  const searchQuery = `
    SELECT v.*, vis.name as visitor_name, vis.mobile, h.name as host_name 
    FROM visits v 
    JOIN visitors vis ON v.visitor_id = vis.id 
    JOIN hosts h ON v.host_id = h.id 
    WHERE (vis.name LIKE ? OR vis.mobile LIKE ? OR v.visit_id LIKE ?) 
    AND v.time_out IS NULL 
    ORDER BY v.time_in DESC
  `;

  const searchParam = `%${query}%`;

  db.all(searchQuery, [searchParam, searchParam, searchParam], (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      res.status(500).json({ success: false, message: 'Database error', error: err.message });
    } else {
      res.json({ success: true, results: rows });
    }
  });
});

// Get dashboard statistics
router.get('/stats', (req, res) => {
  const { gate } = req.query;

  let queryParams = [];
  let gateCondition = '';

  if (gate) {
    gateCondition = ' AND gate = ?';
    queryParams.push(gate);
  }

  const queries = {
    currentIn: `
      SELECT COUNT(*) as count 
      FROM visits 
      WHERE time_out IS NULL 
      AND DATE(time_in) = DATE('now') 
      ${gateCondition}
    `,
    todayTotal: `
      SELECT COUNT(*) as count 
      FROM visits 
      WHERE DATE(time_in) = DATE('now') 
      ${gateCondition}
    `,
    exitsDue: `
      SELECT COUNT(*) as count 
      FROM visits 
      WHERE time_out IS NULL 
      AND DATE(time_in) = DATE('now') 
      AND time_in < datetime('now', '-4 hours') 
      ${gateCondition}
    `
  };

  const results = {};
  let completed = 0;
  const totalQueries = Object.keys(queries).length;

  Object.keys(queries).forEach(key => {
    db.get(queries[key], queryParams, (err, row) => {
      if (err) {
        console.error('Database error:', err);
        // Don't fail the entire request for one failed query
        results[key] = 0;
      } else {
        results[key] = row.count;
      }

      completed++;
      if (completed === totalQueries) {
        res.json({ success: true, stats: results });
      }
    });
  });
});

function createVisitRecord(visitorId, visitData, res) {
  const visitId = 'VIS' + Date.now().toString().slice(-6);
  const timeIn = new Date().toISOString();

  db.run(`INSERT INTO visits (visitor_id, host_id, purpose, gadgets, vehicle, gate, time_in, visit_id) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [visitorId, visitData.host, visitData.purpose,
      JSON.stringify(visitData.gadgets), visitData.vehicle,
      visitData.gate, timeIn, visitId],
    function (err) {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ success: false, message: 'Database error', error: err.message });
        return;
      }

      // Get host details for notification
      db.get('SELECT name, email, phone FROM hosts WHERE id = ?', [visitData.host], (err, host) => {
        if (err) {
          console.error('Error fetching host details:', err);
        } else if (host) {
          // Send notification to host (simulated)
          sendHostNotification(host, visitData, visitId);
        }

        res.json({
          success: true,
          visitId: visitId,
          timeIn: timeIn
        });
      });
    });
}

function sendHostNotification(host, visitData, visitId) {
  const message = `Visitor ${visitData.name} from ${visitData.organization} is here at Gate ${visitData.gate} to meet you. Purpose: ${visitData.purpose}. Visit ID: ${visitId}.`;

  // In a real application, you would send SMS/email/WhatsApp here
  // For now, we'll just log it
  console.log(`Host notification: ${message}`);

  // Simulated SMS sending
  if (host.phone) {
    console.log(`SIMULATED SMS to ${host.phone}: ${message}`);
  }

  // Simulated email sending
  if (host.email) {
    console.log(`SIMULATED EMAIL to ${host.email}: ${message}`);
  }
}


// Delete visit entry
router.delete('/visit/:visitId', (req, res) => {
  const { visitId } = req.params;

  if (!visitId) {
    return res.status(400).json({ success: false, message: 'Visit ID is required' });
  }

  // First check if the visit exists
  db.get('SELECT * FROM visits WHERE visit_id = ?', [visitId], (err, visit) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ success: false, message: 'Database error', error: err.message });
    }

    if (!visit) {
      return res.status(404).json({ success: false, message: 'Visit not found' });
    }

    // Delete the visit record
    db.run('DELETE FROM visits WHERE visit_id = ?', [visitId], function(err) {
      if (err) {
        console.error('Database error:', err);
        res.status(500).json({ success: false, message: 'Database error', error: err.message });
      } else {
        res.json({
          success: true,
          message: 'Visit deleted successfully',
          deletedCount: this.changes
        });
      }
    });
  });
});

module.exports = router;