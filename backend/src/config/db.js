const mongoose = require('mongoose');

async function connectDB(uri) {
  if (!uri || typeof uri !== 'string') {
    throw new Error('[DB] MONGODB_URI is missing or invalid');
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    autoIndex: true,
  });

  console.log('[DB] MongoDB connected:', uri);
  return mongoose.connection;
}

module.exports = { connectDB };
