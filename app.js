/**
 * Friseursalon Kamm und Schere - Main Application Logic
 * -------------------------------------------------------------
 * This script handles:
 *  1. EmailJS setup & booking form submission (Demo vs Production mode)
 *  2. Booking date & time validation (Salon opening hours filter)
 *  3. Scroll effects & active link highlighting
 *  4. Mobile menu navigation
 *  5. Legal modals (Impressum & Datenschutz)
 */

// ==========================================================================
// 1. FORMSPARK INTEGRATION
// --------------------------------------------------------------------------
// The booking form submits directly to Formspark using the action attribute
// defined inside the index.html form tag.
// ==========================================================================

// ==========================================================================
// 2. DOM CONTENT LOADED TRIGGER
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    
    // Header Scroll Effect
    const header = document.querySelector('.main-header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    // Mobile Menu Toggle
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');
    const navLinks = document.querySelectorAll('.nav-link');

    if (navToggle && navMenu) {
        navToggle.addEventListener('click', () => {
            navToggle.classList.toggle('active');
            navMenu.classList.toggle('active');
        });

        // Close menu when clicking links
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                navToggle.classList.remove('active');
                navMenu.classList.remove('active');
            });
        });
    }

    // Scroll Active Link Highlighting
    const sections = document.querySelectorAll('section, header');
    window.addEventListener('scroll', () => {
        let current = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            if (window.scrollY >= (sectionTop - 150)) {
                current = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${current}`) {
                link.classList.add('active');
            }
        });
    });

    // ==========================================================================
    // 3. LEGAL MODALS (Impressum & Datenschutz)
    // ==========================================================================
    const modalImpressum = document.getElementById('impressumModal');
    const modalDatenschutz = document.getElementById('datenschutzModal');
    
    const btnOpenImpressum = document.getElementById('openImpressum');
    const btnOpenDatenschutz = document.getElementById('openDatenschutz');
    
    const btnCloseImpressum = document.getElementById('closeImpressum');
    const btnCloseDatenschutz = document.getElementById('closeDatenschutz');

    function openModal(modal) {
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden'; // Prevent background scroll
        }
    }

    function closeModal(modal) {
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = ''; // Re-enable scroll
        }
    }

    if (btnOpenImpressum) {
        btnOpenImpressum.addEventListener('click', (e) => {
            e.preventDefault();
            openModal(modalImpressum);
        });
    }

    if (btnOpenDatenschutz) {
        btnOpenDatenschutz.addEventListener('click', (e) => {
            e.preventDefault();
            openModal(modalDatenschutz);
        });
    }

    if (btnCloseImpressum) btnCloseImpressum.addEventListener('click', () => closeModal(modalImpressum));
    if (btnCloseDatenschutz) btnCloseDatenschutz.addEventListener('click', () => closeModal(modalDatenschutz));

    // Close modals on overlay click
    window.addEventListener('click', (e) => {
        if (e.target === modalImpressum) closeModal(modalImpressum);
        if (e.target === modalDatenschutz) closeModal(modalDatenschutz);
    });

    // ==========================================================================
    // 4. BOOKING WIDGET VALIDATION & BUSINESS HOURS
    // --------------------------------------------------------------------------
    // Opening Hours:
    // Tuesday - Friday: 09:00 - 18:00
    // Saturday: 09:00 - 14:00
    // Monday & Sunday: Closed
    // ==========================================================================
    const dateInput = document.getElementById('appointmentDate');
    const timeSelect = document.getElementById('appointmentTime');
    const feedbackBox = document.getElementById('formFeedback');

    if (dateInput) {
        // Set minimum date to today
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        dateInput.min = `${year}-${month}-${day}`;

        // Listen for date changes to validate and update time slots
        dateInput.addEventListener('change', (e) => {
            const selectedDate = new Date(e.target.value);
            const dayOfWeek = selectedDate.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday

            // Reset time select
            timeSelect.innerHTML = '<option value="" disabled selected>-- Wunschzeit wählen --</option>';
            timeSelect.disabled = false;

            // Check if Sunday (0) or Monday (1)
            if (dayOfWeek === 0 || dayOfWeek === 1) {
                alert('Der Salon ist sonntags und montags geschlossen. Bitte wählen Sie einen Tag von Dienstag bis Samstag.');
                dateInput.value = '';
                timeSelect.innerHTML = '<option value="" disabled selected>-- Erst Datum wählen --</option>';
                timeSelect.disabled = true;
                return;
            }

            // Generate time slots based on day of week
            // Tuesday (2) - Friday (5): 09:00 - 18:00
            // Saturday (6): 09:00 - 14:00
            let startHour = 9;
            let endHour = (dayOfWeek === 6) ? 14 : 18;

            for (let hour = startHour; hour < endHour; hour++) {
                const hourStr = String(hour).padStart(2, '0');
                
                // Add half-hour slots
                const slot1 = `${hourStr}:00 Uhr`;
                const slot2 = `${hourStr}:30 Uhr`;

                const option1 = document.createElement('option');
                option1.value = slot1;
                option1.textContent = slot1;
                timeSelect.appendChild(option1);

                // For Saturdays, don't add 13:30 if salon closes at 14:00 exactly
                if (dayOfWeek === 6 && hour === 13) {
                    continue; 
                }

                const option2 = document.createElement('option');
                option2.value = slot2;
                option2.textContent = slot2;
                timeSelect.appendChild(option2);
            }
        });
    }

    // ==========================================================================
    // 5. APPOINTMENT FORM SUBMISSION (EMAILJS INTEGRATION / SIMULATION)
    // ==========================================================================
    const appointmentForm = document.getElementById('appointmentForm');
    const submitBtn = document.getElementById('submitBtn');
    const successModal = document.getElementById('successModal');
    const closeSuccessBtn = document.getElementById('closeSuccess');

    // Success Modal elements
    const successName = document.getElementById('successName');
    const successDate = document.getElementById('successDate');
    const successTime = document.getElementById('successTime');
    const successEmail = document.getElementById('successEmail');

    if (appointmentForm) {
        appointmentForm.addEventListener('submit', (e) => {
            e.preventDefault();

            // Clear previous feedback
            feedbackBox.style.display = 'none';
            feedbackBox.className = 'form-feedback';

            // Gather values
            const name = document.getElementById('userName').value;
            const email = document.getElementById('userEmail').value;
            const phone = document.getElementById('userPhone').value;
            const category = document.getElementById('serviceCategory').value;
            const rawDate = dateInput.value;
            const time = timeSelect.value;
            const message = document.getElementById('userMessage').value;

            // Format date for German readers (DD.MM.YYYY)
            const dateParts = rawDate.split('-');
            const formattedDate = (dateParts.length === 3) ? `${dateParts[2]}.${dateParts[1]}.${dateParts[0]}` : rawDate;

            // Start Loading State
            submitBtn.classList.add('loading');
            submitBtn.disabled = true;

            // Send via AJAX to Formspark AND Node API
            const p1 = fetch(appointmentForm.action, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    user_name: name,
                    user_email: email,
                    user_phone: phone,
                    service_category: category,
                    appointment_date: formattedDate,
                    appointment_time: time,
                    user_message: message
                })
            });

            const p2 = fetch('/api/bookings', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    user_name: name,
                    user_email: email,
                    user_phone: phone,
                    service_category: category,
                    appointment_date: formattedDate,
                    appointment_time: time,
                    user_message: message
                })
            });

            Promise.all([p1, p2])
            .then(responses => {
                const [formsparkRes, nodeRes] = responses;
                if (nodeRes.ok) {
                    handleSubmissionSuccess(name, formattedDate, time, email);
                } else {
                    throw new Error('Local database write failed');
                }
            })
            .catch((error) => {
                console.error('Submission Error:', error);
                submitBtn.classList.remove('loading');
                submitBtn.disabled = false;
                feedbackBox.classList.add('error');
                feedbackBox.textContent = 'Es gab einen Fehler beim Senden Ihrer Anfrage. Bitte versuchen Sie es erneut oder kontaktieren Sie uns direkt per Telefon.';
            });
        });
    }

    function handleSubmissionSuccess(name, date, time, email) {
        // Reset loading spinner
        submitBtn.classList.remove('loading');
        submitBtn.disabled = false;

        // Set success modal values
        if (successName) successName.textContent = name;
        if (successDate) successDate.textContent = date;
        if (successTime) successTime.textContent = time;
        if (successEmail) successEmail.textContent = email;

        // Display success confirmation modal
        openModal(successModal);

        // Reset the form
        appointmentForm.reset();
        timeSelect.innerHTML = '<option value="" disabled selected>-- Erst Datum wählen --</option>';
        timeSelect.disabled = true;
    }

    if (closeSuccessBtn) {
        closeSuccessBtn.addEventListener('click', () => {
            closeModal(successModal);
        });
    }

    // ==========================================
    // 6. AUTHENTICATION & LOGIN/REGISTER MODAL
    // ==========================================
    const modalAuth = document.getElementById('authModal');
    const btnOpenAuth = document.getElementById('openAuthBtn');
    const btnCloseAuth = document.getElementById('closeAuth');

    const tabLogin = document.getElementById('tabLogin');
    const tabRegister = document.getElementById('tabRegister');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    const authNav = document.getElementById('authNav');
    const dashboardNav = document.getElementById('dashboardNav');
    const logoutNav = document.getElementById('logoutNav');
    const logoutBtn = document.getElementById('logoutBtn');
    const btnGoogleSignIn = document.getElementById('btnGoogleSignIn');

    // Helper: Get logged in user
    function getLoggedInUser() {
        return JSON.parse(localStorage.getItem('kamm_schere_current_user'));
    }

    // Update Nav Bar based on login state
    function updateAuthNavbar() {
        const user = getLoggedInUser();
        if (user) {
            if (authNav) authNav.style.display = 'none';
            if (dashboardNav) dashboardNav.style.display = 'block';
            if (logoutNav) logoutNav.style.display = 'block';

            // Pre-fill booking form
            const nameInput = document.getElementById('userName');
            const emailInput = document.getElementById('userEmail');
            if (nameInput && !nameInput.value) nameInput.value = user.name;
            if (emailInput && !emailInput.value) emailInput.value = user.email;
        } else {
            if (authNav) authNav.style.display = 'block';
            if (dashboardNav) dashboardNav.style.display = 'none';
            if (logoutNav) logoutNav.style.display = 'none';
        }
    }

    // Run on startup
    updateAuthNavbar();

    // Modal Control
    if (btnOpenAuth) {
        btnOpenAuth.addEventListener('click', (e) => {
            e.preventDefault();
            openModal(modalAuth);
        });
    }

    if (btnCloseAuth) {
        btnCloseAuth.addEventListener('click', () => {
            closeModal(modalAuth);
        });
    }

    window.addEventListener('click', (e) => {
        if (e.target === modalAuth) {
            closeModal(modalAuth);
        }
    });

    // Tab toggles
    if (tabLogin && tabRegister) {
        tabLogin.addEventListener('click', () => {
            tabLogin.classList.add('active');
            tabRegister.classList.remove('active');
            loginForm.classList.add('active');
            registerForm.classList.remove('active');
        });

        tabRegister.addEventListener('click', () => {
            tabRegister.classList.add('active');
            tabLogin.classList.remove('active');
            registerForm.classList.add('active');
            loginForm.classList.remove('active');
        });
    }

    // Get database users
    function getUsersDB() {
        return JSON.parse(localStorage.getItem('kamm_schere_users') || '[]');
    }

    // Save user to database
    function saveUserDB(user) {
        const users = getUsersDB();
        users.push(user);
        localStorage.setItem('kamm_schere_users', JSON.stringify(users));
    }

    // Submit Register
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('regName').value.trim();
            const email = document.getElementById('regEmail').value.trim().toLowerCase();
            const password = document.getElementById('regPassword').value;

            const users = getUsersDB();
            if (users.some(u => u.email === email)) {
                alert('Diese E-Mail-Adresse wird bereits verwendet.');
                return;
            }

            const newUser = { name, email, password, provider: 'local' };
            saveUserDB(newUser);
            localStorage.setItem('kamm_schere_current_user', JSON.stringify({ name, email, provider: 'local' }));
            
            closeModal(modalAuth);
            window.location.reload();
        });
    }

    // Submit Login
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value.trim().toLowerCase();
            const password = document.getElementById('loginPassword').value;

            const users = getUsersDB();
            const user = users.find(u => u.email === email && u.password === password);

            if (!user) {
                alert('Ungültige E-Mail-Adresse oder Passwort.');
                return;
            }

            localStorage.setItem('kamm_schere_current_user', JSON.stringify({ name: user.name, email: user.email, provider: 'local' }));
            closeModal(modalAuth);
            window.location.reload();
        });
    }

    // Logout
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.removeItem('kamm_schere_current_user');
            window.location.reload();
        });
    }

    // Google Sign-In Simulation
    if (btnGoogleSignIn) {
        btnGoogleSignIn.addEventListener('click', () => {
            // Simulated login with Google Account
            const mockUser = {
                name: "John Samuel A. Tadros",
                email: "johnsamuelateftadros@gmail.com",
                provider: "google"
            };

            // Register/login in local state
            const users = getUsersDB();
            if (!users.some(u => u.email === mockUser.email)) {
                saveUserDB({ ...mockUser, password: 'google_oauth_bypass' });
            }

            localStorage.setItem('kamm_schere_current_user', JSON.stringify(mockUser));
            closeModal(modalAuth);
            window.location.reload();
        });
    }
});
