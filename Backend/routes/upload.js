const express = require('express');
const router = express.Router();
const multer = require('multer');
const Anthropic = require('@anthropic-ai/sdk');
const Document = require('../models/Documents');

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

router.post('/upload', upload.single('file'), async (req, res) => {
  try {

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    console.log('File received:', req.file.originalname, req.file.mimetype);

    const supportedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!supportedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({ 
        error: 'Unsupported file type. Please upload JPG, PNG, GIF or WEBP.' 
      });
    }

    const base64Image = req.file.buffer.toString('base64');
    const mimeType = req.file.mimetype;

    console.log('Calling Claude API...');

    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',  // using the model your senior dev specified
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mimeType,
                data: base64Image
              }
            },
            {
              type: 'text',
              text: `Analyze this document image carefully.

First identify the document type:
- medical (prescription, lab report, discharge summary, vaccination card)
- invoice (receipt, bill, purchase order)
- legal (contract, agreement, court document)
- other

Then extract ALL relevant fields and return ONLY a valid JSON object.
No explanation, no markdown, no code blocks — pure JSON only.

For medical documents return:
{
  "documentType": "medical",
  "extractedData": {
    "patientName": "",
    "age": "",
    "gender": "",
    "diagnosis": "",
    "medications": [],
    "testsOrdered": [],
    "vaccinations": [],
    "doctorName": "",
    "visitDate": ""
  }
}

For invoice documents return:
{
  "documentType": "invoice",
  "extractedData": {
    "vendorName": "",
    "invoiceNumber": "",
    "invoiceDate": "",
    "invoiceTotal": "",
    "lineItems": []
  }
}

For legal documents return:
{
  "documentType": "legal",
  "extractedData": {
    "parties": [],
    "effectiveDate": "",
    "contractType": "",
    "keyClauses": [],
    "paymentTerms": ""
  }
}

For other documents return:
{
  "documentType": "other",
  "extractedData": {
    "title": "",
    "date": "",
    "summary": "",
    "otherFields": {}
  }
}

Use null for any field not found. Return pure JSON only, nothing else.`
            }
          ]
        }
      ]
    });

    let rawText = response.content[0].text;
    console.log('Claude raw response:', rawText);

    // Clean response
    rawText = rawText
      .replace(/```json/g, '')
      .replace(/```/g, '')
      .trim();

    // Parse JSON
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (parseErr) {
      console.error('JSON parse failed:', rawText);
      return res.status(422).json({ 
        error: 'AI could not return clean data. Try a clearer image.',
        raw: rawText
      });
    }

    console.log('Parsed successfully:', parsed.documentType);

    // Save to MongoDB
    const doc = new Document({
      documentType: parsed.documentType,
      extractedData: parsed.extractedData,
      rawClaudeResponse: rawText,
    });

    await doc.save();
    console.log('Saved to MongoDB, ID:', doc._id);

    res.json({ 
      success: true, 
      documentId: doc._id, 
      data: parsed 
    });

  } catch (err) {
    console.error('UPLOAD ERROR:', err.message);
    console.error(err);
    res.status(500).json({ 
      error: err.message || 'Something went wrong',
      detail: err.toString()
    });
  }
});

module.exports = router;