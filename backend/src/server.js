const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const { connectDB } = require('./config/db');

dotenv.config();

const app = express();

app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));
app.use(cors());

app.get('/health', (_req, res) => res.json({ ok: true }));

// auth routes
app.use('/api/auth', require('./routes/auth'));

// claims routes
app.use('/api/claims', require('./routes/claims'));

// ✅ superadmin routes
app.use('/api/superadmin', require('./routes/superadmin'));

// 404
app.use((req, res) => res.status(404).json({ error: 'Not found.' }));

// error handler
app.use((err, _req, res, _next) => {
  console.error('[Unhandled]', err);
  res.status(500).json({ error: 'Server error.' });
});

const port = Number(process.env.PORT || 3000);
const uri = process.env.MONGODB_URI;

connectDB(uri)
  .then(() => {
    app.listen(port, () => console.log(`[API] http://localhost:${port}`));
  })
  .catch((e) => {
    console.error('[DB] Connection failed', e);
    process.exit(1);
  });
