require('dotenv').config({ quiet: true });

const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME || 'alumni_platform',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: Number(process.env.DB_IDLE_TIMEOUT_MS) || 30000,
    max: Number(process.env.DB_POOL_MAX) || 10
});

async function testConnection() {
    if (!process.env.DB_PASSWORD) {
        throw new Error('DB_PASSWORD is not configured. Create a .env file from .env.example and set your PostgreSQL password.');
    }

    try {
        const client = await pool.connect();
        console.log('PostgreSQL connected successfully');
        client.release();
    } catch (error) {
        console.error('PostgreSQL connection failed:', error.message);
        throw error;
    }
}

module.exports = {
    pool,
    testConnection
};
