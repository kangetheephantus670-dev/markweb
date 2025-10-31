document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const elements = {
        // Forms
        addManagerForm: document.getElementById('addManagerForm'),
        editManagerForm: document.getElementById('editManagerForm'),
        
        // Inputs
        newManagerId: document.getElementById('newManagerId'),
        newManagerPassword: document.getElementById('newManagerPassword'),
        toggleNewPassword: document.getElementById('toggleNewPassword'),
        
        // Buttons
        createManagerBtn: document.getElementById('createManagerBtn'),
        refreshManagers: document.getElementById('refreshManagers'),
        exportManagers: document.getElementById('exportManagers'),
        
        // Displays
        managersGrid: document.getElementById('managersGrid'),
        editManagerModal: document.getElementById('editManagerModal'),
        editManagerContent: document.getElementById('editManagerContent')
    };

    // AUTHORIZED USERS - ONLY THESE CAN ACCESS MANAGER MANAGEMENT
    const AUTHORIZED_MANAGERS = ['owner', 'helper']; // Only these manager IDs can access
    
    // Initialize
    initManagerManagement();

    function initManagerManagement() {
        // CHECK AUTHORIZATION FIRST
        if (!checkAuthorization()) {
            showUnauthorizedMessage();
            return;
        }

        setupEventListeners();
        loadManagersList();
    }

    function checkAuthorization() {
        const session = JSON.parse(localStorage.getItem('manager_session') || '{}');
        const currentManagerId = session.username;
        
        // Only allow owner and helper
        if (!currentManagerId || !AUTHORIZED_MANAGERS.includes(currentManagerId)) {
            return false;
        }
        
        return true;
    }

    function showUnauthorizedMessage() {
        document.body.innerHTML = `
            <div class="unauthorized-container">
                <div class="unauthorized-content">
                    <div class="unauthorized-icon">🚫</div>
                    <h1>Access Denied</h1>
                    <p>Manager Management is restricted to authorized personnel only.</p>
                    <div class="unauthorized-details">
                        <p><strong>Authorized Users:</strong> Owner and Helper only</p>
                        <p>Your current access level does not permit manager management.</p>
                    </div>
                    <div class="unauthorized-actions">
                        <a href="manager-dashboard.html" class="btn btn-primary">Return to Dashboard</a>
                        <a href="manager-login.html" class="btn btn-secondary">Switch Account</a>
                    </div>
                </div>
            </div>
        `;
        
        // Add CSS for unauthorized page
        const style = document.createElement('style');
        style.textContent = `
            .unauthorized-container {
                min-height: 100vh;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
            }
            .unauthorized-content {
                background: white;
                padding: 50px;
                border-radius: 20px;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                text-align: center;
                max-width: 500px;
                width: 100%;
            }
            .unauthorized-icon {
                font-size: 4rem;
                margin-bottom: 20px;
            }
            .unauthorized-content h1 {
                color: #e74c3c;
                margin-bottom: 15px;
                font-size: 2rem;
            }
            .unauthorized-content p {
                color: #666;
                margin-bottom: 20px;
                line-height: 1.6;
            }
            .unauthorized-details {
                background: #f8f9fa;
                padding: 20px;
                border-radius: 10px;
                margin: 25px 0;
                text-align: left;
            }
            .unauthorized-details p {
                margin-bottom: 10px;
            }
            .unauthorized-actions {
                display: flex;
                gap: 15px;
                justify-content: center;
                flex-wrap: wrap;
            }
            .btn {
                padding: 12px 24px;
                border: none;
                border-radius: 8px;
                font-size: 1rem;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.3s ease;
                text-decoration: none;
                display: inline-flex;
                align-items: center;
                gap: 8px;
            }
            .btn-primary {
                background: #3498db;
                color: white;
            }
            .btn-primary:hover {
                background: #2980b9;
                transform: translateY(-2px);
            }
            .btn-secondary {
                background: #95a5a6;
                color: white;
            }
            .btn-secondary:hover {
                background: #7f8c8d;
                transform: translateY(-2px);
            }
        `;
        document.head.appendChild(style);
    }

    function setupEventListeners() {
        // Form submissions
        elements.addManagerForm.addEventListener('submit', handleAddManager);
        elements.editManagerForm.addEventListener('submit', handleEditManager);
        
        // Password toggle
        elements.toggleNewPassword.addEventListener('click', togglePasswordVisibility);
        
        // Password strength
        elements.newManagerPassword.addEventListener('input', checkPasswordStrength);
        
        // Manager ID validation
        elements.newManagerId.addEventListener('blur', validateManagerId);
        
        // Actions
        elements.refreshManagers.addEventListener('click', loadManagersList);
        elements.exportManagers.addEventListener('click', exportManagersList);
        
        // Modal close
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', closeEditModal);
        });
        
        elements.editManagerModal.addEventListener('click', (e) => {
            if (e.target === elements.editManagerModal) closeEditModal();
        });
    }

    function handleAddManager(e) {
        e.preventDefault();
        
        const formData = new FormData(elements.addManagerForm);
        const managerData = {
            id: formData.get('managerId').trim(),
            name: formData.get('fullName').trim(),
            email: formData.get('email').trim(),
            password: formData.get('password'),
            role: formData.get('role'),
            department: formData.get('department').trim(),
            permissions: Array.from(elements.addManagerForm.querySelectorAll('input[name="permissions"]:checked'))
                            .map(input => input.value),
            createdAt: new Date().toISOString(),
            status: 'active',
            lastLogin: null,
            createdBy: getCurrentManagerId()
        };

        // RESTRICT ROLE ASSIGNMENT - Only owner can create super_admins
        if (managerData.role === 'super_admin' && !isOwner()) {
            alert('Only the Owner can create Super Administrator accounts.');
            return;
        }

        if (validateManagerData(managerData)) {
            createManager(managerData);
        }
    }

    function isOwner() {
        const session = JSON.parse(localStorage.getItem('manager_session') || '{}');
        return session.username === 'owner';
    }

    function isAuthorizedUser() {
        const session = JSON.parse(localStorage.getItem('manager_session') || '{}');
        return AUTHORIZED_MANAGERS.includes(session.username);
    }

    function validateManagerData(managerData) {
        clearErrors();

        let isValid = true;

        // Validate Manager ID
        if (!managerData.id) {
            showError('managerId', 'Manager ID is required');
            isValid = false;
        } else if (managerIdExists(managerData.id)) {
            showError('managerId', 'Manager ID already exists');
            isValid = false;
        }

        // Validate Email
        if (!managerData.email) {
            showError('email', 'Email is required');
            isValid = false;
        } else if (!isValidEmail(managerData.email)) {
            showError('email', 'Please enter a valid email address');
            isValid = false;
        } else if (managerEmailExists(managerData.email)) {
            showError('email', 'Email already exists');
            isValid = false;
        }

        // Validate Password
        if (!managerData.password) {
            showError('password', 'Password is required');
            isValid = false;
        } else if (managerData.password.length < 8) {
            showError('password', 'Password must be at least 8 characters');
            isValid = false;
        }

        // Validate Role
        if (!managerData.role) {
            showError('role', 'Please select a role');
            isValid = false;
        }

        return isValid;
    }

    function createManager(managerData) {
        const managers = getManagers();
        
        // Hash password
        const hashedPassword = 'hashed:' + btoa(managerData.password);
        
        const newManager = {
            ...managerData,
            password: hashedPassword,
            id: managerData.id.toLowerCase().replace(/\s+/g, '_')
        };

        managers.push(newManager);
        saveManagers(managers);
        
        // Log the action
        logManagerAction('MANAGER_CREATED', newManager.id);
        
        // Show success message
        showSuccessMessage(`Manager "${newManager.name}" created successfully!`);
        
        // Reset form
        elements.addManagerForm.reset();
        elements.strengthBar.className = 'strength-bar';
        
        // Reload managers list
        loadManagersList();
    }

    function loadManagersList() {
        const managers = getManagers();
        const managersGrid = elements.managersGrid;
        
        managersGrid.innerHTML = '';

        if (managers.length === 0) {
            managersGrid.innerHTML = `
                <div class="no-managers" style="grid-column: 1 / -1; text-align: center; padding: 40px; color: #7f8c8d;">
                    <div style="font-size: 3rem; margin-bottom: 15px;">👥</div>
                    <h3>No Managers Found</h3>
                    <p>Create your first manager account to get started.</p>
                </div>
            `;
            return;
        }

        managers.forEach(manager => {
            const managerCard = createManagerCard(manager);
            managersGrid.appendChild(managerCard);
        });
    }

    function createManagerCard(manager) {
        const card = document.createElement('div');
        card.className = 'manager-card';
        
        const permissionsText = manager.permissions && manager.permissions.length > 0 
            ? manager.permissions.join(', ') 
            : 'No specific permissions';
        
        const isCurrentUser = manager.id === getCurrentManagerId();
        const isOwnerAccount = manager.id === 'owner';
        const canEdit = isAuthorizedUser() && !isOwnerAccount; // Can't edit owner account
        const canDelete = isOwner() && !isOwnerAccount && !isCurrentUser; // Only owner can delete, not self or owner account
        
        card.innerHTML = `
            <div class="manager-header">
                <div class="manager-info">
                    <h3>${escapeHtml(manager.name)}</h3>
                    <div class="manager-id">ID: ${escapeHtml(manager.id)}</div>
                    ${isOwnerAccount ? '<div style="color: #e74c3c; font-size: 0.8rem; margin-top: 5px;">🔒 System Owner</div>' : ''}
                </div>
                <div class="manager-role role-${manager.role}">
                    ${getRoleDisplayName(manager.role)}
                </div>
            </div>
            
            <div class="manager-details">
                <div class="detail-item">
                    <span class="detail-label">Email:</span>
                    <span class="detail-value">${escapeHtml(manager.email)}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Department:</span>
                    <span class="detail-value">${escapeHtml(manager.department || 'Not specified')}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Created:</span>
                    <span class="detail-value">${formatDate(manager.createdAt)}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Last Login:</span>
                    <span class="detail-value">${manager.lastLogin ? formatDate(manager.lastLogin) : 'Never'}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Status:</span>
                    <span class="detail-value" style="color: ${manager.status === 'active' ? '#27ae60' : '#e74c3c'}">
                        ${manager.status.toUpperCase()}
                    </span>
                </div>
            </div>
            
            <div class="manager-permissions">
                <div class="detail-label" style="margin-bottom: 8px;">Permissions:</div>
                <div class="permissions-tags">
                    ${manager.permissions && manager.permissions.length > 0 
                        ? manager.permissions.map(perm => 
                            `<span class="permission-tag">${getPermissionDisplayName(perm)}</span>`
                          ).join('')
                        : '<span class="permission-tag">Basic Access</span>'
                    }
                </div>
            </div>
            
            <div class="manager-actions">
                ${canEdit ? `
                <button class="btn btn-small btn-primary" onclick="editManager('${manager.id}')">
                    ✏️ Edit
                </button>
                ` : ''}
                
                ${canDelete ? `
                <button class="btn btn-small btn-danger" onclick="deleteManager('${manager.id}')">
                    🗑️ Delete
                </button>
                ` : ''}
                
                ${!canEdit && !canDelete ? `
                <span style="color: #7f8c8d; font-size: 0.9rem;">Read Only</span>
                ` : ''}
            </div>
        `;
        
        return card;
    }

    // Edit Manager Functions
    window.editManager = function(managerId) {
        // Double-check authorization
        if (!isAuthorizedUser()) {
            alert('Unauthorized access.');
            return;
        }

        const managers = getManagers();
        const manager = managers.find(m => m.id === managerId);
        
        if (!manager) {
            alert('Manager not found!');
            return;
        }

        // Prevent editing owner account unless you are owner
        if (manager.id === 'owner' && !isOwner()) {
            alert('Only the Owner can modify the Owner account.');
            return;
        }

        const editFormHTML = `
            <div class="form-grid">
                <div class="form-group">
                    <label>Manager ID</label>
                    <input type="text" value="${escapeHtml(manager.id)}" disabled 
                           style="background: #f8f9fa; color: #666;">
                    <small style="color: #7f8c8d; font-size: 0.8rem;">Manager ID cannot be changed</small>
                </div>

                <div class="form-group">
                    <label for="editManagerName">Full Name *</label>
                    <input type="text" id="editManagerName" name="name" value="${escapeHtml(manager.name)}" required>
                </div>

                <div class="form-group">
                    <label for="editManagerEmail">Email Address *</label>
                    <input type="email" id="editManagerEmail" name="email" value="${escapeHtml(manager.email)}" required>
                </div>

                <div class="form-group">
                    <label for="editManagerPassword">New Password</label>
                    <div class="password-container">
                        <input type="password" id="editManagerPassword" name="password" 
                               placeholder="Leave blank to keep current">
                        <button type="button" class="toggle-password" onclick="toggleEditPassword()">
                            <span class="eye-icon">👁️</span>
                        </button>
                    </div>
                    <small style="color: #7f8c8d; font-size: 0.8rem;">Minimum 8 characters</small>
                </div>

                <div class="form-group">
                    <label for="editManagerRole">Access Level *</label>
                    <select id="editManagerRole" name="role" required ${manager.id === 'owner' ? 'disabled' : ''}>
                        <option value="super_admin" ${manager.role === 'super_admin' ? 'selected' : ''}>Super Administrator</option>
                        <option value="admin" ${manager.role === 'admin' ? 'selected' : ''}>Administrator</option>
                        <option value="viewer" ${manager.role === 'viewer' ? 'selected' : ''}>Viewer (Read Only)</option>
                        <option value="support" ${manager.role === 'support' ? 'selected' : ''}>Support Staff</option>
                    </select>
                    ${manager.id === 'owner' ? '<small style="color: #e74c3c; font-size: 0.8rem;">Owner role cannot be changed</small>' : ''}
                </div>

                <div class="form-group">
                    <label for="editManagerDepartment">Department</label>
                    <input type="text" id="editManagerDepartment" name="department" 
                           value="${escapeHtml(manager.department || '')}" placeholder="e.g., IT, Sales, Support">
                </div>

                <div class="form-group">
                    <label for="editManagerStatus">Status</label>
                    <select id="editManagerStatus" name="status" ${manager.id === 'owner' ? 'disabled' : ''}>
                        <option value="active" ${manager.status === 'active' ? 'selected' : ''}>Active</option>
                        <option value="inactive" ${manager.status === 'inactive' ? 'selected' : ''}>Inactive</option>
                    </select>
                    ${manager.id === 'owner' ? '<small style="color: #e74c3c; font-size: 0.8rem;">Owner account must remain active</small>' : ''}
                </div>
            </div>

            <div class="permissions-section">
                <h3>🔐 System Permissions</h3>
                <div class="permissions-grid">
                    ${getPermissionsCheckboxes(manager.permissions)}
                </div>
            </div>
            
            <input type="hidden" name="managerId" value="${manager.id}">
        `;

        elements.editManagerContent.innerHTML = editFormHTML;
        elements.editManagerModal.style.display = 'block';
    };

    function getPermissionsCheckboxes(currentPermissions = []) {
        const permissions = [
            { value: 'view_users', label: 'View Client Data' },
            { value: 'export_data', label: 'Export Data' },
            { value: 'manage_managers', label: 'Manage Other Managers' },
            { value: 'delete_users', label: 'Delete Users' },
                  { value: 'system_settings', label: 'System Settings' },
            { value: 'view_logs', label: 'View Security Logs' }
        ];

        return permissions.map(perm => `
            <label class="permission-item">
                <input type="checkbox" name="permissions" value="${perm.value}" 
                       ${currentPermissions.includes(perm.value) ? 'checked' : ''}>
                <span class="checkmark"></span>
                ${perm.label}
            </label>
        `).join('');
    }

    function handleEditManager(e) {
        e.preventDefault();
        
        // Double-check authorization
        if (!isAuthorizedUser()) {
            alert('Unauthorized access.');
            return;
        }

        const formData = new FormData(elements.editManagerForm);
        const managerId = formData.get('managerId');
        const updatedData = {
            name: formData.get('name').trim(),
            email: formData.get('email').trim(),
            password: formData.get('password'),
            role: formData.get('role'),
            department: formData.get('department').trim(),
            status: formData.get('status'),
            permissions: Array.from(elements.editManagerForm.querySelectorAll('input[name="permissions"]:checked'))
                            .map(input => input.value),
            updatedAt: new Date().toISOString(),
            updatedBy: getCurrentManagerId()
        };

        // Prevent role escalation for non-owners
        if (updatedData.role === 'super_admin' && !isOwner()) {
            alert('Only the Owner can assign Super Administrator role.');
            return;
        }

        if (validateEditManagerData(managerId, updatedData)) {
            updateManager(managerId, updatedData);
        }
    }

    function validateEditManagerData(managerId, managerData) {
        // Basic validation
        if (!managerData.name) {
            alert('Manager name is required');
            return false;
        }

        if (!managerData.email) {
            alert('Email is required');
            return false;
        }

        if (!isValidEmail(managerData.email)) {
            alert('Please enter a valid email address');
            return false;
        }

        // Check if email is already used by another manager
        const managers = getManagers();
        const emailExists = managers.some(m => m.id !== managerId && m.email === managerData.email);
        if (emailExists) {
            alert('Email already exists for another manager');
            return false;
        }

        return true;
    }

    function updateManager(managerId, updatedData) {
        const managers = getManagers();
        const managerIndex = managers.findIndex(m => m.id === managerId);
        
        if (managerIndex === -1) {
            alert('Manager not found!');
            return;
        }

        // Prevent modifying owner account unless you are owner
        if (managerId === 'owner' && !isOwner()) {
            alert('Only the Owner can modify the Owner account.');
            return;
        }

        // Update manager data
        managers[managerIndex] = {
            ...managers[managerIndex],
            ...updatedData
        };

        // Hash new password if provided
        if (updatedData.password) {
            managers[managerIndex].password = 'hashed:' + btoa(updatedData.password);
        }

        saveManagers(managers);
        
        // Log the action
        logManagerAction('MANAGER_UPDATED', managerId);
        
        // Show success
        showSuccessMessage(`Manager "${updatedData.name}" updated successfully!`);
        
        // Close modal and refresh
        closeEditModal();
        loadManagersList();
    }

    window.deleteManager = function(managerId) {
        // Double-check authorization - only owner can delete
        if (!isOwner()) {
            alert('Only the Owner can delete manager accounts.');
            return;
        }

        if (managerId === getCurrentManagerId()) {
            alert('You cannot delete your own account!');
            return;
        }

        if (managerId === 'owner') {
            alert('The Owner account cannot be deleted.');
            return;
        }

        if (confirm('Are you sure you want to delete this manager? This action cannot be undone.')) {
            const managers = getManagers();
            const managerIndex = managers.findIndex(m => m.id === managerId);
            
            if (managerIndex !== -1) {
                const managerName = managers[managerIndex].name;
                managers.splice(managerIndex, 1);
                saveManagers(managers);
                
                // Log the action
                logManagerAction('MANAGER_DELETED', managerId);
                
                // Show success
                showSuccessMessage(`Manager "${managerName}" deleted successfully!`);
                loadManagersList();
            }
        }
    };

    window.closeEditModal = function() {
        elements.editManagerModal.style.display = 'none';
    };

    window.toggleEditPassword = function() {
        const passwordInput = document.getElementById('editManagerPassword');
        const toggleBtn = event.target.closest('.toggle-password');
        
        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            toggleBtn.innerHTML = '<span class="eye-icon">🔒</span>';
        } else {
            passwordInput.type = 'password';
            toggleBtn.innerHTML = '<span class="eye-icon">👁️</span>';
        }
    };

    // Utility Functions
    function togglePasswordVisibility() {
        if (elements.newManagerPassword.type === 'password') {
            elements.newManagerPassword.type = 'text';
            elements.toggleNewPassword.innerHTML = '<span class="eye-icon">🔒</span>';
        } else {
            elements.newManagerPassword.type = 'password';
            elements.toggleNewPassword.innerHTML = '<span class="eye-icon">👁️</span>';
        }
    }

    function checkPasswordStrength() {
        const password = elements.newManagerPassword.value;
        const strength = calculatePasswordStrength(password);
        const strengthBar = document.getElementById('strengthBar');
        
        strengthBar.className = 'strength-bar';
        
        if (password.length === 0) {
            strengthBar.style.width = '0%';
            return;
        }

        switch(strength) {
            case 0:
            case 1:
                strengthBar.classList.add('strength-weak');
                break;
            case 2:
            case 3:
                strengthBar.classList.add('strength-medium');
                break;
            case 4:
                strengthBar.classList.add('strength-strong');
                break;
            case 5:
                strengthBar.classList.add('strength-very-strong');
                break;
        }
    }

    function calculatePasswordStrength(password) {
        let strength = 0;
        
        if (password.length >= 8) strength += 1;
        if (password.length >= 12) strength += 1;
        if (/[a-z]/.test(password)) strength += 1;
        if (/[A-Z]/.test(password)) strength += 1;
        if (/[0-9]/.test(password)) strength += 1;
        if (/[^a-zA-Z0-9]/.test(password)) strength += 1;
        
        return Math.min(strength, 5);
    }

    function validateManagerId() {
        const managerId = elements.newManagerId.value.trim();
        const errorElement = document.getElementById('managerIdError');
        
        if (!managerId) {
            showError('managerId', 'Manager ID is required');
            return false;
        }
        
        if (managerIdExists(managerId)) {
            showError('managerId', 'Manager ID already exists');
            return false;
        }
        
        // Valid characters check
        if (!/^[a-zA-Z0-9_-]+$/.test(managerId)) {
            showError('managerId', 'Manager ID can only contain letters, numbers, hyphens, and underscores');
            return false;
        }
        
        clearError('managerId');
        return true;
    }

    function managerIdExists(managerId) {
        const managers = getManagers();
        return managers.some(m => m.id === managerId.toLowerCase());
    }

    function managerEmailExists(email) {
        const managers = getManagers();
        return managers.some(m => m.email === email);
    }

    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    function showError(field, message) {
        const errorElement = document.getElementById(`${field}Error`);
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.style.display = 'block';
        }
    }

    function clearError(field) {
        const errorElement = document.getElementById(`${field}Error`);
        if (errorElement) {
            errorElement.style.display = 'none';
        }
    }

    function clearErrors() {
        document.querySelectorAll('.error-message').forEach(el => {
            el.style.display = 'none';
        });
    }

    function showSuccessMessage(message) {
        let successDiv = document.querySelector('.success-message');
        if (!successDiv) {
            successDiv = document.createElement('div');
            successDiv.className = 'success-message';
            elements.addManagerForm.parentNode.insertBefore(successDiv, elements.addManagerForm);
        }
        
        successDiv.textContent = message;
        successDiv.style.display = 'block';
        
        setTimeout(() => {
            successDiv.style.display = 'none';
        }, 5000);
    }

    function exportManagersList() {
        const managers = getManagers();
        const csvContent = convertToCSV(managers);
        
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `managers-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        alert(`Exported ${managers.length} managers to CSV`);
    }

    function convertToCSV(managers) {
        const headers = ['ID', 'Name', 'Email', 'Role', 'Department', 'Status', 'Created', 'Last Login'];
        const rows = managers.map(manager => [
            manager.id,
            manager.name,
            manager.email,
            manager.role,
            manager.department || '',
            manager.status,
            formatDate(manager.createdAt),
            manager.lastLogin ? formatDate(manager.lastLogin) : 'Never'
        ]);
        
        return [headers, ...rows].map(row => 
            row.map(field => `"${field}"`).join(',')
        ).join('\n');
    }

    // Data Management Functions
    function getManagers() {
        return JSON.parse(localStorage.getItem('markweb_managers') || '[]');
    }

    function saveManagers(managers) {
        localStorage.setItem('markweb_managers', JSON.stringify(managers));
    }

    function getCurrentManagerId() {
        const session = JSON.parse(localStorage.getItem('manager_session') || '{}');
        return session.username || 'unknown';
    }

    function getRoleDisplayName(role) {
        const roles = {
            'super_admin': 'Super Admin',
            'admin': 'Administrator',
            'viewer': 'Viewer',
            'support': 'Support'
        };
        return roles[role] || role;
    }

    function getPermissionDisplayName(permission) {
        const permissions = {
            'view_users': 'View Data',
            'export_data': 'Export',
            'manage_managers': 'Manage Managers',
            'delete_users': 'Delete Users',
            'system_settings': 'Settings',
            'view_logs': 'View Logs'
        };
        return permissions[permission] || permission;
    }

    function formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    function escapeHtml(unsafe) {
        if (unsafe === null || unsafe === undefined) return '';
        return unsafe.toString()
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function logManagerAction(action, targetManagerId) {
        const logs = JSON.parse(localStorage.getItem('manager_security_logs') || '[]');
        const currentManager = getCurrentManagerId();
        
        logs.push({
            event: action,
            username: currentManager,
            target: targetManagerId,
            timestamp: new Date().toISOString(),
            ip: 'unknown',
            userAgent: navigator.userAgent
        });
        
        if (logs.length > 100) {
            logs.shift();
        }
        
        localStorage.setItem('manager_security_logs', JSON.stringify(logs));
    }

    // Initialize default accounts
    function initializeDefaultManagers() {
        const managers = getManagers();
        
        // Create Owner account if it doesn't exist
        if (!managers.some(m => m.id === 'owner')) {
            const ownerManager = {
                id: 'owner',
                name: 'System Owner',
                email: 'owner@markweb.com',
                password: 'hashed:' + btoa('owner123'),
                role: 'super_admin',
                department: 'Management',
                permissions: ['view_users', 'export_data', 'manage_managers', 'delete_users', 'system_settings', 'view_logs'],
                createdAt: new Date().toISOString(),
                status: 'active',
                lastLogin: null,
                createdBy: 'system'
            };
            managers.push(ownerManager);
        }
        
        // Create Helper account if it doesn't exist
        if (!managers.some(m => m.id === 'helper')) {
            const helperManager = {
                id: 'helper',
                name: 'Administrative Helper',
                email: 'helper@markweb.com',
                password: 'hashed:' + btoa('helper123'),
                role: 'super_admin',
                department: 'Administration',
                permissions: ['view_users', 'export_data', 'manage_managers', 'delete_users', 'system_settings', 'view_logs'],
                createdAt: new Date().toISOString(),
                status: 'active',
                lastLogin: null,
                createdBy: 'system'
            };
            managers.push(helperManager);
        }
        
        saveManagers(managers);
    }

    // Run initialization
    initializeDefaultManagers();
});