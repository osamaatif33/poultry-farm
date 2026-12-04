/**
 * Warm the in-memory MongoDB binary during the build step so the first request
 * on a free host doesn't pay for the download. Safe to fail: the app falls back
 * to downloading at startup.
 */
try {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const server = await MongoMemoryServer.create();
  console.log('[warm] mongod ready at', server.getUri());
  await server.stop();
  process.exit(0);
} catch (error) {
  console.warn('[warm] skipped:', error.message);
  process.exit(0);
}
