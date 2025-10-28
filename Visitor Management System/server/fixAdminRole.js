const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'visitor_management.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err);
    } else {
        console.log('Connected to SQLite database');
        fixAdminRole();
    }
});

function fixAdminRole() {
    db.run(
        "UPDATE users SET role = 'admin' WHERE username = 'admin'",
        function(err) {
            if (err) {
                console.error('Error updating admin role:', err);
            } else {
                console.log('Admin role updated successfully. Changes:', this.changes);
            }
            db.close();
        }
    );
}