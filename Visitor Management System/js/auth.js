document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('login-form');
    const userInfo = document.getElementById('user-info');
    const usernameSpan = document.getElementById('username');
    const logoutBtn = document.getElementById('logout-btn');
    
    // Check if user is already logged in
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (currentUser) {
        showDashboard(currentUser);
    }
    
    // Login form submission
    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const gate = document.getElementById('gate').value;
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('password').value;
        
        // This will now make an actual API call to the server
        authenticateUser(gate, username, password);
    });
    
    // Logout functionality
    logoutBtn.addEventListener('click', function() {
        localStorage.removeItem('currentUser');
        window.location.reload();
    });
});

// MOVE showDashboard FUNCTION OUTSIDE THE DOMContentLoaded EVENT
function showDashboard(user) {
    console.log("Showing dashboard for user:", user);
    
    // Hide all sections first
    const sections = [
        'login-section',
        'visitor-form-section', 
        'dashboard-section',
        'admin-section',
        'otp-section',
        'badge-section'
    ];
    
    sections.forEach(section => {
        const element = document.getElementById(section);
        if (element) {
            element.classList.add('hidden');
        }
    });
    
    // Show user info
    const userInfo = document.getElementById('user-info');
    const usernameSpan = document.getElementById('username');
    
    if (userInfo) userInfo.classList.remove('hidden');
    if (usernameSpan) usernameSpan.textContent = `${user.username} (${user.role})`;
    
    // Show the appropriate dashboard based on user role
    if (user.role === 'security') {
        const visitorSection = document.getElementById('visitor-form-section');
        if (visitorSection) {
            visitorSection.classList.remove('hidden');
            if (typeof initVisitorSystem === 'function') {
                initVisitorSystem();
            }
        }
    } else if (user.role === 'reception') {
        const dashboardSection = document.getElementById('dashboard-section');
        if (dashboardSection) {
            dashboardSection.classList.remove('hidden');
            if (typeof initDashboard === 'function') {
                initDashboard();
            }
        }
    } else if (user.role === 'admin') {
        const adminSection = document.getElementById('admin-section');
        if (adminSection) {
            adminSection.classList.remove('hidden');
            console.log("Admin section revealed");
            
            // Initialize admin dashboard with a slight delay
            setTimeout(() => {
                if (typeof initAdminDashboard === 'function') {
                    console.log("Initializing admin dashboard");
                    initAdminDashboard();
                } else {
                    console.error('initAdminDashboard function not found');
                }
            }, 100);
        } else {
            console.error('Admin section element not found');
        }
    }
}

// MOVE authenticateUser FUNCTION OUTSIDE TOO
function authenticateUser(gate, username, password) {
    // Show loading state
    const loginBtn = document.querySelector('#login-form button[type="submit"]');
    const originalText = loginBtn.textContent;
    loginBtn.textContent = 'Logging in...';
    loginBtn.disabled = true;
    
    console.log("Attempting login with:", {gate, username, password});
    
    // Call API to authenticate - ACTUAL API CALL, NOT SIMULATION
    fetch('http://localhost:3001/api/auth/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ gate, username, password })
    })
    .then(response => {
        console.log("Login response status:", response.status);
        return response.json();
    })
    .then(data => {
        console.log("Login response data:", data);
        if (data.success) {
            const user = data.user;
            localStorage.setItem('currentUser', JSON.stringify(user));
            showDashboard(user);
        } else {
            alert('Login failed: ' + data.message);
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Login failed. Please check if the server is running.');
    })
    .finally(() => {
        loginBtn.textContent = originalText;
        loginBtn.disabled = false;
    });
}