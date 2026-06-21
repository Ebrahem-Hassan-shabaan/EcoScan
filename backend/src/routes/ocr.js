const express = require('express');
const router = express.Router();
const { extractReceiptItems } = require('../services/receiptOcr');

// POST /api/scan/receipt
// Body: { image_url?, image_base64? }
router.post('/receipt', async (req, res) => {
  try {
    const input = {
      ...(req.body || {}),
      image_base64: req.body?.image_base64 || req.body?.image_base_64
    };
    const result = await extractReceiptItems(input);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'receipt_ocr_failed' });
  }
});

module.exports = router;