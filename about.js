document.addEventListener('DOMContentLoaded', function() {
    const profileIcon = document.getElementById('profile-icon');
    const profileDropdown = document.getElementById('profile-dropdown');
    const editProfileBtn = document.getElementById('edit-profile-btn');
    const profileModal = document.getElementById('profile-modal');
    const closeModal = document.querySelector('.close-modal');
    const cancelEdit = document.getElementById('cancel-edit');
    const profileForm = document.getElementById('profile-form');

    // Load user profile data
    let userProfile = JSON.parse(localStorage.getItem('markweb_user_profile')) || {
        name: 'John Doe',
        email: 'john@example.com',
        username: 'johndoe',
        joined: 'January 2024',
        password: '' // In real app, this would be hashed
    };

    // Load current user data from login if available
    function loadCurrentUserData() {
        const users = JSON.parse(localStorage.getItem('markweb_users')) || [];
        const currentUserEmail = localStorage.getItem('markweb_current_user');
        
        if (currentUserEmail && users.length > 0) {
            const currentUser = users.find(user => user.email === currentUserEmail);
            if (currentUser) {
                userProfile.name = currentUser.username || 'User';
                userProfile.email = currentUser.email;
                userProfile.username = currentUser.username || 'user';
                userProfile.joined = new Date(currentUser.createdAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long'
                });
                saveProfileData();
            }
        }
        
        updateProfileDisplay();
    }

    // Update profile display
    function updateProfileDisplay() {
        document.getElementById('profile-name').textContent = userProfile.name;
        document.getElementById('profile-email').textContent = userProfile.email;
        document.getElementById('profile-username').textContent = userProfile.username;
        document.getElementById('profile-joined').textContent = userProfile.joined;

        // Update form values
        document.getElementById('edit-name').value = userProfile.name;
        document.getElementById('edit-email').value = userProfile.email;
        document.getElementById('edit-username').value = userProfile.username;
    }

    // Save profile data
    function saveProfileData() {
        localStorage.setItem('markweb_user_profile', JSON.stringify(userProfile));
    }

    // Toggle profile dropdown
    profileIcon.addEventListener('click', function(e) {
        e.stopPropagation();
        profileDropdown.classList.toggle('active');
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', function(e) {
        if (!profileDropdown.contains(e.target) && !profileIcon.contains(e.target)) {
            profileDropdown.classList.remove('active');
        }
    });

    // Open edit profile modal
    editProfileBtn.addEventListener('click', function() {
        profileModal.style.display = 'block';
        profileDropdown.classList.remove('active');
    });

    // Close modal functions
    function closeProfileModal() {
        profileModal.style.display = 'none';
        // Reset form to current values
        updateProfileDisplay();
        document.getElementById('edit-password').value = '';
    }

    closeModal.addEventListener('click', closeProfileModal);
    cancelEdit.addEventListener('click', closeProfileModal);

    // Close modal when clicking outside
    window.addEventListener('click', function(e) {
        if (e.target === profileModal) {
            closeProfileModal();
        }
    });

    // Handle profile form submission
    profileForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const formData = new FormData(profileForm);
        const newName = formData.get('name');
        const newEmail = formData.get('email');
        const newUsername = formData.get('username');
        const newPassword = formData.get('password');

        // Update user profile
        userProfile.name = newName;
        userProfile.email = newEmail;
        userProfile.username = newUsername;

        // Handle password change if provided
        if (newPassword && newPassword.trim() !== '') {
            // In a real app, you would hash the password here
            userProfile.password = newPassword;
            showNotification('Password updated successfully!', 'success');
        }

        // Update user data in the main users array if email matches
        const users = JSON.parse(localStorage.getItem('markweb_users')) || [];
        const currentUserEmail = localStorage.getItem('markweb_current_user');
        
        if (currentUserEmail && users.length > 0) {
            const userIndex = users.findIndex(user => user.email === currentUserEmail);
            if (userIndex !== -1) {
                users[userIndex].username = newUsername;
                // If email is changed, update the current user reference
                if (newEmail !== currentUserEmail) {
                    users[userIndex].email = newEmail;
                    localStorage.setItem('markweb_current_user', newEmail);
                }
                localStorage.setItem('markweb_users', JSON.stringify(users));
            }
        }

        saveProfileData();
        updateProfileDisplay();
        closeProfileModal();
        
        showNotification('Profile updated successfully!', 'success');
    });

    // Show notification
    function showNotification(message, type = 'info') {
        // Remove existing notifications
        const existingNotification = document.querySelector('.notification');
        if (existingNotification) {
            existingNotification.remove();
        }
        
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 8px;
            color: white;
            font-weight: 500;
            z-index: 3000;
            animation: slideInRight 0.3s ease-out;
            max-width: 300px;
        `;
        
        if (type === 'success') {
            notification.style.background = '#27ae60';
        } else if (type === 'error') {
            notification.style.background = '#e74c3c';
        } else {
            notification.style.background = '#3498db';
        }
        
        document.body.appendChild(notification);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOutRight 0.3s ease-in';
                setTimeout(() => notification.remove(), 300);
            }
        }, 3000);
    }

    // Add CSS animations for notifications
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideInRight {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        
        @keyframes slideOutRight {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);

    // Animate stats numbers
    function animateStats() {
        const stats = {
            'users-count': 1500,
            'security-count': 99.9,
            'support-count': 24,
            'countries-count': 67
        };

        Object.keys(stats).forEach(statId => {
            const element = document.getElementById(statId);
            const target = stats[statId];
            let current = 0;
            const increment = target / 50;
            const timer = setInterval(() => {
                current += increment;
                if (current >= target) {
                    current = target;
                    clearInterval(timer);
                }
                if (statId === 'security-count') {
                    element.textContent = current.toFixed(1) + '%';
                } else if (statId === 'support-count') {
                    element.textContent = Math.floor(current) + '/7';
                } else if (statId === 'countries-count') {
                    element.textContent = Math.floor(current) + '+';
                } else {
                    element.textContent = Math.floor(current) + '+';
                }
            }, 50);
        });
    }

    // Initialize
    loadCurrentUserData();
    animateStats();

    // Add intersection observer for stats animation
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateStats();
                observer.unobserve(entry.target);
            }
        });
    });

    const statsSection = document.querySelector('.stats-section');
    if (statsSection) {
        observer.observe(statsSection);
    }
});

