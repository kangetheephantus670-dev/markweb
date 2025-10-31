// Set current date and time
document.addEventListener('DOMContentLoaded', function() {
    // Set submission date
    const now = new Date();
    const submissionDate = document.getElementById('submission-date');
    submissionDate.textContent = now.toLocaleString();
    
    // Add animation to success icon
    animateSuccessIcon();
    
    // Add confetti effect
    createConfetti();
    
    // Add print functionality enhancement
    enhancePrintFunctionality();
    
    // Add auto-redirect option
    setupAutoRedirect();
});

function animateSuccessIcon() {
    const successIcon = document.querySelector('.success-icon');
    successIcon.style.transform = 'scale(0) rotate(-180deg)';
    successIcon.style.opacity = '0';
    
    setTimeout(() => {
        successIcon.style.transition = 'all 0.8s cubic-bezier(0.68, -0.55, 0.265, 1.55)';
        successIcon.style.transform = 'scale(1) rotate(0deg)';
        successIcon.style.opacity = '1';
    }, 300);
}

function createConfetti() {
    const colors = ['#667eea', '#764ba2', '#27ae60', '#e74c3c', '#f39c12', '#3498db'];
    const confettiCount = 100;
    
    for (let i = 0; i < confettiCount; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        confetti.style.cssText = `
            position: fixed;
            width: 10px;
            height: 10px;
            background: ${colors[Math.floor(Math.random() * colors.length)]};
            top: -10px;
            left: ${Math.random() * 100}vw;
            opacity: ${Math.random() * 0.5 + 0.5};
            border-radius: ${Math.random() > 0.5 ? '50%' : '0'};
            animation: fall linear forwards;
            animation-duration: ${Math.random() * 3 + 2}s;
            z-index: 9999;
        `;
        
        document.body.appendChild(confetti);
        
        // Remove confetti after animation
        setTimeout(() => {
            confetti.remove();
        }, 5000);
    }
    
    // Add confetti animation styles
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fall {
            to {
                transform: translateY(100vh) rotate(${Math.random() * 360}deg);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);
}

function enhancePrintFunctionality() {
    // Override window.print to provide better print experience
    const originalPrint = window.print;
    window.print = function() {
        // Add print-specific styles
        const printStyle = document.createElement('style');
        printStyle.textContent = `
            @media print {
                body {
                    background: white !important;
                    color: black !important;
                }
                .success-card {
                    box-shadow: none !important;
                    background: white !important;
                }
                .action-buttons {
                    display: none !important;
                }
                .navigation {
                    display: none !important;
                }
                .footer {
                    display: none !important;
                }
            }
        `;
        document.head.appendChild(printStyle);
        
        // Call original print function
        originalPrint.call(window);
        
        // Remove print styles after printing
        setTimeout(() => {
            printStyle.remove();
        }, 1000);
    };
}

function setupAutoRedirect() {
    // Optional: Auto-redirect to homepage after 30 seconds
    const redirectTime = 30000; // 30 seconds
    let timeLeft = redirectTime / 1000;
    
    const redirectMessage = document.createElement('div');
    redirectMessage.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: rgba(255, 255, 255, 0.9);
        padding: 10px 15px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        font-size: 0.9rem;
        z-index: 1000;
    `;
    redirectMessage.innerHTML = `Auto-redirect to homepage in <span id="countdown">${timeLeft}</span> seconds`;
    
    document.body.appendChild(redirectMessage);
    
    const countdownElement = document.getElementById('countdown');
    const countdownInterval = setInterval(() => {
        timeLeft--;
        countdownElement.textContent = timeLeft;
        
        if (timeLeft <= 0) {
            clearInterval(countdownInterval);
            redirectMessage.remove();
            window.location.href = 'index.html';
        }
    }, 1000);
    
    // Allow user to cancel auto-redirect
    redirectMessage.addEventListener('click', function() {
        clearInterval(countdownInterval);
        redirectMessage.remove();
        
        // Show cancellation message
        const cancelMessage = document.createElement('div');
        cancelMessage.style.cssText = redirectMessage.style.cssText;
        cancelMessage.textContent = 'Auto-redirect cancelled';
        document.body.appendChild(cancelMessage);
        
        setTimeout(() => {
            cancelMessage.remove();
        }, 2000);
    });
}

// Additional utility functions
function downloadConfirmation() {
    const confirmationData = {
        confirmationId: 'MWB-2024-001234',
        submissionDate: new Date().toLocaleString(),
        status: 'Completed'
    };
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(confirmationData, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "markweb-confirmation.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
}

function shareConfirmation() {
    if (navigator.share) {
        navigator.share({
            title: 'MARKWEB Registration Confirmation',
            text: 'I just completed my registration with MARKWEB!',
            url: window.location.href
        })
        .catch(error => console.log('Error sharing:', error));
    } else {
        alert('Web Share API not supported in your browser. You can copy the URL manually.');
    }
}



function printConfirmation() {
    // Create a print-friendly version of the confirmation
    const printContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>MARKWEB - Registration Confirmation</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    line-height: 1.6;
                    color: #333;
                    max-width: 800px;
                    margin: 0 auto;
                    padding: 20px;
                }
                .header {
                    text-align: center;
                    border-bottom: 3px solid #667eea;
                    padding-bottom: 20px;
                    margin-bottom: 30px;
                }
                .header h1 {
                    color: #27ae60;
                    margin-bottom: 10px;
                }
                .confirmation-details {
                    background: #f8f9fa;
                    padding: 20px;
                    margin: 20px 0;
                    border-radius: 8px;
                }
                .detail-item {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 10px;
                    padding-bottom: 10px;
                    border-bottom: 1px solid #ddd;
                }
                .detail-item:last-child {
                    border-bottom: none;
                }
                .next-steps {
                    background: #e8f4f8;
                    padding: 20px;
                    border-radius: 8px;
                    margin: 20px 0;
                }
                .footer {
                    text-align: center;
                    margin-top: 30px;
                    padding-top: 20px;
                    border-top: 2px solid #667eea;
                    color: #666;
                }
                @media print {
                    .no-print { display: none; }
                    body { font-size: 12pt; }
                }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>MARKWEB</h1>
                <h2>Registration Confirmation</h2>
                <p><strong>Confirmation ID:</strong> MWB-2024-001234</p>
            </div>

            <div class="confirmation-details">
                <h3>Submission Details</h3>
                <div class="detail-item">
                    <strong>Confirmation ID:</strong>
                    <span>MWB-2024-001234</span>
                </div>
                <div class="detail-item">
                    <strong>Submission Date:</strong>
                    <span>${new Date().toLocaleString()}</span>
                </div>
                <div class="detail-item">
                    <strong>Status:</strong>
                    <span style="color: #27ae60; font-weight: bold;">Completed</span>
                </div>
            </div>

            <div class="next-steps">
                <h3>What's Next?</h3>
                <ul>
                    <li>You will receive a confirmation email shortly</li>
                    <li>Our team will review your application within 2-3 business days</li>
                    <li>You can track your application status using your Confirmation ID</li>
                    <li>For any queries, contact us at support@markweb.com</li>
                </ul>
            </div>

            <div class="contact-info">
                <h3>Contact Information</h3>
                <p><strong>Email:</strong> support@markweb.com</p>
                <p><strong>Phone:</strong> +254792048768</p>
                <p><strong>Website:</strong> www.markweb.com</p>
            </div>

            <div class="footer">
                <p>&copy; 2025 MARKWEB. All rights reserved.</p>
                <p>This is an automated confirmation. Please keep this for your records.</p>
            </div>
        </body>
        </html>
    `;

    // Open print window
    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
    
    // Wait for content to load then print
    printWindow.onload = function() {
        printWindow.focus();
        printWindow.print();
        // Optional: Close window after printing
        // printWindow.close();
    };
}
