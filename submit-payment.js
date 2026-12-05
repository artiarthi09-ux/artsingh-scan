module.exports = (req, res) => {
    // Enable CORS if needed, but not strictly necessary for same-origin
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
        const { orderId, txnId, amount } = req.body || {};
        const timestamp = new Date().toISOString();

        if (!orderId || !txnId) {
            return res.status(400).json({ error: 'Missing orderId or txnId' });
        }

        // Log transaction details to server console (which displays in Vercel real-time logs)
        console.log(`\n==================================================`);
        console.log(`💳 [PAYMENT SUBMISSION RECEIVED]`);
        console.log(`📦 Order ID: ${orderId}`);
        if (amount) {
            console.log(`💰 Plan Amount: ₹${amount}`);
        }
        console.log(`🔢 Transaction / UTR ID: ${txnId}`);
        console.log(`📅 Timestamp: ${timestamp}`);
        console.log(`==================================================\n`);

        return res.status(200).json({ success: true });
    } catch (err) {
        console.error('Error handling payment submission:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};
