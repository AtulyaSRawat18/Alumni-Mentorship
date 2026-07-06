const commentService = require('../services/comment.service');

async function getComments(req, res, next) {
    try {
        const comments = await commentService.getComments(req.session, req.params.id);
        return res.status(200).json({
            success: true,
            message: 'Forum comments fetched successfully.',
            comments
        });
    } catch (error) {
        return next(error);
    }
}

async function createComment(req, res, next) {
    try {
        const comment = await commentService.createComment(req.session, req.params.id, req.body);
        return res.status(201).json({ success: true, message: 'Forum comment created successfully.', comment });
    } catch (error) {
        return next(error);
    }
}

async function updateComment(req, res, next) {
    try {
        const comment = await commentService.updateComment(req.session, req.params.id, req.body);
        return res.status(200).json({ success: true, message: 'Forum comment updated successfully.', comment });
    } catch (error) {
        return next(error);
    }
}

async function deleteComment(req, res, next) {
    try {
        await commentService.deleteComment(req.session, req.params.id);
        return res.status(200).json({ success: true, message: 'Forum comment deleted successfully.' });
    } catch (error) {
        return next(error);
    }
}

module.exports = { getComments, createComment, updateComment, deleteComment };
