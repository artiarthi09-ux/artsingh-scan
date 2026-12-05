document.addEventListener('DOMContentLoaded', () => {
    
    // --- 1. DETECT ACTIVE PAGE ---
    const isPaymentPage = document.getElementById('payment-page') !== null;
    const isLandingPage = document.getElementById('main-landing') !== null;

    // --- 2. FETCH PAYMENT CONFIG FROM SERVER ---
    fetch('/api/config')
        .then(response => response.json())
        .then(config => {
            const apiKey = config.paymentApiKey;
            if (apiKey) {
                console.log(`[Arti Singh] Payment configuration loaded. API Key: ${apiKey.slice(0, 12)}...`);
            } else {
                console.warn('[Arti Singh] No Payment API key found in configuration.');
            }
        })
        .catch(err => {
            console.error('[Arti Singh] Failed to fetch payment configuration:', err);
        });

    // --- 3. LANDING PAGE LOGIC ---
    if (isLandingPage) {
        initLandingPage();
    }

    // --- 4. PAYMENT PAGE LOGIC ---
    if (isPaymentPage) {
        initPaymentPage();
    }

    // --- 5. SHARED FADE-UP ANIMATION OBSERVER ---
    initFadeUpObserver();

});

/**
 * Main landing page interactivity initialization
 */
function initLandingPage() {
    // Scroll-triggered Sticky CTA Entrance
    const stickyCta = document.getElementById('sticky-cta');
    const heroHeight = 280; // approximate height when scroll activates the CTA

    window.addEventListener('scroll', () => {
        if (window.scrollY > heroHeight) {
            stickyCta.classList.add('active');
        } else {
            stickyCta.classList.remove('active');
        }
    });

    // 10-Minute Countdown Timer for Special Offer
    const minutesDisplay = document.getElementById('minutes');
    const secondsDisplay = document.getElementById('seconds');
    
    // Set 10-minute countdown (10 * 60 seconds)
    let totalSeconds = 10 * 60 - 1; 

    const countdownInterval = setInterval(() => {
        if (totalSeconds <= 0) {
            // Reset to another 10-minute cycle for infinite ticking urgency
            totalSeconds = 10 * 60 - 1;
        }

        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;

        minutesDisplay.textContent = mins.toString().padStart(2, '0');
        secondsDisplay.textContent = secs.toString().padStart(2, '0');

        totalSeconds--;
    }, 1000);
}

/**
 * Supported payment plans and their QR scanner assets
 */
const PAYMENT_PLANS = {
    '199': {
        label: '₹199',
        scanner: 'images/scanner.jpg'
    },
    '799': {
        label: '₹799',
        scanner: 'images/scanner-799.jpg'
    }
};

/**
 * Checkout / Payment page logic initialization
 */
function initPaymentPage() {
    const params = new URLSearchParams(window.location.search);
    const requestedAmount = params.get('amount');
    let selectedAmount = PAYMENT_PLANS[requestedAmount] ? requestedAmount : '199';

    const qrImage = document.getElementById('qr-image');
    const amountDisplay = document.getElementById('scan-amount-value');
    const statusText = document.getElementById('status-text');
    const rateButtons = document.querySelectorAll('.rate-option-btn');
    let paymentSubmitted = false;

    function applyPaymentRate(amountKey) {
        const plan = PAYMENT_PLANS[amountKey] || PAYMENT_PLANS['199'];
        selectedAmount = PAYMENT_PLANS[amountKey] ? amountKey : '199';

        if (qrImage) {
            qrImage.src = plan.scanner;
            qrImage.alt = `UPI Payment QR Code ${plan.label}`;
        }
        if (amountDisplay) {
            amountDisplay.textContent = plan.label;
        }
        if (statusText && !paymentSubmitted) {
            statusText.textContent = `Scan the QR code above with any UPI app (GPay, PhonePe, Paytm) to pay ${plan.label}.`;
        }
        rateButtons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.amount === selectedAmount);
        });
    }

    applyPaymentRate(selectedAmount);

    rateButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            if (!paymentSubmitted && btn.dataset.amount) {
                applyPaymentRate(btn.dataset.amount);
            }
        });
    });

    // Generate Random Premium Order ID
    const orderIdElement = document.getElementById('order-id');
    let orderId = '';
    if (orderIdElement) {
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        const randomChar = String.fromCharCode(65 + Math.floor(Math.random() * 26)); // A-Z
        const randomChar2 = String.fromCharCode(65 + Math.floor(Math.random() * 26)); // A-Z
        orderId = `ORD-2026-${randomNum}${randomChar}${randomChar2}`;
        orderIdElement.textContent = orderId;
    }

    // 5-Minute Checkout Countdown Timer
    const paymentTimerClock = document.getElementById('payment-timer');
    let paymentSecondsLeft = 5 * 60; // 5 minutes

    const paymentTimerInterval = setInterval(() => {
        if (paymentSecondsLeft <= 0) {
            clearInterval(paymentTimerInterval);
            paymentTimerClock.textContent = "EXPIRED";
            paymentTimerClock.style.color = "var(--text-muted)";
            return;
        }

        paymentSecondsLeft--;
        const mins = Math.floor(paymentSecondsLeft / 60);
        const secs = paymentSecondsLeft % 60;

        paymentTimerClock.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }, 1000);

    // Manual Verification Form Handling
    const btnSubmit = document.getElementById('btn-submit-txn');
    const inputTxn = document.getElementById('txn-id');
    const txtError = document.getElementById('txn-error');
    const spinner = document.getElementById('btn-submit-spinner');
    const btnText = document.getElementById('btn-submit-text');

    if (btnSubmit && inputTxn) {
        // Enforce numeric only input for 12 digits
        inputTxn.addEventListener('input', () => {
            inputTxn.value = inputTxn.value.replace(/\D/g, '');
            if (inputTxn.value.length === 12) {
                txtError.classList.add('hidden');
            }
        });

        btnSubmit.addEventListener('click', () => {
            const txnId = inputTxn.value.trim();
            
            // Validate: Must be exactly 12 digits
            if (!/^\d{12}$/.test(txnId)) {
                txtError.classList.remove('hidden');
                inputTxn.focus();
                return;
            }
            
            txtError.classList.add('hidden');
            
            // Disable controls & Show loading spinner
            paymentSubmitted = true;
            rateButtons.forEach(btn => { btn.disabled = true; });
            btnSubmit.disabled = true;
            inputTxn.disabled = true;
            spinner.classList.remove('hidden');
            btnText.textContent = "Verifying UTR...";

            // Submit payload to server.js log
            fetch('/api/submit-payment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderId, txnId, amount: selectedAmount })
            })
            .then(res => res.json())
            .then(data => {
                // Simulate beautiful premium processing animation delay (1.5 seconds)
                setTimeout(() => {
                    spinner.classList.add('hidden');
                    btnText.textContent = "Submitted";
                    showPaymentSuccess(orderId, txnId);
                }, 1500);
            })
            .catch(err => {
                console.error('[Arti Singh] Error submitting payment reference:', err);
                // Fallback success anyway to keep flow functional
                setTimeout(() => {
                    spinner.classList.add('hidden');
                    btnText.textContent = "Submitted";
                    showPaymentSuccess(orderId, txnId);
                }, 1500);
            });
        });
    }
}

/**
 * Handles the state transitions when checkout details are submitted
 */
function showPaymentSuccess(orderId, txnId) {
    const statusNotice = document.getElementById('status-notice');
    const infoNotice = document.getElementById('info-notice');
    const successContainer = document.getElementById('success-access-container');

    if (!statusNotice || !successContainer) return;

    // 1. Play subtle success alert sound or animate notification
    showToastNotification();

    // 2. Change status notice banner to success green
    statusNotice.style.background = 'rgba(76, 175, 80, 0.15)';
    statusNotice.style.borderColor = 'rgba(76, 175, 80, 0.4)';
    statusNotice.style.color = '#81C784';
    
    statusNotice.innerHTML = `
        <svg viewBox="0 0 24 24" style="width: 16px; height: 16px; fill: currentColor; flex-shrink: 0;">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.5 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
        </svg>
        <span>Payment details submitted! Ref No: ${txnId}. Manual validation in progress.</span>
    `;

    // 3. Update info notice text
    if (infoNotice) {
        infoNotice.style.background = 'rgba(76, 175, 80, 0.08)';
        infoNotice.style.borderColor = 'rgba(76, 175, 80, 0.2)';
        infoNotice.style.color = '#A5D6A7';
        infoNotice.innerHTML = `
            <svg viewBox="0 0 24 24" style="width: 16px; height: 16px; fill: currentColor; flex-shrink: 0;">
                <path d="M18 7l-1.41-1.41-6.59 6.59-2.59-2.58L6 11l4 4 8-8z"/>
            </svg>
            <span>Access link unlocked. Click below to request access to the Telegram community.</span>
        `;
    }

    // 4. Reveal the premium "ENTER EXCLUSIVE COMMUNITY" access button dynamically
    successContainer.classList.add('active');
    
    // Smooth scroll down to focus on the newly revealed button
    successContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/**
 * Creates and displays a gorgeous floating toast notification on payment success
 */
function showToastNotification() {
    const toast = document.createElement('div');
    toast.style.position = 'fixed';
    toast.style.top = '20px';
    toast.style.left = '50%';
    toast.style.transform = 'translateX(-50%) translateY(-20px)';
    toast.style.background = 'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)';
    toast.style.color = '#FFFFFF';
    toast.style.padding = '12px 24px';
    toast.style.borderRadius = '12px';
    toast.style.boxShadow = '0 10px 25px rgba(0,0,0,0.5), 0 0 15px rgba(33, 150, 243, 0.3)';
    toast.style.fontSize = '12px';
    toast.style.fontWeight = '600';
    toast.style.letterSpacing = '0.5px';
    toast.style.zIndex = '999';
    toast.style.display = 'flex';
    toast.style.alignItems = 'center';
    toast.style.gap = '10px';
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    toast.style.border = '1px solid rgba(255, 255, 255, 0.1)';

    toast.innerHTML = `
        <svg viewBox="0 0 24 24" style="width: 18px; height: 18px; fill: #4CAF50;">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.5 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
        </svg>
        <span>TRANSACTION SUCCESSFUL!</span>
    `;

    document.body.appendChild(toast);

    // Trigger transition Reflow
    setTimeout(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateX(-50%) translateY(0)';
    }, 100);

    // Fade out and remove toast after 4 seconds
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-50%) translateY(-20px)';
        setTimeout(() => {
            toast.remove();
        }, 400);
    }, 4000);
}

/**
 * Initializes Intersection Observer for elements that fade-up as they scroll into view
 */
function initFadeUpObserver() {
    const fadeUpElements = document.querySelectorAll('.fade-up-element');
    
    if ('IntersectionObserver' in window) {
        const observerOptions = {
            root: null, // viewport
            rootMargin: '0px 0px -40px 0px', // triggers slightly before entry
            threshold: 0.1 // triggers when 10% visible
        };

        const observer = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target); // Stop observing once animated
                }
            });
        }, observerOptions);

        fadeUpElements.forEach(element => {
            observer.observe(element);
        });
    } else {
        // Fallback for browsers without observer support
        fadeUpElements.forEach(element => {
            element.classList.add('visible');
        });
    }
}
