const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

async function runMigration() {
  const file = process.argv[2] || path.join(__dirname, 'migrations', '001_auth_hardening.sql');
  const sql = fs.readFileSync(file, 'utf8');
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'student_job_portal',
    multipleStatements: true,
  });
  try {
    console.log(`Running migration: ${path.basename(file)}`);
    await connection.query(sql);
    console.log('Migration completed successfully.');
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  runMigration().catch((err) => {
    console.error('Migration failed:', err.message);
    process.exit(1);
  });
}

module.exports = { runMigration };
