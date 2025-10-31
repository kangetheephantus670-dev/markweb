document.addEventListener('DOMContentLoaded', function() {
    // Dashboard State
    let dashboardState = {
        currentPage: 1,
        itemsPerPage: 10,
        totalUsers: 0,
        totalPages: 1,
        currentSort: { field: 'registrationDate', direction: 'desc' },
        currentFilter: 'all',
        searchQuery: '',
        sessionTimer: null,
        sessionTimeout: null
    };

    // DOM Elements
    const elements = {
        // Stats
        totalUsers: document.getElementById('totalUsers'),
        totalRegistrations: document.getElementById('totalRegistrations'),
        activeToday: document.getElementById('activeToday'),
        failedAttempts: document.getElementById('failedAttempts'),
        
        // Table
        usersTableBody: document.getElementById('usersTableBody'),
        tableCount: document.getElementById('tableCount'),
        currentPage: document.getElementById('currentPage'),
        totalPages: document.getElementById('totalPages'),
        
        // Controls
        searchInput: document.getElementById('searchInput'),
        searchBtn: document.getElementById('searchBtn'),
        filterStatus: document.getElementById('filterStatus'),
        sortBy: document.getElementById('sortBy'),
        clearFilters: document.getElementById('clearFilters'),
        
        // Pagination
        prevPage: document.getElementById('prevPage'),
        nextPage: document.getElementById('nextPage'),
        
        // Actions
        refreshBtn: document.getElementById('refreshBtn'),
        exportBtn: document.getElementById('exportBtn'),
        logoutBtn: document.getElementById('logoutBtn'),
        
        // Modals
        userModal: document.getElementById('userModal'),
        sessionModal: document.getElementById('sessionModal'),
        
        // Logs
        securityLogs: document.getElementById('securityLogs'),
        clearLogs: document.getElementById('clearLogs'),
        
        // Session
        sessionTimer: document.getElementById('sessionTimer'),
        lastUpdate: document.getElementById('lastUpdate')
    };

    // Initialize Dashboard
    initDashboard();

    function initDashboard() {
        checkAuthentication();
        setupEventListeners();
        loadDashboardData();
        startSessionTimer();
        updateLastUpdateTime();
    }

    function checkAuthentication() {
        const session = localStorage.getItem('manager_session');
        if (!session) {
            window.location.href = 'manager-login.html';
            return;
        }

        try {
            const sessionData = JSON.parse(session);
            const loginTime = new Date(sessionData.loginTime);
            const now = new Date();
            const hoursDiff = (now - loginTime) / (1000 * 60 * 60);
            
            if (hoursDiff > 2) {
                // Session expired
                localStorage.removeItem('manager_session');
                window.location.href = 'manager-login.html';
                return;
            }

            // Update manager name
            const managerName = document.getElementById('managerName');
            if (managerName) {
                managerName.textContent = sessionData.username;
            }
        } catch (error) {
            console.error('Session validation error:', error);
            window.location.href = 'manager-login.html';
        }
    }

    function setupEventListeners() {
        // Search and Filter
        elements.searchBtn.addEventListener('click', handleSearch);
        elements.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleSearch();
        });
        
        elements.filterStatus.addEventListener('change', handleFilterChange);
        elements.sortBy.addEventListener('change', handleSortChange);
        elements.clearFilters.addEventListener('click', clearFilters);

        // Pagination
        elements.prevPage.addEventListener('click', goToPreviousPage);
        elements.nextPage.addEventListener('click', goToNextPage);

        // Actions
        elements.refreshBtn.addEventListener('click', loadDashboardData);
        elements.exportBtn.addEventListener('click', exportData);
        elements.logoutBtn.addEventListener('click', logout);

        // Table sorting
        document.querySelectorAll('th[data-sort]').forEach(th => {
            th.addEventListener('click', () => handleTableSort(th.dataset.sort));
        });

        // Modals
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', closeModals);
        });

        elements.sessionModal.addEventListener('click', (e) => {
            if (e.target === elements.sessionModal) closeModals();
        });

        document.getElementById('extendSession').addEventListener('click', extendSession);
        document.getElementById('logoutNow').addEventListener('click', logout);

        // Logs
        elements.clearLogs.addEventListener('click', clearSecurityLogs);

        // Session management
        document.addEventListener('mousemove', resetSessionTimer);
        document.addEventListener('keypress', resetSessionTimer);
        document.addEventListener('click', resetSessionTimer);

        // Auto-refresh every 30 seconds
        setInterval(loadDashboardData, 30000);
    }

    function loadDashboardData() {
        updateStats();
        loadUsersTable();
        loadSecurityLogs();
        updateLastUpdateTime();
    }

    function updateStats() {
        const users = getAllUsers();
        const registrations = getAllRegistrations();
        const securityLogs = getSecurityLogs();
        
        // Total Users
        elements.totalUsers.textContent = users.length;
        
        // Total Registrations
        elements.totalRegistrations.textContent = registrations.length;
        
        // Active Today
        const today = new Date().toDateString();
        const activeToday = users.filter(user => {
            if (!user.lastLogin) return false;
            return new Date(user.lastLogin).toDateString() === today;
        }).length;
        elements.activeToday.textContent = activeToday;
        
        // Security Events (last 24 hours)
        const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const recentSecurityEvents = securityLogs.filter(log => 
            new Date(log.timestamp) > last24Hours
        ).length;
        elements.failedAttempts.textContent = recentSecurityEvents;
    }

    function loadUsersTable() {
        const users = getFilteredAndSortedUsers();
        const startIndex = (dashboardState.currentPage - 1) * dashboardState.itemsPerPage;
        const endIndex = startIndex + dashboardState.itemsPerPage;
        const paginatedUsers = users.slice(startIndex, endIndex);

        elements.usersTableBody.innerHTML = '';

        if (paginatedUsers.length === 0) {
            elements.usersTableBody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align: center; padding: 40px; color: #7f8c8d;">
                        No users found matching your criteria.
                    </td>
                </tr>
            `;
            return;
        }

        paginatedUsers.forEach(user => {
            const row = createUserTableRow(user);
            elements.usersTableBody.appendChild(row);
        });

        updatePagination(users.length);
    }

    function getFilteredAndSortedUsers() {
        let users = getAllUsers();
        const registrations = getAllRegistrations();

        // Combine user data with registration data
        users = users.map(user => {
            const userRegistrations = registrations.filter(reg => reg.email === user.email);
            const latestRegistration = userRegistrations[userRegistrations.length - 1];
            
            return {
                ...user,
                registrationData: latestRegistration,
                registrationDate: latestRegistration ? latestRegistration.timestamp : user.createdAt
            };
        });

        // Apply search filter
        if (dashboardState.searchQuery) {
            const query = dashboardState.searchQuery.toLowerCase();
            users = users.filter(user => 
                user.username.toLowerCase().includes(query) ||
                user.email.toLowerCase().includes(query) ||
                (user.registrationData && user.registrationData.phone && 
                 user.registrationData.phone.toLowerCase().includes(query))
            );
        }

        // Apply status filter
        if (dashboardState.currentFilter !== 'all') {
            users = users.filter(user => user.status === dashboardState.currentFilter);
        }

        // Apply sorting
        users.sort((a, b) => {
            let aValue, bValue;

            switch (dashboardState.currentSort.field) {
                case 'name':
                    aValue = a.username;
                    bValue = b.username;
                    break;
                case 'email':
                    aValue = a.email;
                    bValue = b.email;
                    break;
                case 'phone':
                    aValue = a.registrationData?.phone || '';
                    bValue = b.registrationData?.phone || '';
                    break;
                case 'gender':
                    aValue = a.registrationData?.gender || '';
                    bValue = b.registrationData?.gender || '';
                    break;
                case 'education':
                    aValue = a.registrationData?.educationLevel || '';
                    bValue = b.registrationData?.educationLevel || '';
                    break;
                case 'registrationDate':
                    aValue = new Date(a.registrationDate);
                    bValue = new Date(b.registrationDate);
                    break;
                case 'lastLogin':
                    aValue = new Date(a.lastLogin || a.createdAt);
                    bValue = new Date(b.lastLogin || b.createdAt);
                    break;
                default:
                    aValue = a.username;
                    bValue = b.username;
            }

            if (dashboardState.currentSort.direction === 'desc') {
                [aValue, bValue] = [bValue, aValue];
            }

            if (aValue < bValue) return -1;
            if (aValue > bValue) return 1;
            return 0;
        });

        return users;
    }

    function createUserTableRow(user) {
        const row = document.createElement('tr');
        const regData = user.registrationData || {};
        
        row.innerHTML = `
            <td>
                <strong>${escapeHtml(user.username)}</strong>
                ${user.status === 'active' ? '<span style="color: #27ae60; font-size: 0.8em;"> ●</span>' : 
                  '<span style="color: #e74c3c; font-size: 0.8em;"> ●</span>'}
            </td>
            <td>${escapeHtml(user.email)}</td>
            <td>${escapeHtml(regData.phone || 'N/A')}</td>
            <td>${escapeHtml(regData.gender || 'N/A')}</td>
            <td>${escapeHtml(regData.educationLevel || 'N/A')}</td>
            <td>${formatDate(user.registrationDate)}</td>
            <td>${user.lastLogin ? formatDate(user.lastLogin) : 'Never'}</td>
            <td>
                <button class="btn-action view" onclick="viewUserDetails('${user.email}')">
                    👁️ View
                </button>
            </td>
        `;

        return row;
    }

    function updatePagination(totalItems) {
        dashboardState.totalPages = Math.ceil(totalItems / dashboardState.itemsPerPage);
        
        elements.currentPage.textContent = dashboardState.currentPage;
        elements.totalPages.textContent = dashboardState.totalPages;
        elements.tableCount.textContent = totalItems;
        
        elements.prevPage.disabled = dashboardState.currentPage === 1;
        elements.nextPage.disabled = dashboardState.currentPage === dashboardState.totalPages;
    }

    function handleSearch() {
        dashboardState.searchQuery = elements.searchInput.value.trim();
        dashboardState.currentPage = 1;
        loadUsersTable();
    }

    function handleFilterChange() {
        dashboardState.currentFilter = elements.filterStatus.value;
        dashboardState.currentPage = 1;
        loadUsersTable();
    }

    function handleSortChange() {
        const sortValue = elements.sortBy.value;
        switch (sortValue) {
            case 'newest':
                dashboardState.currentSort = { field: 'registrationDate', direction: 'desc' };
                break;
            case 'oldest':
                dashboardState.currentSort = { field: 'registrationDate', direction: 'asc' };
                break;
            case 'name':
                dashboardState.currentSort = { field: 'name', direction: 'asc' };
                break;
        }
        loadUsersTable();
    }

    function handleTableSort(field) {
        if (dashboardState.currentSort.field === field) {
            dashboardState.currentSort.direction = 
                dashboardState.currentSort.direction === 'asc' ? 'desc' : 'asc';
        } else {
            dashboardState.currentSort = { field, direction: 'asc' };
        }
        
        // Update sort indicators
        document.querySelectorAll('th[data-sort]').forEach(th => {
            th.classList.remove('sort-asc', 'sort-desc');
            if (th.dataset.sort === field) {
                th.classList.add(`sort-${dashboardState.currentSort.direction}`);
            }
        });
        
        loadUsersTable();
    }

    function clearFilters() {
        elements.searchInput.value = '';
        elements.filterStatus.value = 'all';
        elements.sortBy.value = 'newest';
        
        dashboardState.searchQuery = '';
        dashboardState.currentFilter = 'all';
        dashboardState.currentSort = { field: 'registrationDate', direction: 'desc' };
        dashboardState.currentPage = 1;
        
        loadUsersTable();
    }

    function goToPreviousPage() {
        if (dashboardState.currentPage > 1) {
            dashboardState.currentPage--;
            loadUsersTable();
        }
    }

    function goToNextPage() {
        if (dashboardState.currentPage < dashboardState.totalPages) {
            dashboardState.currentPage++;
            loadUsersTable();
        }
    }

    // User Details Modal
    window.viewUserDetails = function(email) {
        const users = getAllUsers();
        const registrations = getAllRegistrations();
        
        const user = users.find(u => u.email === email);
        const userRegistrations = registrations.filter(reg => reg.email === email);
        const latestRegistration = userRegistrations[userRegistrations.length - 1];

        if (!user) {
            alert('User not found!');
            return;
        }

        const modalContent = document.getElementById('userDetailsContent');
        modalContent.innerHTML = createUserDetailsHTML(user, latestRegistration, userRegistrations);
        
        elements.userModal.style.display = 'block';
    };

    function createUserDetailsHTML(user, registration, allRegistrations) {
        const regData = registration || {};
        
        return `
            <div class="user-details-grid">
                <div class="detail-group">
                    <h4>🔐 Account Information</h4>
                    <div class="detail-item">
                        <span class="detail-label">Username:</span>
                        <span class="detail-value">${escapeHtml(user.username)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Email:</span>
                        <span class="detail-value">${escapeHtml(user.email)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Password Hash:</span>
                        <span class="detail-value" style="font-family: monospace; font-size: 0.8rem;">
                            ${escapeHtml(user.password)}
                        </span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Account Created:</span>
                        <span class="detail-value">${formatDate(user.createdAt)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Last Login:</span>
                        <span class="detail-value">${user.lastLogin ? formatDate(user.lastLogin) : 'Never'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Status:</span>
                        <span class="detail-value">
                            <span style="color: ${user.status === 'active' ? '#27ae60' : '#e74c3c'}">
                                ${user.status.toUpperCase()}
                            </span>
                        </span>
                    </div>
                </div>

                <div class="detail-group">
                    <h4>👤 Personal Information</h4>
                    <div class="detail-item">
                        <span class="detail-label">Full Name:</span>
                        <span class="detail-value">${escapeHtml(regData.fullName || 'N/A')}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Phone:</span>
                        <span class="detail-value">${escapeHtml(regData.phone || 'N/A')}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Gender:</span>
                        <span class="detail-value">${escapeHtml(regData.gender || 'N/A')}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Address:</span>
                        <span class="detail-value">${escapeHtml(regData.address || 'N/A')}</span>
                    </div>
                </div>

                <div class="detail-group">
                    <h4>🎓 Education</h4>
                    <div class="detail-item">
                        <span class="detail-label">Education Level:</span>
                        <span class="detail-value">${escapeHtml(regData.educationLevel || 'N/A')}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Field of Study:</span>
                        <span class="detail-value">${escapeHtml(regData.fieldStudy || 'N/A')}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Institution:</span>
                        <span class="detail-value">${escapeHtml(regData.institution || 'N/A')}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Graduation Year:</span>
                        <span class="detail-value">${escapeHtml(regData.graduationYear || 'N/A')}</span>
                    </div>
                </div>

                <div class="detail-group">
                    <h4>💼 Work Experience</h4>
                    ${regData.experienceHTML || '<div class="detail-item"><span class="detail-value">No experience recorded</span></div>'}
                </div>

                <div class="detail-group full-width">
                    <h4>📊 Registration Analytics</h4>
                    <div class="detail-item">
                        <span class="detail-label">Total Registrations:</span>
                        <span class="detail-value">${allRegistrations.length}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">First Registration:</span>
                        <span class="detail-value">${allRegistrations.length > 0 ? formatDate(allRegistrations[0].timestamp) : 'N/A'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Latest Registration:</span>
                        <span class="detail-value">${registration ? formatDate(registration.timestamp) : 'N/A'}</span>
                    </div>
                </div>

                ${user.registrationData ? `
                <div class="detail-group full-width">
                    <h4>🌐 Technical Information</h4>
                    <div class="detail-item">
                        <span class="detail-label">Registration IP:</span>
                        <span class="detail-value">${escapeHtml(user.registrationData.ip || 'Unknown')}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Device:</span>
                        <span class="detail-value">${escapeHtml(user.registrationData.device?.device || 'Unknown')}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Browser:</span>
                        <span class="detail-value">${escapeHtml(user.registrationData.device?.browser || 'Unknown')}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Location Source:</span>
                        <span class="detail-value">${escapeHtml(user.registrationData.location?.source || 'Unknown')}</span>
                    </div>
                </div>
                ` : ''}
            </div>
        `;
    }

    // Security Logs
    function loadSecurityLogs() {
        const logs = getSecurityLogs();
        const logsContainer = elements.securityLogs;
        
        logsContainer.innerHTML = '';

        if (logs.length === 0) {
            logsContainer.innerHTML = `
                <div style="text-align: center; padding: 20px; color: #7f8c8d;">
                    No security logs found.
                </div>
            `;
            return;
        }

        // Show only last 20 logs
        const recentLogs = logs.slice(-20).reverse();
        
        recentLogs.forEach(log => {
            const logEntry = document.createElement('div');
            logEntry.className = `log-entry ${log.event.toLowerCase().includes('failed') ? 'security' : 'success'}`;
            
            logEntry.innerHTML = `
                <div class="log-time">${formatDateTime(log.timestamp)}</div>
                <div><strong>${log.event}</strong> - ${log.username}</div>
                <div style="font-size: 0.8rem; color: #666;">IP: ${log.ip} | Agent: ${log.userAgent.substring(0, 50)}...</div>
            `;
            
            logsContainer.appendChild(logEntry);
        });
    }

    function clearSecurityLogs() {
        if (confirm('Are you sure you want to clear all security logs? This action cannot be undone.')) {
            localStorage.setItem('manager_security_logs', '[]');
            loadSecurityLogs();
        }
    }

    // Session Management
    function startSessionTimer() {
        const sessionDuration = 2 * 60 * 60 * 1000; // 2 hours
        let timeLeft = sessionDuration;
        
        dashboardState.sessionTimer = setInterval(() => {
            timeLeft -= 1000;
            updateSessionTimerDisplay(timeLeft);
            
            if (timeLeft <= 5 * 60 * 1000 && timeLeft > 0) { // 5 minutes warning
                if (!elements.sessionModal.style.display || elements.sessionModal.style.display === 'none') {
                    showSessionWarning(timeLeft);
                }
            }
            
            if (timeLeft <= 0) {
                logout();
            }
        }, 1000);
    }

    function resetSessionTimer() {
        // This would reset the session timer in a real implementation
        // For demo, we'll just update the display
        updateSessionTimerDisplay(2 * 60 * 60 * 1000);
    }

    function updateSessionTimerDisplay(timeLeft) {
        const minutes = Math.floor(timeLeft / 60000);
        const seconds = Math.floor((timeLeft % 60000) / 1000);
        elements.sessionTimer.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    function showSessionWarning(timeLeft) {
        const countdownElement = document.getElementById('countdown');
        const countdownSeconds = Math.floor(timeLeft / 1000);
        
        countdownElement.textContent = countdownSeconds;
        elements.sessionModal.style.display = 'block';
        
        // Update countdown every second
        const countdownInterval = setInterval(() => {
            const currentSeconds = parseInt(countdownElement.textContent);
            if (currentSeconds > 1) {
                countdownElement.textContent = currentSeconds - 1;
            } else {
                clearInterval(countdownInterval);
                logout();
            }
        }, 1000);
        
        // Store the interval to clear it if needed
        dashboardState.sessionTimeout = countdownInterval;
    }

    function extendSession() {
        if (dashboardState.sessionTimeout) {
            clearInterval(dashboardState.sessionTimeout);
        }
        closeModals();
        resetSessionTimer();
    }

    // Export Functionality
    function exportData() {
        const users = getAllUsers();
        const registrations = getAllRegistrations();
        
        const exportData = {
            exportedAt: new Date().toISOString(),
            totalUsers: users.length,
            totalRegistrations: registrations.length,
            users: users,
            registrations: registrations
        };
        
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", `markweb-users-${new Date().toISOString().split('T')[0]}.json`);
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
        
        alert(`Exported ${users.length} users and ${registrations.length} registrations.`);
    }

    // Utility Functions
    function getAllUsers() {
        return JSON.parse(localStorage.getItem('markweb_users') || '[]');
    }

    function getAllRegistrations() {
        const registrations = [];
        
        // Get registrations from localStorage
        const users = getAllUsers();
        users.forEach(user => {
            if (user.registrationData) {
                registrations.push({
                    email: user.email,
                    timestamp: user.registrationData.timestamp,
                    ...user.registrationData
                });
            }
        });
        
        return registrations;
    }

    function getSecurityLogs() {
        return JSON.parse(localStorage.getItem('manager_security_logs') || '[]');
    }

    function formatDate(dateString) {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    function formatDateTime(dateString) {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    function escapeHtml(unsafe) {
        if (unsafe === null || unsafe === undefined) return 'N/A';
        return unsafe.toString()
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function updateLastUpdateTime() {
        elements.lastUpdate.textContent = new Date().toLocaleTimeString();
    }

    function closeModals() {
        elements.userModal.style.display = 'none';
        elements.sessionModal.style.display = 'none';
    }

    function logout() {
        // Clear session
        localStorage.removeItem('manager_session');
        
        // Redirect to login
        window.location.href = 'manager-login.html';
    }
});

