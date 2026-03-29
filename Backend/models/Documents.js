const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  uploadedAt:      { type: Date, default: Date.now },
  documentType:    String,
  originalFileUrl: String,
  rawClaudeResponse: String,
  userId:          String,

  extractedData: {
    // Medical
    patientName:  String,
    age:          String,
    gender:       String,
    diagnosis:    String,
    medications:  [mongoose.Schema.Types.Mixed],  // fixed
    testsOrdered: [mongoose.Schema.Types.Mixed],  // fixed
    vaccinations: [mongoose.Schema.Types.Mixed],  // fixed
    doctorName:   String,
    visitDate:    String,

    // Invoice
    vendorName:    String,
    invoiceNumber: String,
    invoiceTotal:  String,
    invoiceDate:   String,
    lineItems:     [mongoose.Schema.Types.Mixed],  // fixed

    // Legal
    parties:      [mongoose.Schema.Types.Mixed],  // fixed
    effectiveDate: String,
    contractType:  String,
    keyClauses:   [mongoose.Schema.Types.Mixed],  // fixed
    paymentTerms:  String,

    // Other
    title:       String,
    date:        String,
    summary:     String,
    otherFields: mongoose.Schema.Types.Mixed,
  }
});

module.exports = mongoose.model('Document', documentSchema);