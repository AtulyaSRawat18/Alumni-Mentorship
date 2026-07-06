const postService = require('../services/post.service');

async function getPosts(req, res, next) {
    try {
        const result = await postService.getPosts(req.session, req.query);
        return res.status(200).json({
            success: true,
            message: 'Forum posts fetched successfully.',
            posts: result.posts,
            pagination: result.pagination
        });
    } catch (error) {
        return next(error);
    }
}

async function getPostById(req, res, next) {
    try {
        const post = await postService.getPostById(req.session, req.params.id);
        return res.status(200).json({ success: true, message: 'Forum post fetched successfully.', post });
    } catch (error) {
        return next(error);
    }
}

async function createPost(req, res, next) {
    try {
        const post = await postService.createPost(req.session, req.body);
        return res.status(201).json({ success: true, message: 'Forum post created successfully.', post });
    } catch (error) {
        return next(error);
    }
}

async function updatePost(req, res, next) {
    try {
        const post = await postService.updatePost(req.session, req.params.id, req.body);
        return res.status(200).json({ success: true, message: 'Forum post updated successfully.', post });
    } catch (error) {
        return next(error);
    }
}

async function deletePost(req, res, next) {
    try {
        await postService.deletePost(req.session, req.params.id);
        return res.status(200).json({ success: true, message: 'Forum post deleted successfully.' });
    } catch (error) {
        return next(error);
    }
}

module.exports = { getPosts, getPostById, createPost, updatePost, deletePost };
