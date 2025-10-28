const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'visitor_management.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err);
    } else {
        console.log('Connected to SQLite database');
        // Enable foreign key constraints
        db.run('PRAGMA foreign_keys = ON');
        initializeDatabase();
    }
});

function initializeDatabase() {
    // Create tables if they don't exist
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL,
        gate TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    db.run(`CREATE TABLE IF NOT EXISTS hosts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        department TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    db.run(`CREATE TABLE IF NOT EXISTS visitors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        mobile TEXT NOT NULL,
        name TEXT NOT NULL,
        organization TEXT NOT NULL,
        id_type TEXT,
        id_number TEXT,
        photo_url TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    db.run(`CREATE TABLE IF NOT EXISTS visits (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        visitor_id INTEGER,
        host_id INTEGER,
        purpose TEXT NOT NULL,
        gadgets TEXT,
        vehicle TEXT,
        gate TEXT NOT NULL,
        time_in DATETIME NOT NULL,
        time_out DATETIME,
        visit_id TEXT UNIQUE NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (visitor_id) REFERENCES visitors (id),
        FOREIGN KEY (host_id) REFERENCES hosts (id)
    )`, () => {
        // Insert sample data after tables are created
        insertSampleData();
    });
}

function insertSampleData() {
    // Check if sample data already exists
    db.get("SELECT COUNT(*) as count FROM users", (err, row) => {
        if (err) {
            console.error("Error checking for existing data:", err);
            return;
        }
        
        if (row.count === 0) {
            console.log("Inserting sample data...");
            
            // Insert sample users
            const users = [
                { username: 'security1', password: 'password123', role: 'security', gate: 'Gate A' },
                { username: 'security2', password: 'password123', role: 'security', gate: 'Gate B' },
                { username: 'security3', password: 'password123', role: 'security', gate: 'Gate C' },
                { username: 'reception', password: 'password123', role: 'reception', gate: null },
                { username: 'admin', password: 'admin123', role: 'admin', gate: null }
            ];
            
            users.forEach(user => {
                db.run(
                    "INSERT INTO users (username, password, role, gate) VALUES (?, ?, ?, ?)",
                    [user.username, user.password, user.role, user.gate],
                    (err) => {
                        if (err) console.error("Error inserting user:", err);
                    }
                );
            });
            
            // Insert sample hosts
            const hosts = [
                { name: 'John Smith', department: 'HR', email: 'john.smith@company.com', phone: '9876543210' },
                { name: 'Prasad Gore', department: 'IT', email: 'prasad.gore@company.com', phone: '9876543211' },
                { name: 'Michael Brown', department: 'Finance', email: 'michael.b@company.com', phone: '9876543212' },
                { name: 'Emily Davis', department: 'Marketing', email: 'emily.d@company.com', phone: '9876543213' },
                { name: 'David Wilson', department: 'Operations', email: 'david.w@company.com', phone: '9876543214' }
            ];
            
            hosts.forEach(host => {
                db.run(
                    "INSERT INTO hosts (name, department, email, phone) VALUES (?, ?, ?, ?)",
                    [host.name, host.department, host.email, host.phone],
                    (err) => {
                        if (err) console.error("Error inserting host:", err);
                    }
                );
            });
            
            // Insert sample visitors
            const visitors = [
                { mobile: '9876543201', name: 'Raj Sharma', organization: 'ABC Corp', id_type: 'Aadhar', id_number: 'XXXX-XXXX-1234' },
                { mobile: '9876543202', name: 'Priya Patel', organization: 'XYZ Ltd', id_type: 'PAN', id_number: 'ABCDE1234F' },
                { mobile: '9876543203', name: 'Amit Kumar', organization: 'Tech Solutions', id_type: 'Driver License', id_number: 'DL-123456' }
            ];
            
            visitors.forEach(visitor => {
                db.run(
                    "INSERT INTO visitors (mobile, name, organization, id_type, id_number) VALUES (?, ?, ?, ?, ?)",
                    [visitor.mobile, visitor.name, visitor.organization, visitor.id_type, visitor.id_number],
                    function(err) {
                        if (err) {
                            console.error("Error inserting visitor:", err);
                        } else {
                            // Insert sample visits for these visitors
                            const visitId = 'VIS' + Date.now().toString().slice(-6) + this.lastID;
                            const timeIn = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(); // 2 hours ago
                            
                            db.run(
                                "INSERT INTO visits (visitor_id, host_id, purpose, gadgets, vehicle, gate, time_in, visit_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                                [this.lastID, 1, 'Meeting', '["Laptop", "Mobile"]', 'MH01AB1234', 'Gate A', timeIn, visitId],
                                (err) => {
                                    if (err) console.error("Error inserting visit:", err);
                                }
                            );
                        }
                    }
                );
            });
            
            console.log("Sample data inserted successfully");
        } else {
            console.log("Database already contains data, skipping sample data insertion");
        }
    });
}

// Add utility functions for the database
db.getVisitById = function(visitId, callback) {
    this.get(
        `SELECT v.*, vis.name as visitor_name, vis.mobile, vis.organization, h.name as host_name 
         FROM visits v 
         JOIN visitors vis ON v.visitor_id = vis.id 
         JOIN hosts h ON v.host_id = h.id 
         WHERE v.visit_id = ?`,
        [visitId],
        callback
    );
};

db.getVisitsByStatus = function(status, gate, callback) {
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
    
    this.all(query, params, callback);
};

db.getUserByUsername = function(username, callback) {
    this.get(
        "SELECT * FROM users WHERE username = ?",
        [username],
        callback
    );
};

module.exports = db;