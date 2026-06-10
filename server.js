const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8000;
const DB_PATH = path.join(__dirname, 'bookings.json');

const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
};

// Helper: Read bookings from JSON file
function readDatabase() {
    try {
        if (!fs.existsSync(DB_PATH)) {
            fs.writeFileSync(DB_PATH, JSON.stringify([]));
        }
        const data = fs.readFileSync(DB_PATH, 'utf8');
        return JSON.parse(data || '[]');
    } catch (err) {
        console.error('Database read error:', err);
        return [];
    }
}

// Helper: Write bookings to JSON file
function writeDatabase(data) {
    try {
        fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 4), 'utf8');
        return true;
    } catch (err) {
        console.error('Database write error:', err);
        return false;
    }
}

// Helper: Parse URL query parameters
function parseQuery(urlStr) {
    const query = {};
    const parts = urlStr.split('?');
    if (parts.length > 1) {
        const pairs = parts[1].split('&');
        for (const pair of pairs) {
            const [key, value] = pair.split('=');
            if (key) {
                query[decodeURIComponent(key)] = decodeURIComponent(value || '');
            }
        }
    }
    return query;
}

const server = http.createServer((req, res) => {
    const parsedUrl = req.url.split('?')[0];
    
    // ==========================================
    // API Route: GET /api/bookings
    // ==========================================
    if (parsedUrl === '/api/bookings' && req.method === 'GET') {
        const query = parseQuery(req.url);
        let bookings = readDatabase();
        
        // Filter by customer email if provided
        if (query.email) {
            bookings = bookings.filter(b => b.user_email && b.user_email.toLowerCase() === query.email.toLowerCase());
        }
        
        res.writeHead(200, { 
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-cache'
        });
        res.end(JSON.stringify(bookings));
        return;
    }

    // ==========================================
    // API Route: POST /api/bookings (Create Booking)
    // ==========================================
    if (parsedUrl === '/api/bookings' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => {
            body += chunk.toString();
        });
        
        req.on('end', () => {
            try {
                const bookingData = JSON.parse(body);
                
                // Validate required fields
                if (!bookingData.user_name || !bookingData.user_email || !bookingData.appointment_date || !bookingData.appointment_time) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Missing required fields' }));
                    return;
                }

                const bookings = readDatabase();
                
                // Build new booking object
                const newBooking = {
                    id: 'bk_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
                    user_name: bookingData.user_name,
                    user_email: bookingData.user_email,
                    user_phone: bookingData.user_phone || '',
                    service_category: bookingData.service_category || 'Sonstiges',
                    appointment_date: bookingData.appointment_date,
                    appointment_time: bookingData.appointment_time,
                    user_message: bookingData.user_message || '',
                    status: 'pending', // 'pending' or 'confirmed'
                    created_at: new Date().toISOString()
                };

                bookings.push(newBooking);
                writeDatabase(bookings);

                res.writeHead(201, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify(newBooking));
            } catch (err) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid JSON payload' }));
            }
        });
        return;
    }

    // ==========================================
    // API Route: POST /api/bookings/accept (Confirm Booking)
    // ==========================================
    if (parsedUrl === '/api/bookings/accept' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => {
            body += chunk.toString();
        });
        
        req.on('end', () => {
            try {
                const { id } = JSON.parse(body);
                if (!id) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Missing booking ID' }));
                    return;
                }

                const bookings = readDatabase();
                const bookingIndex = bookings.findIndex(b => b.id === id);

                if (bookingIndex === -1) {
                    res.writeHead(404, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Booking not found' }));
                    return;
                }

                bookings[bookingIndex].status = 'confirmed';
                writeDatabase(bookings);

                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: true, booking: bookings[bookingIndex] }));
            } catch (err) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid payload' }));
            }
        });
        return;
    }

    // ==========================================
    // Static Files Handler
    // ==========================================
    let decodedUrl = decodeURIComponent(req.url);
    let filePath = '.' + decodedUrl.split('?')[0];
    
    if (filePath === './') {
        filePath = './index.html';
    }

    const extname = String(path.extname(filePath)).toLowerCase();
    const contentType = MIME_TYPES[extname] || 'application/octet-stream';

    fs.readFile(filePath, (error, content) => {
        if (error) {
            if (error.code === 'ENOENT') {
                res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
                res.end('<h1>404 Datei nicht gefunden</h1>', 'utf-8');
            } else {
                res.writeHead(500);
                res.end('Server-Fehler: ' + error.code + ' ..\n');
            }
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

server.listen(PORT, () => {
    console.log(`Server läuft unter http://localhost:${PORT}/`);
});
