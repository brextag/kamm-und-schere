/**
 * Friseursalon Kamm und Schere - Customer Dashboard Logic
 * -------------------------------------------------------------
 * Fetches and displays customer bookings from the local Node.js API database.
 */

document.addEventListener('DOMContentLoaded', () => {
    
    // ==========================================
    // 1. AUTHENTICATION PROTECTION
    // ==========================================
    const user = JSON.parse(localStorage.getItem('kamm_schere_current_user'));
    
    if (!user) {
        // Redirect to homepage if not logged in
        window.location.href = 'index.html';
        return;
    }

    // Populate Profile DOM elements
    const welcomeUser = document.getElementById('welcomeUser');
    const userNameEl = document.getElementById('userName');
    const userEmailEl = document.getElementById('userEmail');
    const userAvatarEl = document.getElementById('userAvatar');

    if (welcomeUser) welcomeUser.textContent = `Hallo, ${user.name.split(' ')[0]}!`;
    if (userNameEl) userNameEl.textContent = user.name;
    if (userEmailEl) userEmailEl.textContent = user.email;
    if (userAvatarEl) {
        userAvatarEl.textContent = user.name.charAt(0).toUpperCase();
    }

    // ==========================================
    // 2. MOBILE MENU NAVIGATION
    // ==========================================
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');

    if (navToggle && navMenu) {
        navToggle.addEventListener('click', () => {
            navToggle.classList.toggle('active');
            navMenu.classList.toggle('active');
        });
    }

    // ==========================================
    // 3. FETCH & RENDER BOOKINGS FROM SERVER
    // ==========================================
    const bookingsList = document.getElementById('bookingsList');
    const statTotal = document.getElementById('statTotal');
    const statConfirmed = document.getElementById('statConfirmed');
    const refreshBtn = document.getElementById('refreshBtn');

    function fetchBookings() {
        if (!bookingsList) return;

        // Display loading state
        bookingsList.innerHTML = `
            <div class="empty-state">
                <p>Lade Ihre Termine...</p>
            </div>
        `;

        fetch(`/api/bookings?email=${encodeURIComponent(user.email)}`)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Fehler beim Abrufen der Termine');
                }
                return response.json();
            })
            .then(bookings => {
                renderBookings(bookings);
            })
            .catch(error => {
                console.error('Fetch error:', error);
                bookingsList.innerHTML = `
                    <div class="empty-state">
                        <p style="color: #e74c3c;">Termine konnten nicht geladen werden. Bitte laden Sie die Seite neu.</p>
                    </div>
                `;
            });
    }

    function renderBookings(bookings) {
        // Update stats
        const totalCount = bookings.length;
        const confirmedCount = bookings.filter(b => b.status === 'confirmed').length;

        if (statTotal) statTotal.textContent = totalCount;
        if (statConfirmed) statConfirmed.textContent = confirmedCount;

        if (totalCount === 0) {
            bookingsList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📅</div>
                    <p>Sie haben noch keine Terminanfragen gesendet.</p>
                    <a href="index.html#termin" class="btn btn-primary btn-small">Jetzt Termin buchen</a>
                </div>
            `;
            return;
        }

        // Sort bookings by creation date (newest first)
        bookings.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

        bookingsList.innerHTML = '';

        bookings.forEach(booking => {
            const card = document.createElement('div');
            card.className = 'booking-card';
            
            // Format dates
            let dateStr = booking.appointment_date;
            // Convert YYYY-MM-DD back to DD.MM.YYYY if needed
            if (dateStr.includes('-')) {
                const parts = dateStr.split('-');
                dateStr = `${parts[2]}.${parts[1]}.${parts[0]}`;
            }

            const statusText = booking.status === 'confirmed' ? 'Bestätigt' : 'Ausstehend';
            const statusClass = booking.status === 'confirmed' ? 'confirmed' : 'pending';

            card.innerHTML = `
                <div class="booking-details">
                    <h4>${booking.service_category}</h4>
                    <div class="booking-meta">
                        <div class="meta-item">
                            <span class="meta-icon">📅</span>
                            <span>Datum: ${dateStr}</span>
                        </div>
                        <div class="meta-item">
                            <span class="meta-icon">⏰</span>
                            <span>Uhrzeit: ${booking.appointment_time}</span>
                        </div>
                        ${booking.user_phone ? `
                        <div class="meta-item">
                            <span class="meta-icon">📞</span>
                            <span>Telefon: ${booking.user_phone}</span>
                        </div>` : ''}
                    </div>
                    ${booking.user_message ? `<p class="desc" style="margin-top: 10px; font-style: italic;">Nachricht: "${booking.user_message}"</p>` : ''}
                </div>
                <div>
                    <span class="status-badge ${statusClass}">${statusText}</span>
                </div>
            `;

            bookingsList.appendChild(card);
        });
    }

    // Initial Fetch
    fetchBookings();

    // Refresh listener
    if (refreshBtn) {
        refreshBtn.addEventListener('click', (e) => {
            e.preventDefault();
            fetchBookings();
        });
    }

    // ==========================================
    // 4. LOGOUT HANDLERS
    // ==========================================
    const logoutBtn = document.getElementById('logoutBtn');
    const sidebarLogoutBtn = document.getElementById('sidebarLogoutBtn');

    function logout(e) {
        e.preventDefault();
        localStorage.removeItem('kamm_schere_current_user');
        window.location.href = 'index.html';
    }

    if (logoutBtn) logoutBtn.addEventListener('click', logout);
    if (sidebarLogoutBtn) sidebarLogoutBtn.addEventListener('click', logout);
});
