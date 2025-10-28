const express = require('express');
const router = express.Router();
const db = require('../database');

// Get all hosts
router.get('/hosts', (req, res) => {
    db.all('SELECT * FROM hosts ORDER BY name', (err, rows) => {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ success: false, message: 'Database error', error: err.message });
        } else {
            res.json({ success: true, hosts: rows });
        }
    });
});

// Add new host
router.post('/hosts', (req, res) => {
    const { name, department, email, phone } = req.body;
    
    if (!name || !department) {
        return res.status(400).json({ success: false, message: 'Name and department are required' });
    }
    
    db.run(
        'INSERT INTO hosts (name, department, email, phone) VALUES (?, ?, ?, ?)',
        [name, department, email, phone],
        function(err) {
            if (err) {
                console.error('Database error:', err);
                res.status(500).json({ success: false, message: 'Database error', error: err.message });
            } else {
                res.json({ success: true, hostId: this.lastID });
            }
        }
    );
});

// Get all users
router.get('/users', (req, res) => {
    db.all('SELECT id, username, role, gate, created_at FROM users ORDER BY username', (err, rows) => {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ success: false, message: 'Database error', error: err.message });
        } else {
            res.json({ success: true, users: rows });
        }
    });
});

// Get visit reports
router.get('/reports', (req, res) => {
    const { startDate, endDate, gate } = req.query;
    
    let query = `
        SELECT v.*, vis.name as visitor_name, vis.organization, h.name as host_name 
        FROM visits v 
        JOIN visitors vis ON v.visitor_id = vis.id 
        JOIN hosts h ON v.host_id = h.id 
        WHERE 1=1
    `;
    
    let params = [];
    
    if (startDate) {
        query += ' AND DATE(v.time_in) >= ?';
        params.push(startDate);
    }
    
    if (endDate) {
        query += ' AND DATE(v.time_in) <= ?';
        params.push(endDate);
    }
    
    if (gate) {
        query += ' AND v.gate = ?';
        params.push(gate);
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

// Add new user
router.post('/users', (req, res) => {
    const { username, password, role, gate } = req.body;
    
    if (!username || !password || !role) {
        return res.status(400).json({ success: false, message: 'Username, password and role are required' });
    }
    
    // Check if username already exists
    db.get('SELECT id FROM users WHERE username = ?', [username], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ success: false, message: 'Database error', error: err.message });
        }
        
        if (row) {
            return res.status(400).json({ success: false, message: 'Username already exists' });
        }
        
        // Insert new user
        db.run(
            'INSERT INTO users (username, password, role, gate) VALUES (?, ?, ?, ?)',
            [username, password, role, gate],
            function(err) {
                if (err) {
                    console.error('Database error:', err);
                    res.status(500).json({ success: false, message: 'Database error', error: err.message });
                } else {
                    res.json({ 
                        success: true, 
                        message: 'User created successfully',
                        userId: this.lastID 
                    });
                }
            }
        );
    });
});

// Update user
router.put('/users/:id', (req, res) => {
    const { id } = req.params;
    const { username, password, role, gate } = req.body;
    
    if (!username || !role) {
        return res.status(400).json({ success: false, message: 'Username and role are required' });
    }
    
    let query, params;
    
    if (password) {
        query = 'UPDATE users SET username = ?, password = ?, role = ?, gate = ? WHERE id = ?';
        params = [username, password, role, gate, id];
    } else {
        query = 'UPDATE users SET username = ?, role = ?, gate = ? WHERE id = ?';
        params = [username, role, gate, id];
    }
    
    db.run(query, params, function(err) {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ success: false, message: 'Database error', error: err.message });
        } else if (this.changes === 0) {
            res.status(404).json({ success: false, message: 'User not found' });
        } else {
            res.json({ 
                success: true, 
                message: 'User updated successfully',
                changes: this.changes 
            });
        }
    });
});

// Delete user
router.delete('/users/:id', (req, res) => {
    const { id } = req.params;
    
    // Prevent deletion of the main admin account
    if (id === '1') {
        return res.status(400).json({ success: false, message: 'Cannot delete primary admin account' });
    }
    
    db.run('DELETE FROM users WHERE id = ?', [id], function(err) {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ success: false, message: 'Database error', error: err.message });
        } else if (this.changes === 0) {
            res.status(404).json({ success: false, message: 'User not found' });
        } else {
            res.json({ 
                success: true, 
                message: 'User deleted successfully',
                changes: this.changes 
            });
        }
    });
});

module.exports = router;