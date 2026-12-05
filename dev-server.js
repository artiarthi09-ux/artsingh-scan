const http = require('http');
const fs = require('fs');
const path = require('path');

// Helper to manually parse .env without external dependencies
function loadEnv() {
    const envPath = path.join(__dirname, '.env');
    if (!fs.existsSync(envPath)) return {};
    
    const env = {};
    try {
        const content = fs.readFileSync(envPath, 'utf-8');
        content.split(/\r?\n/).forEach(line => {
            const trimmed = line.trim();
            // Ignore comments and empty lines
            if (!trimmed || trimmed.startsWith('#')) return;
            
            const equalsIndex = trimmed.indexOf('=');
            if (equalsIndex === -1) return;
            
            const key = trimmed.slice(0, equalsIndex).trim();
            let val = trimmed.slice(equalsIndex + 1).trim();
            
            // Remove single/double quotes around value
            if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
                val = val.slice(1, -1);
            }
            env[key] = val;
        });
    } catch (e) {
        console.error('Error loading .env file:', e);
    }
    return env;
}

// Load env variables into process.env for local testing
const env = loadEnv();
for (const key in env) {
    if (Object.prototype.hasOwnProperty.call(env, key)) {
        process.env[key] = env[key];
    }
}

const PORT = parseInt(process.env.PORT || '3000', 10);

const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.svg': 'image/svg+xml'
};

// Import Vercel API Handlers
const configHandler = require('./api/config');
const submitPaymentHandler = require('./api/submit-payment');

const server = http.createServer((req, res) => {
    // Inject res.status and res.json helpers to match Vercel Serverless Function API
    res.status = (code) => {
        res.statusCode = code;
        return res;
    };
    res.json = (data) => {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(data));
        return res;
    };

    // Route API request: GET /api/config
    if (req.url === '/api/config' && req.method === 'GET') {
        try {
            return configHandler(req, res);
        } catch (e) {
            console.error('Local handler error (/api/config):', e);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
    }

    // Route API request: POST /api/submit-payment
    if (req.url === '/api/submit-payment' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            try {
                req.body = body ? JSON.parse(body) : {};
            } catch (e) {
                req.body = {};
            }
            try {
                return submitPaymentHandler(req, res);
            } catch (e) {
                console.error('Local handler error (/api/submit-payment):', e);
                return res.status(500).json({ error: 'Internal Server Error' });
            }
        });
        return;
    }

    // Prevent directory traversal and serve static files
    let safeUrl = req.url.split('?')[0];
    if (safeUrl === '/') {
        safeUrl = '/index.html';
    }
    
    const filePath = path.join(__dirname, safeUrl);
    
    // Check if path is within project root directory
    if (!filePath.startsWith(__dirname)) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('Access Denied');
        return;
    }

    const ext = path.extname(filePath).toLowerCase();
    
    // Serve static files
    fs.readFile(filePath, (err, content) => {
        if (err) {
            if (err.code === 'ENOENT') {
                res.writeHead(404, { 'Content-Type': 'text/plain' });
                res.end('404 Not Found');
            } else {
                res.writeHead(500, { 'Content-Type': 'text/plain' });
                res.end('500 Internal Server Error: ' + err.code);
            }
        } else {
            res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
            res.end(content);
        }
    });
});

server.listen(PORT, () => {
    console.log(`\n==================================================`);
    console.log(`🚀 Local Dev Server simulating Vercel Serverless environment started`);
    console.log(`🌍 Local Access URL: http://localhost:${PORT}/`);
    console.log(`🔑 Env API Key Loaded: ${process.env.PAYMENT_API_KEY ? process.env.PAYMENT_API_KEY.slice(0, 8) + '...' : 'NONE'}`);
    console.log(`==================================================\n`);
});
