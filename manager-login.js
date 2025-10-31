document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const loginForm = document.getElementById('managerLoginForm');
    const usernameInput = document.getElementById('managerUsername');
    const passwordInput = document.getElementById('managerPassword');
    const accessCodeInput = document.getElementById('accessCode');
    const togglePasswordBtn = document.getElementById('togglePassword');
    const loginBtn = document.getElementById('loginBtn');
    const btnText = loginBtn.querySelector('.btn-text');
    const btnLoading = loginBtn.querySelector('.btn-loading');

    // Maximum login attempts
    const MAX_ATTEMPTS = 6;
    let loginAttempts = parseInt(localStorage.getItem('manager_login_attempts') || '0');

    // Initialize
    initLoginSystem();

    function initLoginSystem() {
        setupEventListeners();
        checkExistingSession();
        applySecurityMeasures();
        initializeDefaultManagers(); // Ensure default accounts exist
    }

    function setupEventListeners() {
        // Form submission
        loginForm.addEventListener('submit', handleLogin);

        // Password visibility toggle
        togglePasswordBtn.addEventListener('click', togglePasswordVisibility);

        // Real-time validation
        usernameInput.addEventListener('input', clearError);
        passwordInput.addEventListener('input', clearError);
        accessCodeInput.addEventListener('input', validateAccessCode);

        // Enter key navigation
        usernameInput.addEventListener('keydown', handleEnterKey);
        passwordInput.addEventListener('keydown', handleEnterKey);
        accessCodeInput.addEventListener('keydown', handleEnterKey);
    }

    function handleLogin(e) {
        e.preventDefault();
        
        const username = usernameInput.value.trim();
        const password = passwordInput.value;
        const accessCode = accessCodeInput.value.trim();

        // Validate inputs
        if (!validateInputs(username, password, accessCode)) {
            return;
        }

        // Check if max attempts reached
        if (loginAttempts >= MAX_ATTEMPTS) {
            showError('login', 'Maximum login attempts reached. System locked.');
            disableLoginForm();
            return;
        }

        // Attempt login
        attemptLogin(username, password, accessCode);
    }

    function validateInputs(username, password, accessCode) {
        let isValid = true;

        // Clear previous errors
        clearAllErrors();

        // Validate username
        if (!username) {
            showError('username', 'Manager ID is required');
            isValid = false;
        }

        // Validate password
        if (!password) {
            showError('password', 'Security key is required');
            isValid = false;
        } else if (password.length < 6) {
            showError('password', 'Security key must be at least 6 characters');
            isValid = false;
        }

        // Validate access code
        if (!accessCode) {
            showError('code', 'Access code is required');
            isValid = false;
        } else if (!/^\d{6}$/.test(accessCode)) {
            showError('code', 'Access code must be 6 digits');
            isValid = false;
        }

        return isValid;
    }

    function attemptLogin(username, password, accessCode) {
        // Show loading state
        setLoadingState(true);

        // Simulate authentication delay
        setTimeout(() => {
            const manager = validateManagerCredentials(username, password, accessCode);
            
            if (manager) {
                // Successful login
                handleSuccessfulLogin(manager);
            } else {
                // Failed login
                handleFailedLogin(username);
            }
        }, 1500);
    }

    function validateManagerCredentials(username, password, securityCode) {
        const managers = JSON.parse(localStorage.getItem('markweb_managers') || '[]');
        const manager = managers.find(m => m.id === username && m.status === 'active');
        
        if (!manager) {
            return false;
        }
        
        // Simple demo password check (in real app, use proper hashing)
        const hashedInput = 'hashed:' + btoa(password);
        const isPasswordValid = manager.password === hashedInput;
        const isSecurityCodeValid = securityCode === '123456'; // Default code for demo
        
        if (isPasswordValid && isSecurityCodeValid) {
            // Update last login
            manager.lastLogin = new Date().toISOString();
            
            // Update managers array
            const managers = JSON.parse(localStorage.getItem('markweb_managers') || '[]');
            const managerIndex = managers.findIndex(m => m.id === username);
            if (managerIndex !== -1) {
                managers[managerIndex].lastLogin = new Date().toISOString();
                localStorage.setItem('markweb_managers', JSON.stringify(managers));
            }
            
            return manager;
        }
        
        return false;
    }

    function handleSuccessfulLogin(manager) {
        // Reset login attempts
        loginAttempts = 0;
        localStorage.setItem('manager_login_attempts', '0');

        // Create session
        const sessionData = {
            username: manager.id,
            name: manager.name,
            role: manager.role,
            loginTime: new Date().toISOString(),
            sessionId: generateSessionId(),
            permissions: manager.permissions || [],
            ip: 'unknown' // In real app, get from server
        };

        localStorage.setItem('manager_session', JSON.stringify(sessionData));
        localStorage.setItem('manager_last_login', new Date().toISOString());

        // Log successful login
        logSecurityEvent('SUCCESSFUL_LOGIN', manager.id);

        // Show success and redirect
        showSuccessMessage(`Welcome back, ${manager.name}!`);
        
        setTimeout(() => {
            window.location.href = 'manager-dashboard.html';
        }, 1000);
    }

    function handleFailedLogin(username) {
        // Increment attempts
        loginAttempts++;
        localStorage.setItem('manager_login_attempts', loginAttempts.toString());

        // Log failed attempt
        logSecurityEvent('FAILED_LOGIN', username);

        // Show error
        showError('login', `Invalid credentials. ${MAX_ATTEMPTS - loginAttempts} attempts remaining.`);
        
        // Shake animation for wrong credentials
        loginForm.classList.add('shake');
        setTimeout(() => loginForm.classList.remove('shake'), 500);

        // Disable form if max attempts reached
        if (loginAttempts >= MAX_ATTEMPTS) {
            disableLoginForm();
            showError('login', 'System locked due to multiple failed attempts.');
        }

        setLoadingState(false);
    }

    function togglePasswordVisibility() {
        const isPasswordVisible = passwordInput.type === 'text';
        
        if (isPasswordVisible) {
            // Hide password
            passwordInput.type = 'password';
            togglePasswordBtn.classList.remove('active');
            togglePasswordBtn.innerHTML = '<span class="eye-icon">👁️</span>';
        } else {
            // Show password
            passwordInput.type = 'text';
            togglePasswordBtn.classList.add('active');
            togglePasswordBtn.innerHTML = '<span class="eye-icon">🔒</span>';
        }
    }

    function validateAccessCode() {
        const code = accessCodeInput.value;
        if (code.length > 6) {
            accessCodeInput.value = code.slice(0, 6);
        }
        
        // Only allow numbers
        accessCodeInput.value = accessCodeInput.value.replace(/\D/g, '');
    }

    function handleEnterKey(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            const formElements = loginForm.elements;
            const currentIndex = Array.from(formElements).indexOf(e.target);
            
            if (currentIndex < formElements.length - 2) { // -2 to exclude button and hidden fields
                formElements[currentIndex + 1].focus();
            } else if (currentIndex === formElements.length - 2) {
                loginForm.requestSubmit();
            }
        }
    }

    function setLoadingState(loading) {
        if (loading) {
            btnText.style.display = 'none';
            btnLoading.style.display = 'inline';
            loginBtn.disabled = true;
        } else {
            btnText.style.display = 'inline';
            btnLoading.style.display = 'none';
            loginBtn.disabled = false;
        }
    }

    function showError(field, message) {
        // Create error element if it doesn't exist
        let errorElement = document.getElementById(`${field}Error`);
        if (!errorElement) {
            errorElement = document.createElement('div');
            errorElement.id = `${field}Error`;
            errorElement.className = 'error-message';
            loginForm.appendChild(errorElement);
        }
        
        errorElement.textContent = message;
        errorElement.style.display = 'block';
    }

    function clearError(e) {
        const fieldName = e.target.name;
        const errorElement = document.getElementById(`${fieldName}Error`);
        if (errorElement) {
            errorElement.style.display = 'none';
        }
    }

    function clearAllErrors() {
        const errorElements = document.querySelectorAll('.error-message');
        errorElements.forEach(element => {
            element.style.display = 'none';
        });
    }

    function showSuccessMessage(message) {
        // Create success message
        const successDiv = document.createElement('div');
        successDiv.className = 'success-message';
        successDiv.style.cssText = `
            background: #d4edda;
            color: #155724;
            padding: 12px 16px;
            border-radius: 8px;
            text-align: center;
            margin-bottom: 20px;
            border: 1px solid #c3e6cb;
            font-weight: 500;
        `;
        successDiv.textContent = message;
        
        loginForm.insertBefore(successDiv, loginForm.firstChild);
    }

    function disableLoginForm() {
        loginForm.querySelectorAll('input, button').forEach(element => {
            element.disabled = true;
        });
    }

    function checkExistingSession() {
        const session = localStorage.getItem('manager_session');
        if (session) {
            const sessionData = JSON.parse(session);
            const loginTime = new Date(sessionData.loginTime);
            const now = new Date();
            const hoursDiff = (now - loginTime) / (1000 * 60 * 60);
            
            // Auto-login if session is less than 2 hours old
            if (hoursDiff < 2) {
                window.location.href = 'manager-dashboard.html';
            } else {
                // Clear expired session
                localStorage.removeItem('manager_session');
            }
        }
    }

    function applySecurityMeasures() {
        // Prevent right-click
        document.addEventListener('contextmenu', (e) => e.preventDefault());

        // Prevent developer tools
        document.addEventListener('keydown', (e) => {
            if (e.key === 'F12' || 
                (e.ctrlKey && e.shiftKey && e.key === 'I') ||
                (e.ctrlKey && e.shiftKey && e.key === 'J') ||
                (e.ctrlKey && e.key === 'u')) {
                e.preventDefault();
            }
        });

        // Clear sensitive data on page hide
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                passwordInput.value = '';
                accessCodeInput.value = '';
            }
        });
    }

    function generateSessionId() {
        return 'session_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
    }

    function logSecurityEvent(event, username) {
        const logEntry = {
            event: event,
            username: username,
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent,
            ip: 'unknown'
        };

        // Get existing logs
        const securityLogs = JSON.parse(localStorage.getItem('manager_security_logs') || '[]');
        
        // Add new log
        securityLogs.push(logEntry);
        
        // Keep only last 50 logs
        if (securityLogs.length > 50) {
            securityLogs.shift();
        }
        
        localStorage.setItem('manager_security_logs', JSON.stringify(securityLogs));
        
        console.log('Security Event:', logEntry);
    }

    function initializeDefaultManagers() {
        const managers = JSON.parse(localStorage.getItem('markweb_managers') || '[]');
        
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
            console.log('✅ Owner account created');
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
            console.log('✅ Helper account created');
        }
        
        // Save if we created any accounts
        if (managers.length > 0) {
            localStorage.setItem('markweb_managers', JSON.stringify(managers));
        }
        
        // Log available managers for debugging
        console.log('Available managers:', managers.map(m => ({ id: m.id, name: m.name })));
    }

    // Auto-focus on username field
    setTimeout(() => {
        usernameInput.focus();
    }, 500);

    // Add CSS animations if not already present
    function addCSSAnimations() {
        const style = document.createElement('style');
        style.textContent = `
            @keyframes shake {
                0%, 100% { transform: translateX(0); }
                25% { transform: translateX(-5px); }
                75% { transform: translateX(5px); }
            }
            
            .shake {
                animation: shake 0.5s ease-in-out;
            }
            
            .error-message {
                color: #e74c3c;
                font-size: 0.85rem;
                margin-top: 5px;
                display: none;
                font-weight: 500;
            }
            
            .success-message {
                color: #27ae60;
                font-size: 0.9rem;
                margin-top: 10px;
                text-align: center;
                display: none;
            }
        `;
        document.head.appendChild(style);
    }

    // Initialize CSS animations
    addCSSAnimations();
});