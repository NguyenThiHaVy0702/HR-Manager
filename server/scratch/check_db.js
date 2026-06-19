import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

async function check() {
  try {
    const conn = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE
    });

    const [rows] = await conn.query('SELECT email, is_active FROM accounts');
    console.log('--- Registered Accounts ---');
    console.table(rows);
    
    if (rows.length === 0) {
      console.log('No accounts found. You need to run: npm run seed');
    }

    await conn.end();
  } catch (err) {
    console.error('Failed to connect to DB:', err.message);
  }
}

check();
