document.addEventListener('DOMContentLoaded', function() {
    console.log('Registration form loaded');
    
    let currentStep = 1;
    const totalSteps = 4;
    
    // Create completion indicator
    createCompletionIndicator();
    
    // Initialize event listeners
    initializeEventListeners();
    
    function createCompletionIndicator() {
        const indicator = document.createElement('div');
        indicator.className = 'completion-indicator';
        indicator.innerHTML = `
            <div class="completion-circle">
                <div class="completion-bg"></div>
                <div class="completion-progress" id="completion-progress"></div>
                <div class="completion-text">
                    <span class="completion-percent" id="completion-percent">0%</span>
                    <span>Complete</span>
                </div>
            </div>
        `;
        document.body.appendChild(indicator);
    }
    
    function initializeEventListeners() {
        // Next buttons
        document.querySelectorAll('.btn-next').forEach(button => {
            button.addEventListener('click', function(e) {
                e.preventDefault();
                const nextStep = parseInt(this.getAttribute('data-next'));
                goToStep(nextStep);
            });
        });
        
        // Previous buttons
        document.querySelectorAll('.btn-prev').forEach(button => {
            button.addEventListener('click', function(e) {
                e.preventDefault();
                const prevStep = parseInt(this.getAttribute('data-prev'));
                goToStep(prevStep);
            });
        });
        
        // Add experience button
        document.getElementById('add-experience').addEventListener('click', function(e) {
            e.preventDefault();
            addExperienceEntry();
        });
        
        // Form submission - SIMPLIFIED
        document.getElementById('comprehensive-form').addEventListener('submit', function(e) {
            e.preventDefault();
            console.log('Form submission intercepted');
            submitForm();
        });
        
        // Track input changes for completion percentage
        document.querySelectorAll('input, select, textarea').forEach(field => {
            field.addEventListener('input', updateCompletionPercentage);
            field.addEventListener('change', updateCompletionPercentage);
        });
    }
    
    function goToStep(step) {
        console.log('Going to step:', step);
        
        // Validate current step before proceeding
        if (step > currentStep && !validateCurrentStep()) {
            alert('Please fill all required fields before proceeding.');
            return;
        }
        
        // Hide all steps
        document.querySelectorAll('.form-step').forEach(stepElement => {
            stepElement.classList.remove('active');
        });
        
        // Show target step
        const targetStep = document.getElementById(`step-${step}`);
        if (targetStep) {
            targetStep.classList.add('active');
            currentStep = step;
            
            // Update progress bar
            updateProgressBar();
            
            // Update completion percentage
            updateCompletionPercentage();
            
            // Update review section if we're on step 4
            if (step === 4) {
                updateReviewSection();
            }
            
            console.log('Successfully moved to step:', step);
        }
    }
    
    function validateCurrentStep() {
        const currentStepElement = document.getElementById(`step-${currentStep}`);
        const requiredFields = currentStepElement.querySelectorAll('[required]');
        
        for (let field of requiredFields) {
            if (field.type === 'radio') {
                // Check radio group
                const radioName = field.name;
                const radioGroup = document.querySelectorAll(`input[name="${radioName}"]:checked`);
                if (radioGroup.length === 0) {
                    return false;
                }
            } else if (!field.value.trim()) {
                return false;
            }
        }
        
        return true;
    }
    
    function updateProgressBar() {
        document.querySelectorAll('.progress-step').forEach((step, index) => {
            const stepNumber = index + 1;
            if (stepNumber <= currentStep) {
                step.classList.add('active');
            } else {
                step.classList.remove('active');
            }
        });
    }
    
    function updateCompletionPercentage() {
        let completed = 0;
        let total = 0;
        
        // Count all required fields across all steps
        for (let step = 1; step <= totalSteps; step++) {
            const stepElement = document.getElementById(`step-${step}`);
            if (stepElement) {
                const requiredFields = stepElement.querySelectorAll('[required]');
                const processedRadioGroups = new Set();
                
                requiredFields.forEach(field => {
                    if (field.type === 'radio') {
                        const radioName = field.name;
                        if (!processedRadioGroups.has(radioName)) {
                            processedRadioGroups.add(radioName);
                            total++;
                            const isChecked = document.querySelector(`input[name="${radioName}"]:checked`);
                            if (isChecked) completed++;
                        }
                    } else {
                        total++;
                        if (field.value.trim()) completed++;
                    }
                });
            }
        }
        
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
        
        // Update display
        const completionPercent = document.getElementById('completion-percent');
        const progressCircle = document.getElementById('completion-progress');
        
        if (completionPercent) {
            completionPercent.textContent = `${percentage}%`;
        }
        
        if (progressCircle) {
            progressCircle.style.background = `conic-gradient(#667eea ${percentage}%, #e0e0e0 ${percentage}%)`;
        }
    }
    
    function addExperienceEntry() {
        const experienceEntries = document.getElementById('experience-entries');
        const entryCount = document.querySelectorAll('.experience-entry').length;
        
        const newEntry = document.createElement('div');
        newEntry.className = 'experience-entry';
        newEntry.innerHTML = `
            <div class="entry-header">
                <h4>Experience #${entryCount + 1}</h4>
                <button type="button" class="btn-remove-entry">Remove</button>
            </div>
            <div class="form-grid">
                <div class="form-group">
                    <label>Job Title <span class="required">*</span></label>
                    <input type="text" name="experience[${entryCount}][jobTitle]" required placeholder="e.g., Software Engineer">
                </div>
                <div class="form-group">
                    <label>Company <span class="required">*</span></label>
                    <input type="text" name="experience[${entryCount}][company]" required placeholder="Company name">
                </div>
                <div class="form-group">
                    <label>Start Date <span class="required">*</span></label>
                    <input type="month" name="experience[${entryCount}][startDate]" required>
                </div>
                <div class="form-group">
                    <label>End Date</label>
                    <input type="month" name="experience[${entryCount}][endDate]">
                    <label class="checkbox-inline">
                        <input type="checkbox" name="experience[${entryCount}][current]" value="true">
                        <span class="checkbox-custom small"></span>
                        Currently working here
                    </label>
                </div>
                <div class="form-group full-width">
                    <label>Responsibilities</label>
                    <textarea name="experience[${entryCount}][responsibilities]" rows="3" placeholder="Describe your key responsibilities"></textarea>
                </div>
            </div>
        `;
        
        experienceEntries.appendChild(newEntry);
        
        // Add event listener to remove button
        newEntry.querySelector('.btn-remove-entry').addEventListener('click', function() {
            newEntry.remove();
            updateRemoveButtons();
            updateCompletionPercentage();
        });
        
        // Add input listeners for completion tracking
        newEntry.querySelectorAll('input, textarea').forEach(field => {
            field.addEventListener('input', updateCompletionPercentage);
        });
        
        updateRemoveButtons();
        updateCompletionPercentage();
    }
    
    function updateRemoveButtons() {
        const entries = document.querySelectorAll('.experience-entry');
        const removeButtons = document.querySelectorAll('.btn-remove-entry');
        
        removeButtons.forEach(button => {
            button.style.display = entries.length > 1 ? 'block' : 'none';
        });
    }
    
    function updateReviewSection() {
        // Get form data
        const formData = collectFormData();
        
        // Personal Information
        const personalHTML = `
            <div><strong>Name:</strong> ${formData.fullName || 'Not provided'}</div>
            <div><strong>Email:</strong> ${formData.email || 'Not provided'}</div>
            <div><strong>Phone:</strong> ${formData.phone || 'Not provided'}</div>
            <div><strong>Gender:</strong> ${formData.gender || 'Not provided'}</div>
            <div><strong>Address:</strong> ${formData.address || 'Not provided'}</div>
        `;
        document.getElementById('review-personal').innerHTML = personalHTML;
        
        // Education
        const educationHTML = `
            <div><strong>Education Level:</strong> ${formData.educationLevel || 'Not provided'}</div>
            <div><strong>Field of Study:</strong> ${formData.fieldStudy || 'Not provided'}</div>
            <div><strong>Institution:</strong> ${formData.institution || 'Not provided'}</div>
            <div><strong>Graduation Year:</strong> ${formData.graduationYear || 'Not provided'}</div>
        `;
        document.getElementById('review-education').innerHTML = educationHTML;
        
        // Experience
        document.getElementById('review-experience').innerHTML = formData.experienceHTML || 'No experience provided';
    }
    
    // SIMPLIFIED SUBMIT FUNCTION - GUARANTEED TO REDIRECT
    function submitForm() {
        console.log('SUBMIT FORM FUNCTION CALLED');
        
        // Simple validation - check if we're on step 4
        if (currentStep !== 4) {
            alert('Please complete all form steps before submitting.');
            return;
        }
        
        const submitBtn = document.querySelector('.btn-submit');
        const originalText = submitBtn.textContent;
        
        submitBtn.textContent = 'Submitting...';
        submitBtn.disabled = true;
        
        console.log('Starting submission process...');
        
        // Short delay to show loading state, then redirect
        setTimeout(() => {
            try {
                // Get form data
                const formData = collectFormData();
                console.log('Form data collected:', formData);
                
                // Store data for success page
                localStorage.setItem('registrationData', JSON.stringify(formData));
                
                // Get email for URL parameter
                const userEmail = document.getElementById('email')?.value || 'user@example.com';
                console.log('User email:', userEmail);
                
                // REDIRECT TO SUCCESS PAGE
                console.log('Redirecting to success.html...');
                window.location.href = `success.html?email=${encodeURIComponent(userEmail)}`;
                
            } catch (error) {
                console.error('Error during submission:', error);
                alert('There was an error submitting your form. Please try again.');
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        }, 1500);
    }
    
    function collectFormData() {
        const data = {};
        
        // Collect basic form data
        data.fullName = document.getElementById('full-name')?.value || 'Not provided';
        data.email = document.getElementById('email')?.value || 'Not provided';
        data.phone = document.getElementById('phone')?.value || 'Not provided';
        data.address = document.getElementById('address')?.value || 'Not provided';
        
        // Get gender from radio buttons
        const genderRadio = document.querySelector('input[name="gender"]:checked');
        data.gender = genderRadio ? genderRadio.value : 'Not provided';
        
        // Get education data
        data.educationLevel = document.getElementById('education-level')?.value || 'Not provided';
        data.fieldStudy = document.getElementById('field-study')?.value || 'Not provided';
        data.institution = document.getElementById('institution')?.value || 'Not provided';
        data.graduationYear = document.getElementById('graduation-year')?.value || 'Not provided';
        
        // Collect experience data
        const experienceEntries = document.querySelectorAll('.experience-entry');
        if (experienceEntries.length > 0) {
            let experienceHTML = '';
            
            experienceEntries.forEach((entry, index) => {
                const jobTitle = entry.querySelector('[name*="jobTitle"]')?.value || 'Not provided';
                const company = entry.querySelector('[name*="company"]')?.value || 'Not provided';
                const startDate = entry.querySelector('[name*="startDate"]')?.value || 'Not provided';
                const endDate = entry.querySelector('[name*="endDate"]')?.value || 'Not provided';
                const current = entry.querySelector('[name*="current"]')?.checked || false;
                const responsibilities = entry.querySelector('[name*="responsibilities"]')?.value || 'Not provided';
                
                experienceHTML += `
                    <div style="margin-bottom: 15px; padding: 10px; background: #f8f9fa; border-radius: 5px;">
                        <strong>Experience #${index + 1}:</strong><br>
                        ${jobTitle} at ${company}<br>
                        ${startDate} to ${current ? 'Present' : endDate}<br>
                        <strong>Responsibilities:</strong> ${responsibilities}
                    </div>
                `;
            });
            
            data.experienceHTML = experienceHTML;
        }
        
        return data;
    }
    
    // Initialize
    updateProgressBar();
    updateCompletionPercentage();
});