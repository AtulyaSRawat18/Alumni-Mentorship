function requireLogin(req, res, next) {
    if (!req.session || !req.session.userId) {
        return res.status(401).json({
            success: false,
            message: 'Login required'
        });
    }

    return next();
}

function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.session || !req.session.userId) {
            return res.status(401).json({
                success: false,
                message: 'Login required'
            });
        }

        if (!roles.includes(req.session.role)) {
            return res.status(403).json({
                success: false,
                message: 'Forbidden'
            });
        }

        return next();
    };
}

module.exports = {
    requireLogin,
    requireAuth: requireLogin,
    requireRole
};
