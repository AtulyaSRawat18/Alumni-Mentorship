const dashboardService = require('../services/dashboard.service');

async function getStudentDashboard(req, res, next) {
    try {
        const dashboard = await dashboardService.getStudentDashboard(req.session);
        return res.status(200).json({
            success: true,
            message: 'Student dashboard fetched successfully.',
            dashboard
        });
    } catch (error) {
        return next(error);
    }
}

async function getMentorDashboard(req, res, next) {
    try {
        const dashboard = await dashboardService.getMentorDashboard(req.session);
        return res.status(200).json({
            success: true,
            message: 'Mentor dashboard fetched successfully.',
            dashboard
        });
    } catch (error) {
        return next(error);
    }
}

module.exports = { getStudentDashboard, getMentorDashboard };
