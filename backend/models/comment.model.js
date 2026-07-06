const { pool } = require('../config/db');

const COMMENT_SELECT = `
    SELECT
        c.comment_id,
        c.post_id,
        c.author_id,
        author.full_name AS author_full_name,
        author.email AS author_email,
        author.role AS author_role,
        c.body,
        c.created_at,
        c.updated_at
    FROM forum_comments c
    INNER JOIN users author ON author.id = c.author_id
`;

async function findCommentsByPostId(postId) {
    const result = await pool.query(
        `${COMMENT_SELECT}
         WHERE c.post_id = $1
         ORDER BY c.created_at ASC, c.comment_id ASC`,
        [postId]
    );
    return result.rows;
}

async function findCommentById(commentId) {
    const result = await pool.query(
        `${COMMENT_SELECT} WHERE c.comment_id = $1`,
        [commentId]
    );
    return result.rows[0] || null;
}

async function createComment({ postId, authorId, body }) {
    const result = await pool.query(
        `INSERT INTO forum_comments (post_id, author_id, body)
         VALUES ($1, $2, $3)
         RETURNING comment_id`,
        [postId, authorId, body]
    );
    return findCommentById(result.rows[0].comment_id);
}

async function updateComment({ commentId, authorId, body }) {
    const result = await pool.query(
        `UPDATE forum_comments
         SET body = $1
         WHERE comment_id = $2 AND author_id = $3
         RETURNING comment_id`,
        [body, commentId, authorId]
    );
    return result.rows[0] ? findCommentById(result.rows[0].comment_id) : null;
}

async function deleteComment(commentId, authorId) {
    const result = await pool.query(
        `DELETE FROM forum_comments
         WHERE comment_id = $1 AND author_id = $2
         RETURNING comment_id`,
        [commentId, authorId]
    );
    return result.rowCount > 0;
}

// Supports future "My Comments" and "Recent Comments" dashboard widgets.
async function findCommentsByAuthorId(authorId, limit = 10) {
    const result = await pool.query(
        `${COMMENT_SELECT}
         WHERE c.author_id = $1
         ORDER BY c.created_at DESC
         LIMIT $2`,
        [authorId, limit]
    );
    return result.rows;
}

async function findRecentComments(limit = 10) {
    const result = await pool.query(
        `${COMMENT_SELECT}
         ORDER BY c.created_at DESC
         LIMIT $1`,
        [limit]
    );
    return result.rows;
}

async function findRecentCommentsOnPostsByAuthorId(authorId, limit = 10) {
    const result = await pool.query(
        `${COMMENT_SELECT}
         INNER JOIN forum_posts p ON p.post_id = c.post_id
         WHERE p.author_id = $1
           AND c.author_id <> $1
         ORDER BY c.created_at DESC
         LIMIT $2`,
        [authorId, limit]
    );
    return result.rows;
}

module.exports = {
    findCommentsByPostId,
    findCommentById,
    createComment,
    updateComment,
    deleteComment,
    findCommentsByAuthorId,
    findRecentComments,
    findRecentCommentsOnPostsByAuthorId
};
