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

    // ✅ ownership fields (fast filtering)
    reporterCin: { type: String, required: true, index: true },
    reporterUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },

    data: {
      type: { type: String, enum: ['produit', 'service'], required: true, index: true },
      domaine: { type: String, required: true, index: true },
      sousDomaine: { type: String, required: true, index: true },
      designation: { type: String, default: '' },
      description: { type: String, required: true },

      nature: { type: [String], default: [] },
      preuves: { type: [ProofSchema], default: [] },

      prestataire: { type: String, default: '' },
      canal: { type: String, default: 'Web' },
      referenceId: { type: String, default: '' },

      region: { type: String, default: '' },
      address: { type: String, default: '' },
      dateIncident: { type: String, default: '' },
      contact: { type: String, default: '' },

      extra: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
  },
  {
    timestamps: true,
    minimize: false,
    versionKey: false,
  }
);

module.exports = mongoose.model('Claim', ClaimSchema, 'claims');
