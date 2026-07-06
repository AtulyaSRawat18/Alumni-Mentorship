const authService = require('../services/auth.service');

async function regenerateSession(session) {
    await new Promise((resolve, reject) => {
        session.regenerate((error) => error ? reject(error) : resolve());
    });
}

async function signup(req, res, next) {
    try {
        const user = await authService.signup(req.body);
        return res.status(201).json({ success: true, message: 'Signup successful', data: { user } });
    } catch (error) {
        return next(error);
    }
}

async function login(req, res, next) {
    try {
        const user = await authService.authenticate(req.body);
        await regenerateSession(req.session);
        req.session.userId = user.id;
        req.session.role = user.role;
        req.session.full_name = user.full_name;

        return res.status(200).json({ success: true, message: 'Login successful', data: { user } });
    } catch (error) {
        return next(error);
    }
}

async function logout(req, res, next) {
    if (!req.session) {
        return res.status(200).json({ success: true, message: 'Logout successful' });
    }

    return req.session.destroy((error) => {
        if (error) {
            return next(error);
        }
        res.clearCookie('connect.sid');
        return res.status(200).json({ success: true, message: 'Logout successful' });
    });
}

async function getCurrentUser(req, res, next) {
    try {
        const user = await authService.getCurrentUser(req.session.userId);
        return res.status(200).json({
            success: true,
            message: 'Current user fetched successfully',
            data: { user }
        });
    } catch (error) {
        return next(error);
    }
}

async function updateCurrentUser(req, res, next) {
    try {
        const user = await authService.updateCurrentUser(req.session.userId, req.body);
        req.session.full_name = user.full_name;
        return res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: { user }
        });
    } catch (error) {
        return next(error);
    }
}

module.exports = { signup, login, logout, getCurrentUser, updateCurrentUser };
