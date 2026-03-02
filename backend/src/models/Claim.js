const mongoose = require('mongoose');

const ProofSchema = new mongoose.Schema(
  {
    id: { type: String, default: '' },
    key: { type: String, default: '' },
    name: { type: String, default: '' },
    type: { type: String, default: 'application/octet-stream' },
    size: { type: Number, default: 0 },
  },
  { _id: false }
);

const ClaimSchema = new mongoose.Schema(
  {
    trackingNumber: { type: String, required: true, unique: true, index: true },
    status: { type: String, default: 'Envoyé', index: true },

    reporterCin: { type: String, required: true, index: true },
    reporterUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },

    data: {
      type: { type: String, enum: ['produit', 'service'], required: true, index: true },
      domaine: { type: String, required: true, index: true },
      sousDomaine: { type: String, required: true, index: true },
      designation: { type: String, default: '' },
      description: { type: String, required: true },

      // ✅ from your form (good for analytics)
      role: { type: String, default: '' }, // victim/witness/relative/professional/other
      scope: { type: String, default: '' }, // once/repeated/ongoing/unknown
      issueCategory: { type: String, default: '', index: true },
      issueCategoryOther: { type: String, default: '' },
      severity: { type: String, default: 'normal', index: true }, // low/normal/high/critical
      evidenceTypes: { type: [String], default: [] },
      witnessInfo: { type: String, default: '' },
      stepsTaken: { type: String, default: '' },
      impactDetails: { type: String, default: '' },
      wantedResolution: { type: String, default: '' },

      preuves: { type: [ProofSchema], default: [] },

      prestataire: { type: String, default: '' },
      canal: { type: String, default: 'Web' },
      referenceId: { type: String, default: '' },
      amountTnd: { type: Number, default: null },

      region: { type: String, default: '', index: true },
      regionKey: { type: String, default: '', index: true }, // ✅ for normalized searches
      address: { type: String, default: '' },
      dateIncident: { type: String, default: '' },
      timeIncident: { type: String, default: '' },
      contact: { type: String, default: '' },

      // ✅ AI enrichment (optional)
      ai: {
        summary: { type: String, default: '' },
        keywords: { type: [String], default: [] },
        issueCategory: { type: String, default: '', index: true },
        severity: { type: String, default: '' },
        model: { type: String, default: '' },
      },

      extra: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
  },
  { timestamps: true, minimize: false, versionKey: false }
);

// Optional: indexes for trending dashboards
ClaimSchema.index({ 'data.regionKey': 1, createdAt: -1 });
ClaimSchema.index({ 'data.regionKey': 1, 'data.sousDomaine': 1, createdAt: -1 });

module.exports = mongoose.model('Claim', ClaimSchema, 'claims');