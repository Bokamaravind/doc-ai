const express = require('express');
const router = express.Router();
const Document = require('../models/Documents');

// GET all documents with filter and search
router.get('/documents', async (req, res) => {
  try {
    const { type, search, page = 1, limit = 20 } = req.query;

    // Build filter
    let filter = {};
    if (type && type !== 'all') {
      filter.documentType = type;
    }
    if (search) {
      filter.$or = [
        { 'extractedData.patientName': { $regex: search, $options: 'i' } },
        { 'extractedData.vendorName':  { $regex: search, $options: 'i' } },
        { 'extractedData.title':       { $regex: search, $options: 'i' } },
        { 'extractedData.contractType':{ $regex: search, $options: 'i' } },
      ];
    }

    const docs = await Document.find(filter)
      .sort({ uploadedAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json(docs);
  } catch (err) {
    console.error('GET documents error:', err.message);
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

// GET single document by ID
router.get('/documents/:id', async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    res.json(doc);
  } catch (err) {
    console.error('GET document error:', err.message);
    res.status(400).json({ error: 'Invalid document ID' });
  }
});

// DELETE document by ID
router.delete('/documents/:id', async (req, res) => {
  try {
    const doc = await Document.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    res.json({ success: true, message: 'Document deleted' });
  } catch (err) {
    console.error('DELETE document error:', err.message);
    res.status(400).json({ error: 'Invalid document ID' });
  }
});

module.exports = router;