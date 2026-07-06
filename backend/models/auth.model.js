const { pool } = require('../config/db');

async function findUserByEmail(email) {
    const result = await pool.query(
        `SELECT id, full_name, email, password_hash, role, created_at, updated_at
         FROM users
         WHERE email = $1`,
        [email]
    );

    return result.rows[0] || null;
}

async function createUser({ fullName, email, passwordHash, role }) {
    const result = await pool.query(
        `INSERT INTO users (full_name, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         RETURNING id, full_name, email, role, created_at, updated_at`,
        [fullName, email, passwordHash, role]
    );

    return result.rows[0];
}

async function findUserById(id) {
    const result = await pool.query(
        `SELECT id, full_name, email, role, created_at, updated_at
         FROM users
         WHERE id = $1`,
        [id]
    );

    return result.rows[0] || null;
}

async function updateUser(id, { fullName, email }) {
    const result = await pool.query(
        `UPDATE users
         SET full_name = $1, email = $2
         WHERE id = $3
         RETURNING id, full_name, email, role, created_at, updated_at`,
        [fullName, email, id]
    );
    return result.rows[0] || null;
}

module.exports = {
    findUserByEmail,
    createUser,
    findUserById,
    updateUser
};
