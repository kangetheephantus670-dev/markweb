document.addEventListener('DOMContentLoaded', function() {
    const loginSection = document.getElementById('login-section');
    const signupSection = document.getElementById('signup-section');
    const showSignupLink = document.getElementById('show-signup');
    const showLoginLink = document.getElementById('show-login');
    const logoLetters = document.querySelectorAll('.logo-letter');
    const demoHint = document.getElementById('demo-hint');
    const loginForm = document.getElementById('login-form');
    
    // Password toggle elements
    const loginPasswordToggle = document.getElementById('login-password-toggle');
    const signupPasswordToggle = document.getElementById('signup-password-toggle');
    const confirmPasswordToggle = document.getElementById('confirm-password-toggle');
    
    // Password input elements
    const loginPasswordInput = document.getElementById('login-password');
    const signupPasswordInput = document.getElementById('signup-password');
    const confirmPasswordInput = document.getElementById('confirm-password');
    
    // Password strength elements
    const passwordStrengthBar = document.getElementById('strength-bar');
    const passwordStrengthContainer = document.getElementById('password-strength');

    // Simple user database simulation (in real app, this would be on server)
    let users = JSON.parse(localStorage.getItem('markweb_users')) || [
        // Default demo user with HASHED password
        {
            email: 'demo@markweb.com',
            password: 'hashed:8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918', // "admin" hashed
            username: 'demo_user',
            createdAt: new Date().toISOString(),
            registrationData: {
                timestamp: new Date().toISOString(),
                location: {
                    country: 'United States',
                    city: 'Demo City',
                    ip: '127.0.0.1',
                    source: 'demo'
                },
                device: {
                    device: 'Desktop',
                    browser: 'Chrome',
                    platform: 'Win32',
                    language: 'en-US'
                },
                ip: '127.0.0.1',
                userAgent: 'Demo User Agent'
            },
            lastLogin: null,
            status: 'active'
        }
    ];
    
    // Password hashing function using Web Crypto API
    async function hashPassword(password) {
        // Encode the password as UTF-8
        const encoder = new TextEncoder();
        const data = encoder.encode(password);
        
        // Hash the password using SHA-256
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        
        // Convert the hash to a hex string
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        
        return 'hashed:' + hashHex;
    }
    
    // Password toggle functionality
    function setupPasswordToggle(toggleButton, passwordInput) {
        toggleButton.addEventListener('click', function() {
            const isPasswordVisible = passwordInput.type === 'text';
            
            if (isPasswordVisible) {
                // Hide password
                passwordInput.type = 'password';
                toggleButton.classList.remove('active');
                toggleButton.innerHTML = '<span class="eye-icon">👁️</span>';
            } else {
                // Show password
                passwordInput.type = 'text';
                toggleButton.classList.add('active');
                toggleButton.innerHTML = '<span class="eye-icon">🔒</span>';
            }
        });
    }
    
    // Password strength checker
    function checkPasswordStrength(password) {
        let strength = 0;
        
        // Length check
        if (password.length >= 8) strength += 1;
        if (password.length >= 12) strength += 1;
        
        // Character variety checks
        if (/[a-z]/.test(password)) strength += 1; // lowercase
        if (/[A-Z]/.test(password)) strength += 1; // uppercase
        if (/[0-9]/.test(password)) strength += 1; // numbers
        if (/[^a-zA-Z0-9]/.test(password)) strength += 1; // special characters
        
        return Math.min(strength, 5); // Cap at 5 for very strong
    }
    
    // Update password strength indicator
    function updatePasswordStrength(password) {
        const strength = checkPasswordStrength(password);
        passwordStrengthBar.className = 'strength-bar';
        
        if (password.length === 0) {
            passwordStrengthBar.style.width = '0%';
            passwordStrengthBar.style.backgroundColor = '#eee';
        } else {
            switch(strength) {
                case 0:
                case 1:
                    passwordStrengthBar.className += ' strength-weak';
                    break;
                case 2:
                case 3:
                    passwordStrengthBar.className += ' strength-medium';
                    break;
                case 4:
                    passwordStrengthBar.className += ' strength-strong';
                    break;
                case 5:
                    passwordStrengthBar.className += ' strength-very-strong';
                    break;
            }
        }
    }
    
    // Get user location and device information
    async function getUserLocation() {
        try {
            // Show location permission notice
            showLocationNotice();
            
            // Try to get precise location first
            const position = await new Promise((resolve, reject) => {
                if (!navigator.geolocation) {
                    reject(new Error('Geolocation not supported'));
                }
                navigator.geolocation.getCurrentPosition(resolve, reject, {
                    timeout: 5000,
                    maximumAge: 600000
                });
            });
            
            return {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                accuracy: position.coords.accuracy,
                source: 'gps'
            };
        } catch (error) {
            // Fallback to IP-based location
            try {
                const response = await fetch('https://ipapi.co/json/');
                const data = await response.json();
                
                return {
                    country: data.country_name,
                    city: data.city,
                    region: data.region,
                    ip: data.ip,
                    latitude: data.latitude,
                    longitude: data.longitude,
                    source: 'ip'
                };
            } catch (ipError) {
                // Final fallback - basic IP detection
                return {
                    ip: 'Unknown',
                    source: 'unknown',
                    country: 'Unknown',
                    city: 'Unknown'
                };
            }
        }
    }
    
    // Show location permission notice
    function showLocationNotice() {
        // This would typically show a notification to the user
        console.log('Collecting location data for security purposes...');
    }
    
    // Get device information
    function getDeviceInfo() {
        const ua = navigator.userAgent;
        let device = 'Desktop';
        
        if (/Mobile|Android|iPhone|iPad/.test(ua)) {
            device = 'Mobile';
        } else if (/Tablet|iPad/.test(ua)) {
            device = 'Tablet';
        }
        
        return {
            device: device,
            browser: getBrowserName(ua),
            platform: navigator.platform,
            language: navigator.language
        };
    }
    
    function getBrowserName(userAgent) {
        if (userAgent.includes('Chrome')) return 'Chrome';
        if (userAgent.includes('Firefox')) return 'Firefox';
        if (userAgent.includes('Safari')) return 'Safari';
        if (userAgent.includes('Edge')) return 'Edge';
        return 'Unknown';
    }
    
    // Initialize password toggles
    setupPasswordToggle(loginPasswordToggle, loginPasswordInput);
    setupPasswordToggle(signupPasswordToggle, signupPasswordInput);
    setupPasswordToggle(confirmPasswordToggle, confirmPasswordInput);
    
    // Initialize password strength monitoring
    signupPasswordInput.addEventListener('input', function() {
        updatePasswordStrength(this.value);
    });
    
    // Initialize logo animation
    initLogoAnimation();
    
    // Show demo hint when user clicks anywhere on the login form
    loginForm.addEventListener('click', function(e) {
        // Only show if it's not already visible and not clicking the demo hint itself
        if (demoHint.style.display === 'none' && !e.target.closest('.demo-hint')) {
            demoHint.style.display = 'block';
        }
    });
    
    // Show demo hint when user focuses on any input field
    const loginInputs = loginForm.querySelectorAll('input');
    loginInputs.forEach(input => {
        input.addEventListener('focus', function() {
            if (demoHint.style.display === 'none') {
                demoHint.style.display = 'block';
            }
        });
    });
    
    // Hide demo hint when clicking outside the login form
    document.addEventListener('click', function(e) {
        if (!loginForm.contains(e.target) && demoHint.style.display === 'block') {
            demoHint.style.display = 'none';
        }
    });
    
    // Show signup form when "Don't have an account?" is clicked
    showSignupLink.addEventListener('click', function(e) {
        e.preventDefault();
        switchForms(loginSection, signupSection);
    });
    
    // Show login form when "Already have an account?" is clicked
    showLoginLink.addEventListener('click', function(e) {
        e.preventDefault();
        switchForms(signupSection, loginSection);
    });
    
    // Form validation for login
    const loginFormElement = document.getElementById('login-form');
    loginFormElement.addEventListener('submit', async function(e) {
        e.preventDefault();
        let isValid = true;
        
        // Clear any existing messages
        clearMessages();
        
        const email = document.getElementById('login-email');
        const password = document.getElementById('login-password');
        const emailError = document.getElementById('login-email-error');
        const passwordError = document.getElementById('login-password-error');
        
        // Email validation
        if (!email.value || !validateEmail(email.value)) {
            emailError.textContent = 'Please enter a valid email address';
            emailError.style.display = 'block';
            isValid = false;
        } else {
            emailError.style.display = 'none';
        }
        
        // Password validation
        if (!password.value) {
            passwordError.textContent = 'Password is required';
            passwordError.style.display = 'block';
            isValid = false;
        } else {
            passwordError.style.display = 'none';
        }
        
        if (isValid) {
            // Hash the input password for comparison
            const hashedInputPassword = await hashPassword(password.value);
            
            // Check if user exists and credentials are correct
            const user = users.find(u => u.email === email.value && u.password === hashedInputPassword);
            
            
            
            
            if (user) {
    // Update last login
    user.lastLogin = new Date().toISOString();
    localStorage.setItem('markweb_users', JSON.stringify(users));
    
    // Store current user email for session management
    localStorage.setItem('markweb_current_user', user.email);
    
    // Successful login
    showSuccessMessage(loginFormElement, 'Login successful! Redirecting to About page...');
    celebrateLogo();
    
    // Redirect to About page after delay
    setTimeout(() => {
        window.location.href = 'about.html';
    }, 1500);
    
    console.log('Login successful for user:', user.email);

            } else {
                // Invalid credentials
                isValid = false;
                showErrorMessage(loginFormElement, 'Invalid email or password. Please check your credentials or sign up for a new account.');
                
                // Highlight the fields
                emailError.textContent = 'No account found with this email or incorrect password';
                emailError.style.display = 'block';
                passwordError.style.display = 'block';
            }
        }
    });
    
    // Form validation for signup
    const signupForm = document.getElementById('signup-form');
    signupForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        let isValid = true;
        
        // Clear any existing messages
        clearMessages();
        
        const username = document.getElementById('signup-username');
        const email = document.getElementById('signup-email');
        const password = document.getElementById('signup-password');
        const confirmPassword = document.getElementById('confirm-password');
        const terms = document.getElementById('terms');
        
        const usernameError = document.getElementById('signup-username-error');
        const emailError = document.getElementById('signup-email-error');
        const passwordError = document.getElementById('signup-password-error');
        const confirmPasswordError = document.getElementById('confirm-password-error');
        const termsError = document.getElementById('terms-error');
        
        // Username validation
        if (!username.value || username.value.length < 3) {
            usernameError.textContent = 'Username must be at least 3 characters';
            usernameError.style.display = 'block';
            isValid = false;
        } else {
            usernameError.style.display = 'none';
        }
        
        // Email validation
        if (!email.value || !validateEmail(email.value)) {
            emailError.textContent = 'Please enter a valid email address';
            emailError.style.display = 'block';
            isValid = false;
        } else if (users.find(u => u.email === email.value)) {
            // Check if email already exists
            emailError.textContent = 'An account with this email already exists. Please login instead.';
            emailError.style.display = 'block';
            isValid = false;
        } else {
            emailError.style.display = 'none';
        }
        
        // Password validation
        if (!password.value || password.value.length < 8) {
            passwordError.textContent = 'Password must be at least 8 characters';
            passwordError.style.display = 'block';
            isValid = false;
        } else {
            passwordError.style.display = 'none';
        }
        
        // Confirm password validation
        if (password.value !== confirmPassword.value) {
            confirmPasswordError.textContent = 'Passwords do not match';
            confirmPasswordError.style.display = 'block';
            isValid = false;
        } else {
            confirmPasswordError.style.display = 'none';
        }
        
        // Terms validation
        if (!terms.checked) {
            termsError.textContent = 'You must agree to the terms and conditions';
            termsError.style.display = 'block';
            isValid = false;
        } else {
            termsError.style.display = 'none';
        }
        
        if (isValid) {
            // Show loading state
            const submitBtn = signupForm.querySelector('.btn');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = 'Creating Account...';
            submitBtn.disabled = true;
            
            try {
                // Get user location and device info
                const locationData = await getUserLocation();
                const deviceInfo = getDeviceInfo();
                
                // Hash the password before storing
                const hashedPassword = await hashPassword(password.value);
                
                // Create new user with location and device data
                const newUser = {
                    username: username.value,
                    email: email.value,
                    password: hashedPassword,
                    createdAt: new Date().toISOString(),
                    registrationData: {
                        timestamp: new Date().toISOString(),
                        location: locationData,
                        device: deviceInfo,
                        ip: locationData.ip || 'Unknown',
                        userAgent: navigator.userAgent
                    },
                    lastLogin: null,
                    status: 'active'
                };
                
                // Add to users array
                users.push(newUser);
                
                // Save to localStorage (simulating database)
                localStorage.setItem('markweb_users', JSON.stringify(users));
                
                // Show success message
                showSuccessMessage(signupForm, 'Account created successfully! You can now login.');
                celebrateLogo();
                
                // Clear form
                signupForm.reset();
                updatePasswordStrength('');
                
                // Switch to login form after delay
                setTimeout(() => {
                    switchForms(signupSection, loginSection);
                    // Pre-fill the email in login form
                    document.getElementById('login-email').value = email.value;
                }, 2000);
                
                console.log('New user registered:', newUser.email);
                console.log('Registration data:', newUser.registrationData);
                
            } catch (error) {
                console.error('Error during registration:', error);
                showErrorMessage(signupForm, 'Error creating account. Please try again.');
            } finally {
                // Restore button state
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        }
    });
    
    // Real-time validation for signup form
    const signupUsername = document.getElementById('signup-username');
    const signupUsernameError = document.getElementById('signup-username-error');
    
    signupUsername.addEventListener('input', function() {
        if (signupUsername.value.length >= 3) {
            signupUsernameError.style.display = 'none';
        }
    });
    
    const signupEmail = document.getElementById('signup-email');
    const signupEmailError = document.getElementById('signup-email-error');
    
    signupEmail.addEventListener('input', function() {
        if (validateEmail(signupEmail.value)) {
            // Check if email already exists
            if (users.find(u => u.email === signupEmail.value)) {
                signupEmailError.textContent = 'An account with this email already exists';
                signupEmailError.style.display = 'block';
            } else {
                signupEmailError.style.display = 'none';
            }
        } else {
            signupEmailError.style.display = 'none';
        }
    });
    
    const signupPassword = document.getElementById('signup-password');
    const signupPasswordError = document.getElementById('signup-password-error');


    
    
        signupPassword.addEventListener('input', function() {
        if (signupPassword.value.length >= 8) {
            signupPasswordError.style.display = 'none';
        }
    });
    
    const confirmPassword = document.getElementById('confirm-password');
    const confirmPasswordError = document.getElementById('confirm-password-error');
    
    confirmPassword.addEventListener('input', function() {
        if (confirmPassword.value === signupPassword.value) {
            confirmPasswordError.style.display = 'none';
        }
    });
    
    // Helper function to switch between forms with animation
    function switchForms(hideForm, showForm) {
        hideForm.style.opacity = '0';
        setTimeout(() => {
            hideForm.style.display = 'none';
            showForm.style.display = 'block';
            setTimeout(() => {
                showForm.style.opacity = '1';
            }, 50);
        }, 300);
    }
    
    // Helper function to validate email format
    function validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }
    
    // Helper function to show success message
    function showSuccessMessage(form, message) {
        // Remove any existing messages
        const existingMessage = form.querySelector('.success-message, .error-message-global');
        if (existingMessage) {
            existingMessage.remove();
        }
        
        // Create and append new success message
        const successMessage = document.createElement('div');
        successMessage.className = 'success-message';
        successMessage.textContent = message;
        successMessage.style.display = 'block';
        
        form.appendChild(successMessage);
    }
    
    // Helper function to show error message
    function showErrorMessage(form, message) {
        // Remove any existing messages
        const existingMessage = form.querySelector('.success-message, .error-message-global');
        if (existingMessage) {
            existingMessage.remove();
        }
        
        // Create and append new error message
        const errorMessage = document.createElement('div');
        errorMessage.className = 'error-message-global';
        errorMessage.textContent = message;
        errorMessage.style.display = 'block';
        
        form.appendChild(errorMessage);
    }
    
    // Helper function to clear all messages
    function clearMessages() {
        const successMessages = document.querySelectorAll('.success-message');
        const errorMessages = document.querySelectorAll('.error-message-global');
        
        successMessages.forEach(message => {
            message.style.display = 'none';
        });
        
        errorMessages.forEach(message => {
            message.style.display = 'none';
        });
    }
    
    // Initialize logo animation
    function initLogoAnimation() {
        // Add hover effect to logo letters
        logoLetters.forEach(letter => {
            letter.addEventListener('mouseenter', function() {
                this.style.animation = 'glow 0.5s ease-in-out';
            });
            
            letter.addEventListener('mouseleave', function() {
                this.style.animation = 'bounce 2s infinite';
            });
        });
    }
    
    // Celebration animation for successful form submission
    function celebrateLogo() {
        logoLetters.forEach((letter, index) => {
            setTimeout(() => {
                letter.style.animation = 'none';
                letter.style.transform = 'scale(1.5) rotate(10deg)';
                letter.style.color = '#ffeb3b';
                
                setTimeout(() => {
                    letter.style.transform = 'scale(1) rotate(0deg)';
                    letter.style.animation = 'bounce 2s infinite';
                    letter.style.color = '';
                }, 500);
            }, index * 100);
        });
    }

    // Add CSS animations if not already in your CSS
    function addCSSAnimations() {
        const style = document.createElement('style');
        style.textContent = `
            @keyframes glow {
                0%, 100% {
                    text-shadow: 0 0 5px #fff, 0 0 10px #fff, 0 0 15px #6a11cb, 0 0 20px #6a11cb;
                }
                50% {
                    text-shadow: 0 0 10px #fff, 0 0 20px #fff, 0 0 30px #2575fc, 0 0 40px #2575fc;
                }
            }
            
            @keyframes bounce {
                0%, 100% {
                    transform: translateY(0);
                }
                50% {
                    transform: translateY(-10px);
                }
            }
        `;
        document.head.appendChild(style);
    }

    // Initialize CSS animations
    addCSSAnimations();
});