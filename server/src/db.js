import mongoose from 'mongoose';

/**
 * Connect to MongoDB.
 * - If MONGODB_URI is set we use it (local mongod, Atlas, ...).
 * - Otherwise we start an in-memory MongoDB so the demo runs anywhere.
 */
export async function connectDB() {
  const uri = (process.env.MONGODB_URI || '').trim();

  if (uri) {
    await mongoose.connect(uri);
    console.log('[db] connected to MongoDB');
    return { uri, memory: false };
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const mem = await MongoMemoryServer.create();
  const memUri = mem.getUri('poultry_farm');
  await mongoose.connect(memUri);
  console.log('[db] MONGODB_URI is not set: started an in-memory MongoDB (demo mode).');
  console.log('[db] demo data is recreated on every restart.');
  return { uri: memUri, memory: true, server: mem };
}
