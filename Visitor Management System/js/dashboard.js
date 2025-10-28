// function initDashboard() {
//     // This would be called after authentication for security personnel
//     document.getElementById('dashboard-section').classList.remove('hidden');
    
//     // Set up tab functionality
//     const tabButtons = document.querySelectorAll('.tab-btn');
//     tabButtons.forEach(button => {
//         button.addEventListener('click', function() {
//             // Remove active class from all buttons and panes
//             tabButtons.forEach(btn => btn.classList.remove('active'));
//             document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
            
//             // Add active class to clicked button and corresponding pane
//             this.classList.add('active');
//             const tabName = this.getAttribute('data-tab');
//             document.getElementById(`${tabName}-tab`).classList.add('active');
            
//             // Load data for the selected tab
//             loadTabData(tabName);
//         });
//     });
    
//     // Set up exit functionality
//     document.getElementById('search-exit').addEventListener('click', searchForExit);
//     document.getElementById('scan-exit').addEventListener('click', processExit);
//     document.getElementById('exit-search').addEventListener('keypress', function(e) {
//         if (e.key === 'Enter') {
//             searchForExit();
//         }
//     });
//     document.getElementById('qr-scanner').addEventListener('keypress', function(e) {
//         if (e.key === 'Enter') {
//             processExit();
//         }
//     });
    
//     // Load initial data
//     loadDashboardStats();
//     loadTabData('in');
// }

function initDashboard() {
    // Check if dashboard section exists
    const dashboardSection = document.getElementById('dashboard-section');
    if (!dashboardSection) {
        console.error('Dashboard section not found');
        return;
    }
    
    dashboardSection.classList.remove('hidden');
    
    // Set up tab functionality only if elements exist
    const tabButtons = document.querySelectorAll('.tab-btn');
    if (tabButtons.length > 0) {
        tabButtons.forEach(button => {
            button.addEventListener('click', function() {
                // Remove active class from all buttons and panes
                tabButtons.forEach(btn => btn.classList.remove('active'));
                document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
                
                // Add active class to clicked button and corresponding pane
                this.classList.add('active');
                const tabName = this.getAttribute('data-tab');
                const tabPane = document.getElementById(`${tabName}-tab`);
                if (tabPane) {
                    tabPane.classList.add('active');
                }
                
                // Load data for the selected tab
                loadTabData(tabName);
            });
        });
    }
    
    // Set up exit functionality only if elements exist
    const searchExitBtn = document.getElementById('security-search-exit');
    const scanExitBtn = document.getElementById('security-scan-exit');
    
    if (searchExitBtn) {
        searchExitBtn.addEventListener('click', searchForExit);
    }
    
    if (scanExitBtn) {
        scanExitBtn.addEventListener('click', processExit);
    }
    
    // Add keyboard event listeners if elements exist
    const exitSearch = document.getElementById('security-exit-search');
    const qrScanner = document.getElementById('security-qr-scanner');
    
    if (exitSearch) {
        exitSearch.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                searchForExit();
            }
        });
    }
    
    if (qrScanner) {
        qrScanner.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                processExit();
            }
        });
    }
    
    // Load initial data
    loadDashboardStats();
    loadTabData('in');
}

function loadDashboardStats() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const gate = currentUser ? currentUser.gate : null;
    
    let url = 'http://localhost:3001/api/visitors/stats';
    if (gate) {
        url += `?gate=${encodeURIComponent(gate)}`;
    }
    
    fetch(url)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                document.getElementById('current-in-count').textContent = data.stats.currentIn || 0;
                document.getElementById('today-total-count').textContent = data.stats.todayTotal || 0;
                document.getElementById('exits-due-count').textContent = data.stats.exitsDue || 0;
            }
        })
        .catch(error => {
            console.error('Error loading stats:', error);
            document.getElementById('current-in-count').textContent = '0';
            document.getElementById('today-total-count').textContent = '0';
            document.getElementById('exits-due-count').textContent = '0';
        });
}

function loadTabData(tabName) {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const gate = currentUser ? currentUser.gate : null;
    
    let url = 'http://localhost:3001/api/visitors/today-visits';
    let params = {};
    
    if (gate) {
        params.gate = gate;
    }
    
    if (tabName === 'in') {
        params.status = 'in';
    } else if (tabName === 'out') {
        params.status = 'out';
    }
    
    // Add parameters to URL
    const queryString = Object.keys(params).map(key => 
        `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`
    ).join('&');
    
    if (queryString) {
        url += `?${queryString}`;
    }
    
    fetch(url)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                populateTabTable(tabName, data.visits);
            } else {
                console.error('Error loading tab data:', data.message);
                showEmptyTable(tabName);
            }
        })
        .catch(error => {
            console.error('Error loading tab data:', error);
            showEmptyTable(tabName);
        });
}

function populateTabTable(tabName, visits) {
    let tableBody;
    
    if (tabName === 'in') {
        tableBody = document.querySelector('#in-visits-table tbody');
    } else if (tabName === 'out') {
        tableBody = document.querySelector('#out-visits-table tbody');
    } else if (tabName === 'all') {
        tableBody = document.querySelector('#all-visits-table tbody');
    }
    
    if (!tableBody) return;
    
    tableBody.innerHTML = '';
    
    if (visits.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="${tabName === 'out' ? '4' : '5'}" style="text-align: center;">No visits found</td>`;
        tableBody.appendChild(row);
        return;
    }
    
    visits.forEach(visit => {
        const row = document.createElement('tr');
        
        if (tabName === 'in') {
            row.innerHTML = `
                <td>${visit.visitor_name || 'N/A'}</td>
                <td>${visit.host_name || 'N/A'}</td>
                <td>${visit.time_in ? new Date(visit.time_in).toLocaleString() : 'N/A'}</td>
                <td>
                    <button class="action-btn" data-action="view" data-visit-id="${visit.visit_id}">View</button>
                    <button class="action-btn" data-action="exit" data-visit-id="${visit.visit_id}">Mark Exit</button>
                </td>
            `;
        } else if (tabName === 'out') {
            row.innerHTML = `
                <td>${visit.visitor_name || 'N/A'}</td>
                <td>${visit.host_name || 'N/A'}</td>
                <td>${visit.time_in ? new Date(visit.time_in).toLocaleString() : 'N/A'}</td>
                <td>${visit.time_out ? new Date(visit.time_out).toLocaleString() : 'N/A'}</td>
            `;
        } else if (tabName === 'all') {
            row.innerHTML = `
                <td>${visit.visitor_name || 'N/A'}</td>
                <td>${visit.host_name || 'N/A'}</td>
                <td>${visit.time_in ? new Date(visit.time_in).toLocaleString() : 'N/A'}</td>
                <td>${visit.time_out ? new Date(visit.time_out).toLocaleString() : 'N/A'}</td>
                <td>${visit.time_out ? 'OUT' : 'IN'}</td>
            `;
        }
        
        tableBody.appendChild(row);
    });
    
    // Add event listeners to exit buttons in the IN tab
    if (tabName === 'in') {
        document.querySelectorAll('[data-action="exit"]').forEach(btn => {
            btn.addEventListener('click', function() {
                const visitId = this.getAttribute('data-visit-id');
                markExit(visitId);
            });
        });
        
        // Add event listeners to view buttons
        document.querySelectorAll('[data-action="view"]').forEach(btn => {
            btn.addEventListener('click', function() {
                const visitId = this.getAttribute('data-visit-id');
                viewVisitDetails(visitId);
            });
        });
    }
}

function showEmptyTable(tabName) {
    let tableBody;
    let colSpan;
    
    if (tabName === 'in') {
        tableBody = document.querySelector('#in-visits-table tbody');
        colSpan = 4;
    } else if (tabName === 'out') {
        tableBody = document.querySelector('#out-visits-table tbody');
        colSpan = 4;
    } else if (tabName === 'all') {
        tableBody = document.querySelector('#all-visits-table tbody');
        colSpan = 5;
    }
    
    if (tableBody) {
        tableBody.innerHTML = `<tr><td colspan="${colSpan}" style="text-align: center;">Error loading data</td></tr>`;
    }
}

// function searchForExit() {
//     const searchTerm = document.getElementById('exit-search').value.trim();
function searchForExit() {
    const searchInput = document.getElementById('security-exit-search');
    if (!searchInput) return;
    
    const searchTerm = searchInput.value.trim();
    
    if (!searchTerm) {
        alert('Please enter a search term');
        return;
    }
    
    // Show loading state
    const searchBtn = document.getElementById('search-exit');
    const originalText = searchBtn.textContent;
    searchBtn.textContent = 'Searching...';
    searchBtn.disabled = true;
    
    // Call API to search for active visits
    fetch(`http://localhost:3001/api/visitors/search?query=${encodeURIComponent(searchTerm)}`)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                displayExitResults(data.results);
            } else {
                alert('Search failed: ' + data.message);
                document.getElementById('exit-results').innerHTML = '<div class="no-results">No results found</div>';
            }
        })
        .catch(error => {
            console.error('Error searching:', error);
            alert('Search failed. Please try again.');
            document.getElementById('exit-results').innerHTML = '<div class="no-results">Error searching</div>';
        })
        .finally(() => {
            searchBtn.textContent = originalText;
            searchBtn.disabled = false;
        });
}

function processExit() {
    const qrInput = document.getElementById('security-qr-scanner');
    if (!qrInput) return;
    
    const qrValue = qrInput.value.trim();
    
    if (!qrValue) {
        alert('Please scan a QR code or enter a Visit ID');
        return;
    }
    
    // Check if it's a visit ID (starts with VIS)
    if (qrValue.startsWith('VIS')) {
        markExit(qrValue);
    } else {
        // Assume it's a search term
        document.getElementById('exit-search').value = qrValue;
        searchForExit();
    }
}

function displayExitResults(results) {
    const resultsContainer = document.getElementById('exit-results');
    resultsContainer.innerHTML = '';
    
    if (results.length === 0) {
        resultsContainer.innerHTML = '<div class="no-results">No active visitors found matching your search.</div>';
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
    
    // Add event listeners to exit buttons
    document.querySelectorAll('.btn-mark-exit').forEach(btn => {
        btn.addEventListener('click', function() {
            const visitId = this.getAttribute('data-visit-id');
            markExit(visitId);
        });
    });
}

function markExit(visitId) {
    if (!visitId) {
        alert('No Visit ID provided');
        return;
    }
    
    // Show confirmation
    if (!confirm('Are you sure you want to mark this visitor as exited?')) {
        return;
    }
    
    // Call API to mark exit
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
            
            // Clear search fields and results
            document.getElementById('exit-search').value = '';
            document.getElementById('qr-scanner').value = '';
            document.getElementById('exit-results').innerHTML = '';
            
            // Refresh dashboard
            loadDashboardStats();
            loadTabData('in');
        } else {
            alert('Error marking exit: ' + data.message);
        }
    })
    .catch(error => {
        console.error('Error marking exit:', error);
        alert('Error marking exit. Please try again.');
    });
}

function viewVisitDetails(visitId) {
    // This would show detailed view of the visit
    alert(`View details for visit: ${visitId}\nThis would open a detailed view modal.`);
}

// Initialize dashboard when security logs in
document.addEventListener('DOMContentLoaded', function() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (currentUser && currentUser.role === 'security') {
        initDashboard();
    }
});