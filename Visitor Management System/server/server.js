
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const db = require('./database');
const authRoutes = require('./routes/auth');
const visitorRoutes = require('./routes/visitors');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3001;

// Set timezone to India (IST)
process.env.TZ = 'Asia/Kolkata';
console.log('Server timezone set to:', process.env.TZ);
console.log('Current server time:', new Date().toString());

// Middleware
app.use(cors());
// app.use(bodyParser.json());
// app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// Serve static files from the parent directory (for frontend)
app.use(express.static('../'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/visitors', visitorRoutes);
app.use('/api/admin', adminRoutes);

// Debug endpoint to check server time
app.get('/api/debug/time', (req, res) => {
    const now = new Date();
    res.json({
        success: true,
        serverTime: now.toString(),
        serverISO: now.toISOString(),
        serverLocale: now.toLocaleString('en-IN'),
        timezoneOffset: now.getTimezoneOffset(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        environmentTZ: process.env.TZ
    });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString(),
        timezone: process.env.TZ
    });
});

// Default route
app.get('/', (req, res) => {
    res.sendFile('index.html', { root: '../' });
});

// Start server
app.listen(PORT, () => {
    console.log(`Visitor Management System server running on port ${PORT}`);
    console.log(`Server timezone: ${process.env.TZ}`);
    console.log(`Current server time: ${new Date().toString()}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
    console.log(`Time debug: http://localhost:${PORT}/api/debug/time`);
});