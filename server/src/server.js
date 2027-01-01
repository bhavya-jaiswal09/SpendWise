require('dotenv').config();

const validateConfig = require('./config/env');
const connectDB = require('./config/db');

const configureDns = () => {
  // Keep the local Atlas DNS workaround away from Render and production.
  if (process.env.RENDER || process.env.NODE_ENV === 'production') return;

  try {
    require('node:dns').setServers(['8.8.8.8']);
  } catch {
    console.warn('Could not set custom DNS servers');
  }
};

const startServer = async () => {
  const { port, errors } = validateConfig(process.env);
  if (errors.length) {
    console.error('Invalid startup configuration:', errors.join('; '));
    process.exitCode = 1;
    return;
  }

  configureDns();
  await connectDB();

  const app = require('./app');
  const RevokedToken = require('./models/RevokedToken');
  await RevokedToken.init();
  const server = app.listen(port, () => {
    console.log('SpendWise API server is listening');
  });
  server.on('error', () => {
    console.error('SpendWise API could not start listening');
    process.exit(1);
  });
};

startServer().catch(() => {
  console.error('SpendWise API startup failed');
  process.exit(1);
});
