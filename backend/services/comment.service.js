const commentModel = require('../models/comment.model');
const createHttpError = require('../utils/http-error');
const { assertForumUser, parseId, requiredText, requirePost } = require('./post.service');

function mapComment(comment) {
    return {
        comment_id: comment.comment_id,
        post_id: comment.post_id,
        author: {
            id: comment.author_id,
            full_name: comment.author_full_name,
            email: comment.author_email,
            role: comment.author_role
        },
        body: comment.body,
        created_at: comment.created_at,
        updated_at: comment.updated_at
    };
}

async function requireComment(commentId) {
    const comment = await commentModel.findCommentById(parseId(commentId, 'comment id'));
    if (!comment) throw createHttpError(404, 'Forum comment not found.');
    return comment;
}

async function getComments(session, postId) {
    assertForumUser(session);
    const post = await requirePost(postId);
    const comments = await commentModel.findCommentsByPostId(post.post_id);
    return comments.map(mapComment);
}

async function createComment(session, postId, body) {
    assertForumUser(session);
    const post = await requirePost(postId);
    const text = requiredText(body.body, 'body');
    return mapComment(await commentModel.createComment({
        postId: post.post_id,
        authorId: session.userId,
        body: text
    }));
}

async function updateComment(session, commentId, body) {
    assertForumUser(session);
    const existing = await requireComment(commentId);
    if (existing.author_id !== session.userId) {
        throw createHttpError(403, 'You may only edit your own forum comments.');
    }
    const text = requiredText(body.body, 'body');
    const updated = await commentModel.updateComment({
        commentId: existing.comment_id,
        authorId: session.userId,
        body: text
    });
    if (!updated) throw createHttpError(409, 'Forum comment changed before the update completed.');
    return mapComment(updated);
}

async function deleteComment(session, commentId) {
    assertForumUser(session);
    const existing = await requireComment(commentId);
    if (existing.author_id !== session.userId) {
        throw createHttpError(403, 'You may only delete your own forum comments.');
    }
    if (!(await commentModel.deleteComment(existing.comment_id, session.userId))) {
        throw createHttpError(409, 'Forum comment changed before deletion completed.');
    }
}

async function getMyComments(session, limit = 10) {
    assertForumUser(session);
    return (await commentModel.findCommentsByAuthorId(session.userId, limit)).map(mapComment);
}

async function getRecentComments(session, limit = 10) {
    assertForumUser(session);
    return (await commentModel.findRecentComments(limit)).map(mapComment);
}

async function getRecentCommentsOnMyPosts(session, limit = 10) {
    assertForumUser(session);
    return (
        await commentModel.findRecentCommentsOnPostsByAuthorId(session.userId, limit)
    ).map(mapComment);
}

module.exports = {
    getComments,
    createComment,
    updateComment,
    deleteComment,
    getMyComments,
    getRecentComments,
    getRecentCommentsOnMyPosts
};
