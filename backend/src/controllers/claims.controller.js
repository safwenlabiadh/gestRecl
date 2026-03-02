// src/controllers/claims.controller.js
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const mime = require('mime-types');
const ClaimImport = require('../models/Claim');
const Claim = ClaimImport?.default ?? ClaimImport?.Claim ?? ClaimImport;
const User = require('../models/User');

const { toCanonicalGovernorate, variantsForGovernorate, normKey } = require('../constants/regions');

const UPLOAD_ROOT = path.join(__dirname, '..', '..', 'uploads', 'claims');

function safeFilename(name) {
  return (
    String(name || 'file')
      .replace(/["\r\n]/g, '')
      .trim()
      .slice(0, 180) || 'file'
  );
}

// ---------------- helpers (tracking / sanitize) ----------------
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

    // ✅ compatible with all mongoose versions
    const found = await Claim.findOne({ trackingNumber: tn }).select('_id').lean();
    if (!found) return tn;
  }

  // fallback (very unlikely)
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

function isMineQuery(v) {
  const s = String(v ?? '').toLowerCase().trim();
  return s === '1' || s === 'true' || s === 'yes';
}

// ---------------- helpers (roles / regions access) ----------------
function roleOf(u) {
  return String(u?.role || '').toLowerCase().trim();
}

function isSuper(u) {
  return roleOf(u) === 'superadmin';
}

function isAdmin(u) {
  return roleOf(u) === 'admin';
}

function ownCinOrConditions(cin) {
  return [{ reporterCin: cin }, { 'data.extra.cin': cin }];
}

function getClaimCin(claim) {
  return String(claim?.reporterCin || claim?.data?.extra?.cin || '').trim();
}

function getClaimRegionCanonical(claim) {
  const raw = String(claim?.data?.region || '').trim();
  return toCanonicalGovernorate(raw) || raw;
}

// ✅ ensure adminRegions are fresh (avoid stale token)
async function ensureAdminRegions(req) {
  if (!req.user?.id) return;

  const u = await User.findById(req.user.id).select('role adminRegions cin').lean();
  if (!u) return;

  req.user.role = u.role;
  req.user.cin = u.cin;
  req.user.adminRegions = Array.isArray(u.adminRegions) ? u.adminRegions : [];
}

function adminRegionsOf(reqUser) {
  const arr = Array.isArray(reqUser?.adminRegions) ? reqUser.adminRegions : [];
  const canon = arr
    .map((x) => toCanonicalGovernorate(x) || String(x).trim())
    .filter(Boolean);
  return [...new Set(canon)];
}

// ✅ admin with empty adminRegions => GLOBAL admin (sees all)
function isGlobalAdmin(reqUser) {
  return isAdmin(reqUser) && adminRegionsOf(reqUser).length === 0;
}

// ✅ access rules:
// - superadmin: all
// - admin global: all
// - admin regional: region OR own CIN
// - user: own CIN
function canAccessClaim(reqUser, claim) {
  if (!reqUser) return false;

  if (isSuper(reqUser)) return true;
  if (isGlobalAdmin(reqUser)) return true;

  const myCin = String(reqUser.cin || '').trim();
  if (!myCin) return false;

  const claimCin = getClaimCin(claim);
  const isMine = claimCin && myCin === claimCin;

  if (isAdmin(reqUser)) {
    const regions = adminRegionsOf(reqUser);
    const rCanon = getClaimRegionCanonical(claim);
    const inMyRegion = rCanon && regions.includes(rCanon);
    return isMine || inMyRegion;
  }

  return isMine;
}

// ✅ strict mine mode (even admin must match CIN when mine=1)
function canAccessClaimMine(reqUser, claim) {
  if (!reqUser) return false;
  const myCin = String(reqUser.cin || '').trim();
  if (!myCin) return false;
  const claimCin = getClaimCin(claim);
  return myCin === claimCin;
}

// ---------------- controllers ----------------

// ✅ create claim: must be logged-in
exports.createClaim = async (req, res) => {
  try {
    if (!req.user?.id) return res.status(401).json({ error: 'Unauthorized' });

    const me = await User.findById(req.user.id).select('fullName cin').lean();
    if (!me) return res.status(401).json({ error: 'Unauthorized' });

    const reporterCin = String(me.cin || '').trim();
    const fullName = String(me.fullName || '').trim();

    if (!/^\d{8}$/.test(reporterCin)) {
      return res.status(400).json({ error: 'Your account CIN is invalid. Please login again.' });
    }
    if (!fullName || fullName.length < 3) {
      return res.status(400).json({ error: 'Your account fullName is invalid. Please update your profile.' });
    }

    const payload = req.body ?? {};
    const data = payload?.data && typeof payload.data === 'object' ? payload.data : {};

    const type = String(data.type ?? '').trim().toLowerCase();
    const domaine = String(data.domaine ?? '').trim();
    const sousDomaine = String(data.sousDomaine ?? '').trim();
    const description = String(data.description ?? '').trim();

    const prestataire = String(data.prestataire ?? '').trim();
    const dateIncident = String(data.dateIncident ?? '').trim();
    const contact = String(data.contact ?? '').trim();

    const regionRaw = String(data.region ?? '').trim();
    const regionCanon = toCanonicalGovernorate(regionRaw);

    const extraIn =
      data?.extra && typeof data.extra === 'object' && !Array.isArray(data.extra) ? data.extra : {};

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

    // ✅ REQUIRED: region must be a valid Tunisia governorate (canonicalized)
    if (!regionCanon) {
      return res.status(400).json({ error: "'region' is required and must be a valid governorate." });
    }

    if (!declarationAccepted) {
      return res.status(400).json({ error: 'You must accept the declaration to submit.' });
    }

    const trackingNumber = await generateTrackingNumber(new Date());
    const reporterUserId = req.user.id;

    const extra = sanitizeExtra(extraIn);
    extra.fullName = fullName;
    extra.cin = reporterCin;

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

        // ✅ save canonical
        region: regionCanon,
        // regionKey is auto filled by Claim pre('validate') hook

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
    await ensureAdminRegions(req);

    const qRaw = String(req.query.q ?? '').trim();
    const q = qRaw.length > 100 ? qRaw.slice(0, 100) : qRaw;

    const mine = isMineQuery(req.query.mine);

    const myCin = String(req.user?.cin || '').trim();
    if (!myCin) {
      return res.status(401).json({ error: 'Missing CIN in token. Please login again.' });
    }

    // ✅ base filter by role
    let baseFilter;

    if (isSuper(req.user)) {
      baseFilter = mine ? { $or: ownCinOrConditions(myCin) } : {};
    } else if (isAdmin(req.user)) {
      if (mine) {
        baseFilter = { $or: ownCinOrConditions(myCin) };
      } else if (isGlobalAdmin(req.user)) {
        baseFilter = {};
      } else {
        const regions = adminRegionsOf(req.user);

        // ✅ robust region query: match by regionKey (new docs) OR legacy region strings (old docs)
        const regionKeys = regions.map((r) => normKey(r));
        const regionValues = Array.from(new Set(regions.flatMap((r) => variantsForGovernorate(r))));

        const or = [...ownCinOrConditions(myCin)];

        if (regions.length) {
          or.push({ 'data.regionKey': { $in: regionKeys } });
          or.push({ 'data.region': { $in: regionValues } });
        }

        baseFilter = { $or: or };
      }
    } else {
      baseFilter = { $or: ownCinOrConditions(myCin) };
    }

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
    await ensureAdminRegions(req);

    const { id } = req.params;
    const mine = isMineQuery(req.query.mine);

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id.' });
    }

    const doc = await Claim.findById(id).lean();
    if (!doc) return res.status(404).json({ error: 'Not found.' });

    if (mine) {
      if (!canAccessClaimMine(req.user, doc)) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      return res.json(doc);
    }

    if (!canAccessClaim(req.user, doc)) {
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
    await ensureAdminRegions(req);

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
    await ensureAdminRegions(req);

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
    await ensureAdminRegions(req);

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
    await ensureAdminRegions(req);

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


// ---------------- PUBLIC SAFE (ALL TICKETS) ----------------
// Hides sensitive data: contact/address/extra/proofs/reporterCin/etc.

const PUBLIC_SAFE_SELECT =
  'trackingNumber status createdAt updatedAt ' +
  'data.type data.domaine data.sousDomaine data.designation data.description ' +
  'data.prestataire data.canal data.referenceId data.amountTnd ' +
  'data.region data.dateIncident';

// GET /api/claims/all?q=&region=&sortBy=createdAt|region&order=asc|desc
exports.listPublicClaims = async (req, res) => {
  try {
    const qRaw = String(req.query.q ?? '').trim();
    const q = qRaw.length > 100 ? qRaw.slice(0, 100) : qRaw;

    const regionRaw = String(req.query.region ?? '').trim();
    const regionCanon = regionRaw ? (toCanonicalGovernorate(regionRaw) || regionRaw) : '';

    const sortBy = String(req.query.sortBy ?? 'createdAt').toLowerCase().trim();
    const orderRaw = String(req.query.order ?? 'desc').toLowerCase().trim();
    const order = orderRaw === 'asc' ? 1 : -1;

    let filter = {};

    // optional region filter (robust for legacy values)
    if (regionCanon) {
      const regionKeys = [normKey(regionCanon)];
      const regionValues = variantsForGovernorate(regionCanon);
      filter = {
        $or: [
          { 'data.regionKey': { $in: regionKeys } }, // ok if field doesn't exist
          { 'data.region': { $in: regionValues } },
        ],
      };
    }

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
      filter = Object.keys(filter).length ? { $and: [filter, search] } : search;
    }

    let sort = { createdAt: -1 };
    if (sortBy === 'region') {
      sort = { 'data.region': order, createdAt: -1 };
    } else {
      sort = { createdAt: order };
    }

    const items = await Claim.find(filter)
      .select(PUBLIC_SAFE_SELECT)
      .sort(sort)
      .limit(500)
      .lean();

    return res.json(items);
  } catch (err) {
    console.error('[listPublicClaims]', err);
    return res.status(500).json({ error: 'Server error.' });
  }
};

// GET /api/claims/all/:id
exports.getPublicClaim = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id.' });
    }

    const doc = await Claim.findById(id).select(PUBLIC_SAFE_SELECT).lean();
    if (!doc) return res.status(404).json({ error: 'Not found.' });

    return res.json(doc);
  } catch (err) {
    console.error('[getPublicClaim]', err);
    return res.status(500).json({ error: 'Server error.' });
  }
};