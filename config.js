module.exports = (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
        paymentApiKey: process.env.PAYMENT_API_KEY || ''
    });
};
