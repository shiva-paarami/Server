const express = require('express');
const router = express.Router();
const db = require('../database');

// User login
// User login
router.post('/login', (req, res) => {
    const { gate, username, password } = req.body;
    
    if (!gate || !username || !password) {
        return res.status(400).json({ success: false, message: 'Gate, username and password are required' });
    }
    
    db.getUserByUsername(username, (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }
        
        if (!user) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
        
        // In a real application, you would use proper password hashing
        // This is a simple demo version
        if (user.password !== password) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
        
        // SPECIAL CASE: If username is 'admin', treat as admin regardless of stored role
        let userRole = user.role;
        if (username.toLowerCase() === 'admin') {
            userRole = 'admin';
            console.log('Admin user detected, overriding role to "admin"');
        }
        
        // Check if user has access to the specified gate (only for security users)
        if (userRole === 'security' && user.gate !== gate) {
            return res.status(403).json({ 
                success: false, 
                message: `User does not have access to ${gate}. Assigned gate: ${user.gate}` 
            });
        }
        
        res.json({
            success: true,
            user: {
                id: user.id,
                username: user.username,
                role: userRole,  // Use the potentially modified role
                gate: user.gate
            }
        });
    });
});

module.exports = router;