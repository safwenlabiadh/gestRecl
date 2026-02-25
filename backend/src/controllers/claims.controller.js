const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const mime = require('mime-types');
const Claim = require('../models/Claim');

const UPLOAD_ROOT = path.join(__dirname, '..', '..', 'uploads', 'claims');

function safeFilename(name) {
  return String(name || 'file')
    .replace(/["\r\n]/g, '')
    .trim()
    .slice(0, 180) || 'file';
}

// ---------------- helpers ----------------
function pad4(n) {
  return String(n).padStart(4, '0');
}

function yyyymmdd(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}${mm}${dd}`;
}

async function generateTrackingNumber(date = new Date()) {
  for (let i = 0; i < 8; i++) {
    const rand = Math.floor(Math.random() * 10000);
    const tn = `SANTE-${yyyymmdd(date)}-${pad4(rand)}`;
    const exists = await Claim.exists({ trackingNumber: tn });
    if (!exists) return tn;
  }
  return `SANTE-${yyyymmdd(date)}-${pad4((date.getSeconds() * 137) % 10000)}`;
}

function escapeRegex(input) {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeProofs(preuves) {
  const arr = Array.isArray(preuves) ? preuves : [];
  return arr.slice(0, 10).map((p) => ({
    name: String(p?.name ?? '').slice(0, 180),
    type: String(p?.type ?? 'application/octet-stream').slice(0, 120),
    size: Number(p?.size ?? 0),
  }));
}

function sanitizeStringArray(value, maxItems = 30, maxLen = 200) {
  const arr = Array.isArray(value) ? value : [];
  return arr
    .slice(0, maxItems)
    .map((x) => String(x ?? '').trim())
    .filter(Boolean)
    .map((x) => x.slice(0, maxLen));
}

function sanitizeExtra(extra) {
  if (!extra || typeof extra !== 'object' || Array.isArray(extra)) return {};

  const out = {};
  const keys = Object.keys(extra).slice(0, 80);

  for (const k of keys) {
    const key = String(k).trim().slice(0, 60);
    if (!key) continue;

    const v = extra[k];
    if (v === null || v === undefined) continue;

    if (typeof v === 'string') {
      const s = v.trim();
      if (s) out[key] = s.slice(0, 1200);
    } else if (typeof v === 'number') {
      if (Number.isFinite(v)) out[key] = v;
    } else if (typeof v === 'boolean') {
      out[key] = v;
    } else if (Array.isArray(v)) {
      const cleaned = v
        .slice(0, 30)
        .map((x) => String(x ?? '').trim())
        .filter(Boolean)
        .map((x) => x.slice(0, 200));
      if (cleaned.length) out[key] = cleaned;
    } else {
      const s = String(v).trim();
      if (s) out[key] = s.slice(0, 1200);
    }
  }

  return out;
}

function parseAmount(amountTnd) {
  if (amountTnd === null || amountTnd === undefined) return null;
  const s = String(amountTnd).trim();
  if (!s) return null;
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function isPrivileged(reqUser) {
  const r = String(reqUser?.role || '').toLowerCase();
  return r === 'admin' || r === 'superadmin';
}

function isMineQuery(v) {
  const s = String(v ?? '').toLowerCase().trim();
  return s === '1' || s === 'true' || s === 'yes';
}

// ✅ default access helper:
// - admin/superadmin: can access everything
// - user: only own CIN
function canAccessClaim(reqUser, claim) {
  if (!reqUser) return false;
  if (isPrivileged(reqUser)) return true;

  const myCin = String(reqUser.cin || '').trim();
  if (!myCin) return false;

  const claimCin = String(claim.reporterCin || claim?.data?.extra?.cin || '').trim();
  return myCin === claimCin;
}

// ✅ strict "mine" access helper (even admin must match CIN)
function canAccessClaimMine(reqUser, claim) {
  if (!reqUser) return false;

  const myCin = String(reqUser.cin || '').trim();
  if (!myCin) return false;

  const claimCin = String(claim.reporterCin || claim?.data?.extra?.cin || '').trim();
  return myCin === claimCin;
}

// ---------------- controllers ----------------
exports.createClaim = async (req, res) => {
  try {
    const payload = req.body ?? {};
    const data = payload?.data && typeof payload.data === 'object' ? payload.data : {};

    const type = String(data.type ?? '').trim().toLowerCase();
    const domaine = String(data.domaine ?? '').trim();
    const sousDomaine = String(data.sousDomaine ?? '').trim();
    const description = String(data.description ?? '').trim();

    const prestataire = String(data.prestataire ?? '').trim();
    const dateIncident = String(data.dateIncident ?? '').trim();
    const contact = String(data.contact ?? '').trim();

    const extraIn =
      data?.extra && typeof data.extra === 'object' && !Array.isArray(data.extra)
        ? data.extra
        : {};

    const fullName = String(extraIn.fullName ?? '').trim();
    const cin = String(extraIn.cin ?? '').trim();
    const declarationAccepted =
      extraIn.declarationAccepted === true ||
      String(extraIn.declarationAccepted ?? '').toLowerCase() === 'true';

    if (!['produit', 'service'].includes(type)) {
      return res.status(400).json({ error: "Invalid 'type' (produit|service)." });
    }
    if (!domaine) return res.status(400).json({ error: "'domaine' is required." });
    if (!sousDomaine) return res.status(400).json({ error: "'sousDomaine' is required." });

    if (!description || description.length < 15) {
      return res.status(400).json({ error: "'description' required (min 15 chars)." });
    }
    if (!prestataire) return res.status(400).json({ error: "'prestataire' is required." });
    if (!dateIncident) return res.status(400).json({ error: "'dateIncident' is required." });
    if (!contact) return res.status(400).json({ error: "'contact' is required." });

    if (!fullName || fullName.length < 3) {
      return res.status(400).json({ error: "'fullName' is required (min 3 chars)." });
    }
    if (!/^\d{8}$/.test(cin)) {
      return res.status(400).json({ error: "'cin' is required (8 digits)." });
    }
    if (!declarationAccepted) {
      return res.status(400).json({ error: 'You must accept the declaration to submit.' });
    }

    const trackingNumber = await generateTrackingNumber(new Date());

    const reporterCin = cin;
    const reporterUserId = req.user?.id || null;

    const extra = sanitizeExtra(extraIn);
    extra.fullName = fullName;
    extra.cin = cin;

    const doc = await Claim.create({
      trackingNumber,
      status: String(payload.status ?? 'Envoyé').trim() || 'Envoyé',

      reporterCin,
      reporterUserId,

      data: {
        type,
        domaine,
        sousDomaine,
        designation: String(data.designation ?? '').trim(),
        description,

        nature: sanitizeStringArray(data.nature, 30, 200),
        preuves: sanitizeProofs(data.preuves),

        prestataire,
        canal: String(data.canal ?? 'Web').trim() || 'Web',
        referenceId: String(data.referenceId ?? '').trim(),
        amountTnd: parseAmount(data.amountTnd),

        region: String(data.region ?? '').trim(),
        address: String(data.address ?? '').trim(),
        dateIncident,
        contact,

        extra,
      },
    });

    return res.status(201).json(doc);
  } catch (err) {
    console.error('[createClaim]', err);
    if (String(err?.code) === '11000') {
      return res.status(409).json({ error: 'Conflict: trackingNumber exists.' });
    }
    return res.status(500).json({ error: 'Server error.' });
  }
};

exports.listClaims = async (req, res) => {
  try {
    const qRaw = String(req.query.q ?? '').trim();
    const q = qRaw.length > 100 ? qRaw.slice(0, 100) : qRaw;

    const privileged = isPrivileged(req.user);
    const mine = isMineQuery(req.query.mine);

    // ✅ For guests: allow accessing claims via guestCin query param
    const guestCin = String(req.query.guestCin ?? '').trim();
    const myCin = String(req.user?.cin || guestCin || '').trim();

    // ✅ If no CIN and not privileged, return empty list for guests
    if (!myCin && !privileged) {
      return res.json([]);
    }

    // ✅ If admin/superadmin wants "mine" but has no CIN, error
    if (!myCin && mine) {
      return res.status(401).json({ error: 'Missing CIN. Please login again.' });
    }

    // ✅ base filter rules:
    // - user/guest: always filtered by their CIN
    // - admin/superadmin:
    //   - mine=1 => only mine
    //   - default => all
    const baseFilter =
      privileged && !mine
        ? {}
        : {
            $or: [
              { reporterCin: myCin },
              { 'data.extra.cin': myCin }, // old docs fallback
            ],
          };

    let filter = baseFilter;

    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      const search = {
        $or: [
          { trackingNumber: rx },
          { status: rx },
          { 'data.domaine': rx },
          { 'data.sousDomaine': rx },
          { 'data.description': rx },
          { 'data.prestataire': rx },
          { 'data.region': rx },
        ],
      };

      filter = Object.keys(baseFilter).length === 0 ? search : { $and: [baseFilter, search] };
    }

    const items = await Claim.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    return res.json(items);
  } catch (err) {
    console.error('[listClaims]', err);
    return res.status(500).json({ error: 'Server error.' });
  }
};

exports.getClaim = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id.' });
    }

    const doc = await Claim.findById(id).lean();
    if (!doc) {
      return res.status(404).json({ error: 'Not found.' });
    }

    // ✅ For guests: allow accessing via guestCin query param
    const guestCin = String(req.query.guestCin ?? '').trim();
    const userCin = String(req.user?.cin || guestCin || '').trim();
    
    const isConsumer = req.user?.role === 'consumer';
    const mine = isConsumer || isMineQuery(req.query.mine);
    const privileged = isPrivileged(req.user);

    // 🔐 Force ownership for consumer and guests (and when mine=1)
    if (mine || !req.user) {
      // Guest or consumer: check CIN match
      if (!userCin) {
        return res.status(403).json({ error: 'Forbidden: Missing CIN' });
      }
      const claimCin = String(doc.reporterCin || doc?.data?.extra?.cin || '').trim();
      if (userCin !== claimCin) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      return res.json(doc);
    }

    // 🔓 Admin / Superadmin can access if logged in
    if (!privileged) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    return res.json(doc);
  } catch (err) {
    console.error('[getClaim]', err);
    return res.status(500).json({ error: 'Server error.' });
  }
};


// ---------------- proofs ----------------
exports.addProofs = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id.' });
    }

    const doc = await Claim.findById(id).lean();
    if (!doc) return res.status(404).json({ error: 'Not found.' });

    if (!canAccessClaim(req.user, doc)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const files = Array.isArray(req.files) ? req.files : [];
    if (!files.length) {
      return res.status(400).json({ error: 'No files uploaded.' });
    }

    const proofs = files.map((f) => {
      const proofId = String(f.proofId || path.parse(f.filename || '').name || '').slice(0, 80);
      const key = path.basename(String(f.filename || '')).slice(0, 200);
      return {
        id: proofId,
        key,
        name: safeFilename(f.originalname),
        type: String(f.mimetype || 'application/octet-stream').slice(0, 120),
        size: Number(f.size || 0),
      };
    });

    const updated = await Claim.findByIdAndUpdate(
      id,
      { $push: { 'data.preuves': { $each: proofs } } },
      { new: true }
    ).lean();

    return res.json(updated);
  } catch (err) {
    console.error('[addProofs]', err);
    return res.status(500).json({ error: 'Server error.' });
  }
};

exports.getProof = async (req, res) => {
  try {
    const { id, proofId } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id.' });
    }

    const doc = await Claim.findById(id).lean();
    if (!doc) return res.status(404).json({ error: 'Not found.' });

    if (!canAccessClaim(req.user, doc)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const proofs = Array.isArray(doc?.data?.preuves) ? doc.data.preuves : [];
    const p = proofs.find((x) => String(x?.id || '') === String(proofId || ''));
    if (!p || !p.key) {
      return res.status(404).json({ error: 'File not found.' });
    }

    const safeKey = path.basename(String(p.key || ''));
    const filePath = path.join(UPLOAD_ROOT, safeKey);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found.' });
    }

    const contentType = p.type || mime.lookup(filePath) || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${safeFilename(p.name)}"`);

    return res.sendFile(filePath);
  } catch (err) {
    console.error('[getProof]', err);
    return res.status(500).json({ error: 'Server error.' });
  }
};

exports.deleteClaim = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id.' });
    }

    const doc = await Claim.findById(id).lean();
    if (!doc) return res.status(404).json({ error: 'Not found.' });

    if (!canAccessClaim(req.user, doc)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await Claim.deleteOne({ _id: id });
    return res.status(204).send();
  } catch (err) {
    console.error('[deleteClaim]', err);
    return res.status(500).json({ error: 'Server error.' });
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id.' });
    }

    const status = String(req.body?.status ?? '').trim();
    if (!status) return res.status(400).json({ error: "'status' is required." });

    const doc = await Claim.findById(id).lean();
    if (!doc) return res.status(404).json({ error: 'Not found.' });

    if (!canAccessClaim(req.user, doc)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updated = await Claim.findByIdAndUpdate(id, { $set: { status } }, { new: true }).lean();
    return res.json(updated);
  } catch (err) {
    console.error('[updateStatus]', err);
    return res.status(500).json({ error: 'Server error.' });
  }
};
