const mentorService = require('../services/mentor.service');

async function getMentors(req, res, next) {
    try {
        const result = await mentorService.getMentors(req.query);
        return res.status(200).json({
            success: true,
            message: 'Mentor profiles fetched successfully',
            data: result.mentors,
            pagination: result.pagination
        });
    } catch (error) {
        return next(error);
    }
}

async function getMentorById(req, res, next) {
    try {
        const mentor = await mentorService.getMentorById(req.params.id);
        return res.status(200).json({ success: true, message: 'Mentor profile fetched successfully', data: mentor });
    } catch (error) {
        return next(error);
    }
}

async function createProfile(req, res, next) {
    try {
        const profile = await mentorService.createProfile(req.session, req.body, req.query);
        return res.status(201).json({ success: true, message: 'Mentor profile created successfully', data: profile });
    } catch (error) {
        return next(error);
    }
}

async function getOwnProfile(req, res, next) {
    try {
        const profile = await mentorService.getOwnMentorProfile(req.session);
        return res.status(200).json({ success: true, message: 'Mentor profile fetched successfully', data: profile });
    } catch (error) {
        return next(error);
    }
}

async function updateProfile(req, res, next) {
    try {
        const profile = await mentorService.updateProfile(req.session, req.body, req.query);
        return res.status(200).json({ success: true, message: 'Mentor profile updated successfully', data: profile });
    } catch (error) {
        return next(error);
    }
}

async function deleteProfile(req, res, next) {
    try {
        await mentorService.deleteProfile(req.session, req.body, req.query);
        return res.status(200).json({ success: true, message: 'Mentor profile deleted successfully' });
    } catch (error) {
        return next(error);
    }
}

module.exports = { getMentors, getMentorById, getOwnProfile, createProfile, updateProfile, deleteProfile };
