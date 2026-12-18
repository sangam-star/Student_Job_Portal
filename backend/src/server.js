const app = require('./app');
const env = require('./config/env');
const { testConnection } = require('./config/db');

async function startServer() {
  try {
    await testConnection();
    console.log('MySQL connection established.');
  } catch (err) {
    console.warn('Warning: Could not connect to MySQL on startup:', err.message);
    console.warn('Ensure XAMPP MySQL is running and database is initialized (npm run db:init).');
  }

  app.listen(env.port, () => {
    console.log(`Smart Student Job Portal API listening on port ${env.port} (${env.nodeEnv})`);
  });
}

startServer();
