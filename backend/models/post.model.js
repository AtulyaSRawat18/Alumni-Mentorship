const { pool } = require('../config/db');

const POST_SELECT = `
    SELECT
        p.post_id,
        p.author_id,
        author.full_name AS author_full_name,
        author.email AS author_email,
        author.role AS author_role,
        p.title,
        p.body,
        p.category,
        p.created_at,
        p.updated_at,
        COUNT(c.comment_id)::INTEGER AS comment_count
    FROM forum_posts p
    INNER JOIN users author ON author.id = p.author_id
    LEFT JOIN forum_comments c ON c.post_id = p.post_id
`;

function buildPostFilters(filters) {
    const clauses = [];
    const values = [];
    const add = (sql, value) => {
        values.push(value);
        clauses.push(sql.replace('?', `$${values.length}`));
    };

    if (filters.category) add('p.category = ?', filters.category);
    if (filters.authorId) add('p.author_id = ?', filters.authorId);
    if (filters.author) {
        values.push(`%${filters.author}%`);
        const namePlaceholder = `$${values.length}`;
        values.push(`%${filters.author}%`);
        clauses.push(`(author.full_name ILIKE ${namePlaceholder} OR author.email ILIKE $${values.length})`);
    }
    if (filters.keyword) {
        add(
            `to_tsvector('simple', p.title || ' ' || p.body)
             @@ plainto_tsquery('simple', ?)`,
            filters.keyword
        );
    }

    return {
        whereSql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
        values
    };
}

function getSortSql(sort) {
    if (sort === 'oldest') return 'p.created_at ASC, p.post_id ASC';
    if (sort === 'most commented') return 'comment_count DESC, p.created_at DESC';
    return 'p.created_at DESC, p.post_id DESC';
}

async function findPosts(filters) {
    const { whereSql, values } = buildPostFilters(filters);
    const countResult = await pool.query(
        `SELECT COUNT(*)::INTEGER AS total
         FROM forum_posts p
         INNER JOIN users author ON author.id = p.author_id
         ${whereSql}`,
        values
    );

    const queryValues = [...values, filters.limit, filters.offset];
    const result = await pool.query(
        `${POST_SELECT}
         ${whereSql}
         GROUP BY p.post_id, author.id
         ORDER BY ${getSortSql(filters.sort)}
         LIMIT $${queryValues.length - 1}
         OFFSET $${queryValues.length}`,
        queryValues
    );

    return { posts: result.rows, total: countResult.rows[0].total };
}

async function findPostById(postId) {
    const result = await pool.query(
        `${POST_SELECT}
         WHERE p.post_id = $1
         GROUP BY p.post_id, author.id`,
        [postId]
    );
    return result.rows[0] || null;
}

async function createPost({ authorId, title, body, category }) {
    const result = await pool.query(
        `INSERT INTO forum_posts (author_id, title, body, category)
         VALUES ($1, $2, $3, $4)
         RETURNING post_id`,
        [authorId, title, body, category]
    );
    return findPostById(result.rows[0].post_id);
}

async function updatePost({ postId, authorId, title, body, category }) {
    const result = await pool.query(
        `UPDATE forum_posts
         SET title = $1, body = $2, category = $3
         WHERE post_id = $4 AND author_id = $5
         RETURNING post_id`,
        [title, body, category, postId, authorId]
    );
    return result.rows[0] ? findPostById(result.rows[0].post_id) : null;
}

async function deletePost(postId, authorId) {
    const result = await pool.query(
        'DELETE FROM forum_posts WHERE post_id = $1 AND author_id = $2 RETURNING post_id',
        [postId, authorId]
    );
    return result.rowCount > 0;
}

// Dashboard-ready aggregation; no schema changes are needed when a dashboard service is added.
async function countPostsByCategory() {
    const result = await pool.query(
        `SELECT category, COUNT(*)::INTEGER AS post_count
         FROM forum_posts
         GROUP BY category
         ORDER BY category ASC`
    );
    return result.rows;
}

async function findUnansweredPosts(limit = 10) {
    const result = await pool.query(
        `${POST_SELECT}
         GROUP BY p.post_id, author.id
         HAVING COUNT(c.comment_id) = 0
         ORDER BY p.created_at DESC
         LIMIT $1`,
        [limit]
    );
    return result.rows;
}

async function getForumActivityStats(authorId) {
    const result = await pool.query(
        `SELECT
            (SELECT COUNT(*)::INTEGER FROM forum_posts WHERE author_id = $1) AS forum_posts,
            (SELECT COUNT(*)::INTEGER FROM forum_comments WHERE author_id = $1) AS forum_comments`,
        [authorId]
    );
    return result.rows[0];
}

module.exports = {
    findPosts,
    findPostById,
    createPost,
    updatePost,
    deletePost,
    countPostsByCategory,
    findUnansweredPosts,
    getForumActivityStats
};
