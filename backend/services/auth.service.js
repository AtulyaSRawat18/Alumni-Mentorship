const bcrypt = require('bcrypt');
const authModel = require('../models/auth.model');
const createHttpError = require('../utils/http-error');

// Administrative accounts must be provisioned through a trusted operational path.
const ALLOWED_SIGNUP_ROLES = ['Student', 'Mentor'];
const PASSWORD_MIN_LENGTH = 8;
const SALT_ROUNDS = 12;

function normalizeEmail(value) {
    return String(value || '').trim().toLowerCase();
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function signup(body) {
    const fullName = String(body.full_name || '').trim();
    const email = normalizeEmail(body.email);
    const password = String(body.password || '');
    const role = String(body.role || '').trim();

    if (!fullName || !email || !password || !role) {
        throw createHttpError(400, 'full_name, email, password, and role are required');
    }
    if (!isValidEmail(email)) {
        throw createHttpError(400, 'Invalid email format');
    }
    if (password.length < PASSWORD_MIN_LENGTH) {
        throw createHttpError(400, `Password must be at least ${PASSWORD_MIN_LENGTH} characters long`);
    }
    if (!ALLOWED_SIGNUP_ROLES.includes(role)) {
        throw createHttpError(400, 'Role must be Student or Mentor');
    }
    if (await authModel.findUserByEmail(email)) {
        throw createHttpError(409, 'Email already registered');
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    try {
        return await authModel.createUser({ fullName, email, passwordHash, role });
    } catch (error) {
        // The unique constraint closes the race between the lookup and insert.
        if (error.code === '23505') {
            throw createHttpError(409, 'Email already registered');
        }
        throw error;
    }
}

async function authenticate(body) {
    const email = normalizeEmail(body.email);
    const password = String(body.password || '');

    if (!email || !password) {
        throw createHttpError(400, 'email and password are required');
    }
    if (!isValidEmail(email)) {
        throw createHttpError(400, 'Invalid email format');
    }

    const user = await authModel.findUserByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        throw createHttpError(401, 'Invalid email or password');
    }

    return {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role
    };
}

async function getCurrentUser(userId) {
    const user = await authModel.findUserById(userId);
    if (!user) {
        throw createHttpError(404, 'User not found');
    }
    return user;
}

async function updateCurrentUser(userId, body) {
    const fullName = String(body.full_name || '').trim();
    const email = normalizeEmail(body.email);
    if (!fullName || !email) throw createHttpError(400, 'full_name and email are required');
    if (!isValidEmail(email)) throw createHttpError(400, 'Invalid email format');

    const existing = await authModel.findUserByEmail(email);
    if (existing && existing.id !== userId) throw createHttpError(409, 'Email already registered');

    try {
        const user = await authModel.updateUser(userId, { fullName, email });
        if (!user) throw createHttpError(404, 'User not found');
        return user;
    } catch (error) {
        if (error.code === '23505') throw createHttpError(409, 'Email already registered');
        throw error;
    }
}

module.exports = { signup, authenticate, getCurrentUser, updateCurrentUser };
