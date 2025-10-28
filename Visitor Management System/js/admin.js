let currentPage = 1;
const itemsPerPage = 10;

// Date formatting function
function formatDateForDisplay(dateString) {
    if (!dateString) return 'N/A';
    
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return 'N/A';
        
        // Indian format: DD/MM/YYYY HH:MM:SS
        return date.toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
    } catch (error) {
        console.error('Error formatting date:', error);
        return 'N/A';
    }
}

function initAdminDashboard() {
    console.log("Initializing Admin Dashboard...");

    // Set up admin navigation
    const adminNavs = document.querySelectorAll('.admin-nav');
    adminNavs.forEach(nav => {
        nav.addEventListener('click', function (e) {
            e.preventDefault();

            // Remove active class from all nav items and sections
            document.querySelectorAll('.admin-nav').forEach(item => item.classList.remove('active'));
            document.querySelectorAll('.admin-section').forEach(section => section.classList.remove('active'));

            // Add active class to clicked nav item
            this.classList.add('active');

            // Show corresponding section
            const sectionName = this.getAttribute('data-section');
            const sectionId = `admin-${sectionName}`;
            const sectionElement = document.getElementById(sectionId);
            
            if (sectionElement) {
                sectionElement.classList.add('active');
                loadAdminSection(sectionName);
            }
        });
    });

    // Set up filter buttons
    const applyFiltersBtn = document.getElementById('admin-apply-filters');
    if (applyFiltersBtn) {
        applyFiltersBtn.addEventListener('click', loadVisitsData);
    }

    const generateReportBtn = document.getElementById('generate-report');
    if (generateReportBtn) {
        generateReportBtn.addEventListener('click', generateReport);
    }

    // Set up export button
    const exportVisitsBtn = document.getElementById('export-visits');
    if (exportVisitsBtn) {
        exportVisitsBtn.addEventListener('click', exportVisitsToCSV);
    }

    // Set up add buttons
    const addHostBtn = document.getElementById('add-host-btn');
    if (addHostBtn) {
        addHostBtn.addEventListener('click', showAddHostForm);
    }

    const addUserBtn = document.getElementById('add-user-btn');
    if (addUserBtn) {
        addUserBtn.addEventListener('click', showAddUserForm);
    }

    // Set up admin exit functionality
    const adminSearchExitBtn = document.getElementById('admin-search-exit');
    const adminScanExitBtn = document.getElementById('admin-scan-exit');
    
    if (adminSearchExitBtn) adminSearchExitBtn.addEventListener('click', adminSearchForExit);
    if (adminScanExitBtn) adminScanExitBtn.addEventListener('click', adminProcessExit);

    // Load initial data
    loadAdminDashboard();
}

function loadAdminSection(section) {
    console.log(`Loading admin section: ${section}`);
    
    switch (section) {
        case 'dashboard':
            loadAdminDashboard();
            break;
        case 'visits':
            loadVisitsData();
            break;
        case 'hosts':
            loadHostsData();
            break;
        case 'users':
            loadUsersData();
            break;
        case 'reports':
            generateReport();
            break;
        case 'exit':
            initAdminExit();
            break;
    }
}

function initAdminExit() {
    const exitResults = document.getElementById('admin-exit-results');
    const exitSearchInput = document.getElementById('admin-exit-search-input');
    const qrScannerInput = document.getElementById('admin-qr-scanner-input');
    
    if (exitResults) exitResults.innerHTML = '';
    if (exitSearchInput) exitSearchInput.value = '';
    if (qrScannerInput) qrScannerInput.value = '';
}

function loadAdminDashboard() {
    // Load stats
    fetch('http://localhost:3001/api/visitors/stats')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                document.getElementById('admin-today-count').textContent = data.stats.todayTotal || 0;
                document.getElementById('admin-current-count').textContent = data.stats.currentIn || 0;
            }
        })
        .catch(error => {
            console.error('Error loading stats:', error);
        });

    // Load hosts count
    fetch('http://localhost:3001/api/admin/hosts')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                document.getElementById('admin-hosts-count').textContent = data.hosts.length || 0;
            }
        })
        .catch(error => {
            console.error('Error loading hosts count:', error);
        });

    // Load users count
    fetch('http://localhost:3001/api/admin/users')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                document.getElementById('admin-users-count').textContent = data.users.length || 0;
            }
        })
        .catch(error => {
            console.error('Error loading users count:', error);
        });

    // Load recent visits
    fetch('http://localhost:3001/api/visitors/today-visits')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                populateRecentVisitsTable(data.visits);
            }
        })
        .catch(error => {
            console.error('Error loading recent visits:', error);
        });
}

function loadVisitsData() {
    const dateFilter = document.getElementById('visit-date-filter')?.value || '';
    const gateFilter = document.getElementById('visit-gate-filter')?.value || '';
    const statusFilter = document.getElementById('visit-status-filter')?.value || '';
    const searchTerm = document.getElementById('admin-visits-search')?.value || '';

    let url = 'http://localhost:3001/api/admin/reports?';
    if (dateFilter) url += `startDate=${dateFilter}&endDate=${dateFilter}&`;
    if (gateFilter) url += `gate=${gateFilter}&`;
    if (statusFilter) url += `status=${statusFilter}&`;
    if (searchTerm) url += `search=${encodeURIComponent(searchTerm)}&`;

    fetch(url)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                populateVisitsTable(data.visits);
                setupPagination(data.visits.length);
            }
        })
        .catch(error => {
            console.error('Error loading visits:', error);
        });
}

function loadHostsData() {
    fetch('http://localhost:3001/api/admin/hosts')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                populateHostsTable(data.hosts);
            }
        })
        .catch(error => {
            console.error('Error loading hosts:', error);
        });
}

function loadUsersData() {
    fetch('http://localhost:3001/api/admin/users')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                populateUsersTable(data.users);
            } else {
                console.error('Error loading users:', data.message);
            }
        })
        .catch(error => {
            console.error('Error loading users:', error);
        });
}

function populateRecentVisitsTable(visits) {
    const tbody = document.querySelector('#admin-recent-visits-table tbody');
    if (!tbody) return;

    tbody.innerHTML = '';
    const recentVisits = visits.slice(0, 5);

    if (recentVisits.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No recent visits found</td></tr>';
        return;
    }

    recentVisits.forEach(visit => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${visit.visitor_name || 'N/A'}</td>
            <td>${visit.organization || 'N/A'}</td>
            <td>${visit.host_name || 'N/A'}</td>
            <td>${visit.time_in ? formatDateForDisplay(visit.time_in) : 'N/A'}</td>
            <td>${visit.time_out ? formatDateForDisplay(visit.time_out) : 'N/A'}</td>
            <td>${visit.time_out ? 'OUT' : 'IN'}</td>
        `;
        tbody.appendChild(row);
    });
}

function populateVisitsTable(visits) {
    const tbody = document.querySelector('#admin-all-visits-table tbody');
    if (!tbody) return;

    tbody.innerHTML = '';
    const paginatedVisits = visits.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    if (paginatedVisits.length === 0) {
        tbody.innerHTML = '<tr><td colspan="11" style="text-align: center;">No visits found</td></tr>';
        return;
    }

    paginatedVisits.forEach(visit => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${visit.visit_id || 'N/A'}</td>
            <td>${visit.visitor_name || 'N/A'}</td>
            <td>${visit.mobile || 'N/A'}</td>
            <td>${visit.organization || 'N/A'}</td>
            <td>${visit.host_name || 'N/A'}</td>
            <td>${visit.purpose || 'N/A'}</td>
            <td>${visit.gate || 'N/A'}</td>
            <td>${visit.time_in ? formatDateForDisplay(visit.time_in) : 'N/A'}</td>
            <td>${visit.time_out ? formatDateForDisplay(visit.time_out) : 'N/A'}</td>
            <td>${visit.time_out ? 'OUT' : 'IN'}</td>
            <td>
                <button class="action-btn btn-delete" data-visit-id="${visit.visit_id}">Delete</button>
            </td>
        `;
        tbody.appendChild(row);
    });

    // Add event listeners to delete buttons
    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', function() {
            const visitId = this.getAttribute('data-visit-id');
            deleteVisit(visitId);
        });
    });
}

function populateHostsTable(hosts) {
    const tbody = document.querySelector('#hosts-table tbody');
    if (!tbody) return;

    tbody.innerHTML = '';
    
    if (hosts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No hosts found</td></tr>';
        return;
    }

    hosts.forEach(host => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${host.name}</td>
            <td>${host.department}</td>
            <td>${host.email || 'N/A'}</td>
            <td>${host.phone || 'N/A'}</td>
            <td>
                <button class="action-btn btn-edit" data-id="${host.id}">Edit</button>
                <button class="action-btn btn-delete" data-id="${host.id}">Delete</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function populateUsersTable(users) {
    const tbody = document.querySelector('#users-table tbody');
    if (!tbody) return;

    tbody.innerHTML = '';
    
    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No users found</td></tr>';
        return;
    }

    users.forEach(user => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${user.username}</td>
            <td>${user.role}</td>
            <td>${user.gate || 'N/A'}</td>
            <td>${new Date(user.created_at).toLocaleDateString()}</td>
            <td>
                <button class="action-btn btn-edit" data-user-id="${user.id}" data-username="${user.username}" data-role="${user.role}" data-gate="${user.gate || ''}">Edit</button>
                ${user.id !== 1 ? `<button class="action-btn btn-delete" data-user-id="${user.id}">Delete</button>` : ''}
            </td>
        `;
        tbody.appendChild(row);
    });

    // Add event listeners
    document.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', function() {
            const userId = this.getAttribute('data-user-id');
            const username = this.getAttribute('data-username');
            const role = this.getAttribute('data-role');
            const gate = this.getAttribute('data-gate');
            showEditUserForm(userId, username, role, gate);
        });
    });

    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', function() {
            const userId = this.getAttribute('data-user-id');
            deleteUser(userId);
        });
    });
}

function showAddUserForm() {
    const formHtml = `
        <div class="modal" id="user-modal">
            <div class="modal-content">
                <h3>Add New User</h3>
                <form id="user-form">
                    <div class="form-group">
                        <label for="user-username">Username</label>
                        <input type="text" id="user-username" required>
                    </div>
                    <div class="form-group">
                        <label for="user-password">Password</label>
                        <input type="password" id="user-password" required>
                    </div>
                    <div class="form-group">
                        <label for="user-role">Role</label>
                        <select id="user-role" required>
                            <option value="">Select Role</option>
                            <option value="admin">Admin</option>
                            <option value="security">Security</option>
                            <option value="reception">Reception</option>
                        </select>
                    </div>
                    <div class="form-group hidden">
                        <label for="user-gate">Gate (for security only)</label>
                        <select id="user-gate">
                            <option value="">Select Gate</option>
                            <option value="Gate A">Gate A</option>
                            <option value="Gate B">Gate B</option>
                            <option value="Gate C">Gate C</option>
                            <option value="Gate D">Gate D</option>
                        </select>
                    </div>
                    <div class="form-actions">
                        <button type="button" id="cancel-user">Cancel</button>
                        <button type="submit">Save User</button>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', formHtml);
    
    // Add event listeners
    document.getElementById('user-form').addEventListener('submit', saveUser);
    document.getElementById('cancel-user').addEventListener('click', () => {
        document.getElementById('user-modal').remove();
    });

    // Show/hide gate field based on role
    document.getElementById('user-role').addEventListener('change', function() {
        const gateField = document.getElementById('user-gate').parentElement;
        if (this.value === 'security') {
            gateField.classList.remove('hidden');
        } else {
            gateField.classList.add('hidden');
        }
    });
}

function showEditUserForm(userId, username, role, gate) {
    const formHtml = `
        <div class="modal" id="user-modal">
            <div class="modal-content">
                <h3>Edit User</h3>
                <form id="user-form">
                    <input type="hidden" id="user-id" value="${userId}">
                    <div class="form-group">
                        <label for="user-username">Username</label>
                        <input type="text" id="user-username" value="${username}" required>
                    </div>
                    <div class="form-group">
                        <label for="user-password">Password (leave blank to keep current)</label>
                        <input type="password" id="user-password">
                    </div>
                    <div class="form-group">
                        <label for="user-role">Role</label>
                        <select id="user-role" required>
                            <option value="">Select Role</option>
                            <option value="admin" ${role === 'admin' ? 'selected' : ''}>Admin</option>
                            <option value="security" ${role === 'security' ? 'selected' : ''}>Security</option>
                            <option value="reception" ${role === 'reception' ? 'selected' : ''}>Reception</option>
                        </select>
                    </div>
                    <div class="form-group ${role !== 'security' ? 'hidden' : ''}">
                        <label for="user-gate">Gate (for security only)</label>
                        <select id="user-gate">
                            <option value="">Select Gate</option>
                            <option value="Gate A" ${gate === 'Gate A' ? 'selected' : ''}>Gate A</option>
                            <option value="Gate B" ${gate === 'Gate B' ? 'selected' : ''}>Gate B</option>
                            <option value="Gate C" ${gate === 'Gate C' ? 'selected' : ''}>Gate C</option>
                        </select>
                    </div>
                    <div class="form-actions">
                        <button type="button" id="cancel-user">Cancel</button>
                        <button type="submit">Update User</button>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', formHtml);
    
    // Add event listeners
    document.getElementById('user-form').addEventListener('submit', saveUser);
    document.getElementById('cancel-user').addEventListener('click', () => {
        document.getElementById('user-modal').remove();
    });

    // Show/hide gate field based on role
    document.getElementById('user-role').addEventListener('change', function() {
        const gateField = document.getElementById('user-gate').parentElement;
        if (this.value === 'security') {
            gateField.classList.remove('hidden');
        } else {
            gateField.classList.add('hidden');
        }
    });
}

function saveUser(e) {
    e.preventDefault();
    
    const userId = document.getElementById('user-id')?.value;
    const username = document.getElementById('user-username').value;
    const password = document.getElementById('user-password').value;
    const role = document.getElementById('user-role').value;
    const gate = document.getElementById('user-gate').value;
    
    const userData = {
        username,
        password: password || undefined, // Send undefined if password is empty
        role,
        gate: role === 'security' ? gate : null
    };
    
    const url = userId ? `http://localhost:3001/api/admin/users/${userId}` : 'http://localhost:3001/api/admin/users';
    const method = userId ? 'PUT' : 'POST';
    
    fetch(url, {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(userData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert(userId ? 'User updated successfully!' : 'User created successfully!');
            document.getElementById('user-modal').remove();
            loadUsersData();
        } else {
            alert('Error: ' + data.message);
        }
    })
    .catch(error => {
        console.error('Error saving user:', error);
        alert('Error saving user. Please try again.');
    });
}

function deleteUser(userId) {
    if (!userId) return;
    
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
        return;
    }
    
    fetch(`http://localhost:3001/api/admin/users/${userId}`, {
        method: 'DELETE'
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert('User deleted successfully!');
            loadUsersData();
        } else {
            alert('Error: ' + data.message);
        }
    })
    .catch(error => {
        console.error('Error deleting user:', error);
        alert('Error deleting user. Please try again.');
    });
}

function deleteVisit(visitId) {
    if (!visitId) return;
    
    if (!confirm('Are you sure you want to delete this visit?')) {
        return;
    }
    
    fetch(`http://localhost:3001/api/visitors/visit/${visitId}`, {
        method: 'DELETE'
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert('Visit deleted successfully!');
            loadVisitsData();
        } else {
            alert('Error: ' + data.message);
        }
    })
    .catch(error => {
        console.error('Error deleting visit:', error);
        alert('Error deleting visit. Please try again.');
    });
}

// ===== MISSING FUNCTIONS =====
// These functions were missing from your truncated file:

function setupPagination(totalItems) {
    const pagination = document.getElementById('visits-pagination');
    if (!pagination) return;

    pagination.innerHTML = '';
    const totalPages = Math.ceil(totalItems / itemsPerPage);

    for (let i = 1; i <= totalPages; i++) {
        const button = document.createElement('button');
        button.textContent = i;
        if (i === currentPage) button.classList.add('active');
        button.addEventListener('click', () => {
            currentPage = i;
            loadVisitsData();
        });
        pagination.appendChild(button);
    }
}

function generateReport() {
    const startDate = document.getElementById('report-start-date').value;
    const endDate = document.getElementById('report-end-date').value;
    const gate = document.getElementById('report-gate').value;

    let url = 'http://localhost:3001/api/admin/reports?';
    if (startDate) url += `startDate=${startDate}&`;
    if (endDate) url += `endDate=${endDate}&`;
    if (gate) url += `gate=${gate}&`;

    fetch(url)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                populateReportTable(data.visits);
            }
        })
        .catch(error => {
            console.error('Error generating report:', error);
        });
}

function populateReportTable(visits) {
    const tbody = document.querySelector('#report-table tbody');
    if (!tbody) return;

    tbody.innerHTML = '';
    
    if (visits.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No data found</td></tr>';
        return;
    }

    // Group visits by date
    const visitsByDate = {};
    visits.forEach(visit => {
        const date = new Date(visit.time_in).toLocaleDateString();
        if (!visitsByDate[date]) visitsByDate[date] = [];
        visitsByDate[date].push(visit);
    });

    // Calculate statistics for each date
    Object.keys(visitsByDate).forEach(date => {
        const dateVisits = visitsByDate[date];
        const totalVisitors = dateVisits.length;
        const currentVisitors = dateVisits.filter(v => !v.time_out).length;

        // Calculate average visit duration
        const durations = dateVisits
            .filter(v => v.time_out)
            .map(v => (new Date(v.time_out) - new Date(v.time_in)) / (1000 * 60));
        const avgDuration = durations.length ? 
            (durations.reduce((a, b) => a + b, 0) / durations.length).toFixed(2) + ' min' : 'N/A';

        // Find most frequent host
        const hostCounts = {};
        dateVisits.forEach(visit => {
            hostCounts[visit.host_name] = (hostCounts[visit.host_name] || 0) + 1;
        });
        const mostFrequentHost = Object.keys(hostCounts).length ? 
            Object.keys(hostCounts).reduce((a, b) => hostCounts[a] > hostCounts[b] ? a : b) : 'N/A';

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${date}</td>
            <td>${totalVisitors}</td>
            <td>${currentVisitors}</td>
            <td>${avgDuration}</td>
            <td>${mostFrequentHost}</td>
        `;
        tbody.appendChild(row);
    });
}

function showAddHostForm() {
    const formHtml = `
        <div class="modal" id="host-modal">
            <div class="modal-content">
                <h3>Add New Host</h3>
                <form id="host-form">
                    <div class="form-group">
                        <label for="host-name">Name</label>
                        <input type="text" id="host-name" required>
                    </div>
                    <div class="form-group">
                        <label for="host-department">Department</label>
                        <input type="text" id="host-department" required>
                    </div>
                    <div class="form-group">
                        <label for="host-email">Email</label>
                        <input type="email" id="host-email">
                    </div>
                    <div class="form-group">
                        <label for="host-phone">Phone</label>
                        <input type="tel" id="host-phone">
                    </div>
                    <div class="form-actions">
                        <button type="button" id="cancel-host">Cancel</button>
                        <button type="submit">Save Host</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', formHtml);

    document.getElementById('host-form').addEventListener('submit', saveHost);
    document.getElementById('cancel-host').addEventListener('click', () => {
        document.getElementById('host-modal').remove();
    });
}

function saveHost(e) {
    e.preventDefault();

    const hostData = {
        name: document.getElementById('host-name').value,
        department: document.getElementById('host-department').value,
        email: document.getElementById('host-email').value,
        phone: document.getElementById('host-phone').value
    };

    fetch('http://localhost:3001/api/admin/hosts', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(hostData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert('Host added successfully!');
            document.getElementById('host-modal').remove();
            loadHostsData();
        } else {
            alert('Error: ' + data.message);
        }
    })
    .catch(error => {
        console.error('Error adding host:', error);
        alert('Error adding host. Please try again.');
    });
}

function editHost(hostId) {
    alert('Edit Host functionality would be implemented for host ID: ' + hostId);
}

function deleteHost(hostId) {
    if (confirm('Are you sure you want to delete this host?')) {
        alert('Delete Host functionality would be implemented for host ID: ' + hostId);
    }
}

function exportToCSV(type) {
    alert(`Export ${type} to CSV functionality would be implemented here`);
}

function exportVisitsToCSV() {
    const exportVisitsBtn = document.getElementById('export-visits');
    if (!exportVisitsBtn) return;

    const originalText = exportVisitsBtn.textContent;
    exportVisitsBtn.textContent = 'Exporting...';
    exportVisitsBtn.disabled = true;

    const dateFilter = document.getElementById('visit-date-filter')?.value || '';
    const gateFilter = document.getElementById('visit-gate-filter')?.value || '';
    const statusFilter = document.getElementById('visit-status-filter')?.value || '';
    const searchTerm = document.getElementById('admin-visits-search')?.value || '';

    let url = 'http://localhost:3001/api/admin/reports?';
    if (dateFilter) url += `startDate=${dateFilter}&endDate=${dateFilter}&`;
    if (gateFilter) url += `gate=${gateFilter}&`;
    if (statusFilter) url += `status=${statusFilter}&`;
    if (searchTerm) url += `search=${encodeURIComponent(searchTerm)}&`;

    fetch(url)
    .then(response => response.json())
    .then(data => {
        if (data.success && data.visits.length > 0) {
            const csvData = convertToCSV(data.visits);
            downloadCSV(csvData, `visits_export_${new Date().toISOString().split('T')[0]}.csv`);
        } else {
            alert('No data available to export');
        }
    })
    .catch(error => {
        console.error('Error exporting visits:', error);
        alert('Error exporting data. Please try again.');
    })
    .finally(() => {
        exportVisitsBtn.textContent = originalText;
        exportVisitsBtn.disabled = false;
    });
}

function convertToCSV(visits) {
    const headers = ['Visit ID', 'Name', 'Mobile', 'Organization', 'Host', 'Purpose', 'Gate', 'Time In', 'Time Out', 'Status'];
    let csvContent = headers.join(',') + '\n';

    visits.forEach(visit => {
        const row = [
            `"${visit.visit_id || ''}"`,
            `"${visit.visitor_name || ''}"`,
            `"${visit.mobile || ''}"`,
            `"${visit.organization || ''}"`,
            `"${visit.host_name || ''}"`,
            `"${visit.purpose || ''}"`,
            `"${visit.gate || ''}"`,
            `"${visit.time_in ? new Date(visit.time_in).toLocaleString() : ''}"`,
            `"${visit.time_out ? new Date(visit.time_out).toLocaleString() : ''}"`,
            `"${visit.time_out ? 'OUT' : 'IN'}"`
        ];
        csvContent += row.join(',') + '\n';
    });

    return csvContent;
}

function downloadCSV(csvData, filename) {
    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    setTimeout(() => URL.revokeObjectURL(url), 100);
}

function adminSearchForExit() {
    const searchTerm = document.getElementById('admin-exit-search-input').value.trim();
    if (!searchTerm) {
        alert('Please enter a search term');
        return;
    }

    const searchBtn = document.getElementById('admin-search-exit');
    const originalText = searchBtn.textContent;
    searchBtn.textContent = 'Searching...';
    searchBtn.disabled = true;

    fetch(`http://localhost:3001/api/visitors/search?query=${encodeURIComponent(searchTerm)}`)
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            adminDisplayExitResults(data.results);
        } else {
            alert('Search failed: ' + data.message);
        }
    })
    .catch(error => {
        console.error('Error searching:', error);
        alert('Search failed. Please try again.');
    })
    .finally(() => {
        searchBtn.textContent = originalText;
        searchBtn.disabled = false;
    });
}

function adminProcessExit() {
    const qrValue = document.getElementById('admin-qr-scanner-input').value.trim();
    if (!qrValue) {
        alert('Please scan a QR code or enter a Visit ID');
        return;
    }

    if (qrValue.startsWith('VIS')) {
        adminMarkExit(qrValue);
    } else {
        document.getElementById('admin-exit-search-input').value = qrValue;
        adminSearchForExit();
    }
}

function adminDisplayExitResults(results) {
    const resultsContainer = document.getElementById('admin-exit-results');
    resultsContainer.innerHTML = '';

    if (results.length === 0) {
        resultsContainer.innerHTML = '<div class="no-results">No active visitors found</div>';
        return;
    }

    results.forEach(visitor => {
        const resultDiv = document.createElement('div');
        resultDiv.className = 'exit-result';
        resultDiv.innerHTML = `
            <div class="exit-result-info">
                <h4>${visitor.visitor_name || 'N/A'}</h4>
                <p><strong>Mobile:</strong> ${visitor.mobile || 'N/A'}</p>
                <p><strong>Host:</strong> ${visitor.host_name || 'N/A'}</p>
                <p><strong>Time In:</strong> ${visitor.time_in ? new Date(visitor.time_in).toLocaleString() : 'N/A'}</p>
                <p><strong>Visit ID:</strong> ${visitor.visit_id || 'N/A'}</p>
            </div>
            <button class="btn-mark-exit" data-visit-id="${visitor.visit_id}">Mark Exit</button>
        `;
        resultsContainer.appendChild(resultDiv);
    });

    document.querySelectorAll('.btn-mark-exit').forEach(btn => {
        btn.addEventListener('click', function() {
            const visitId = this.getAttribute('data-visit-id');
            adminMarkExit(visitId);
        });
    });
}

function adminMarkExit(visitId) {
    if (!visitId) return;
    
    if (!confirm('Are you sure you want to mark this visitor as exited?')) {
        return;
    }

    fetch('http://localhost:3001/api/visitors/mark-exit', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ visitId })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert(`Exit recorded successfully for visit ${visitId}`);
            document.getElementById('admin-exit-search-input').value = '';
            document.getElementById('admin-qr-scanner-input').value = '';
            document.getElementById('admin-exit-results').innerHTML = '';
            loadAdminDashboard();
            loadVisitsData();
        } else {
            alert('Error marking exit: ' + data.message);
        }
    })
    .catch(error => {
        console.error('Error marking exit:', error);
        alert('Error marking exit. Please try again.');
    });
}

// Initialize admin dashboard when admin logs in
document.addEventListener('DOMContentLoaded', function () {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (currentUser && currentUser.role === 'admin') {
        initAdminDashboard();
    }
});