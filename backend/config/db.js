const { Pool } = require('pg');
const env = require('./env');

const database = env.database;
if (!database.connectionString && !(database.host && database.port && database.database && database.user && database.password)) {
    throw new Error('Set DATABASE_URL or all of DB_HOST, DB_PORT, DB_NAME, DB_USER, and DB_PASSWORD.');
}

const connection = database.connectionString
    ? { connectionString: database.connectionString }
    : {
        host: database.host,
        port: database.port,
        database: database.database,
        user: database.user,
        password: database.password,
        ...(database.ssl ? { ssl: { rejectUnauthorized: true } } : {})
    };

const pool = new Pool({
    ...connection,
    connectionTimeoutMillis: database.connectionTimeoutMillis,
    idleTimeoutMillis: database.idleTimeoutMillis,
    max: database.max
});

async function testConnection() {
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
