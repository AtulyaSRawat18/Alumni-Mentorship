const postModel = require('../models/post.model');
const createHttpError = require('../utils/http-error');

const CATEGORIES = [
    'Career Guidance',
    'Internships',
    'Higher Studies',
    'Open Source',
    'Competitive Programming',
    'Cybersecurity',
    'AI / ML',
    'Web Development',
    'General Discussion',
    'Placements'
];
const SORTS = ['newest', 'oldest', 'most commented'];

function assertForumUser(session) {
    if (!session || !session.userId) throw createHttpError(401, 'Login required.');
    if (!['Student', 'Mentor'].includes(session.role)) {
        throw createHttpError(403, 'Only students and mentors may use the discussion forum.');
    }
}

function parseId(value, name) {
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0) throw createHttpError(400, `${name} must be a positive integer.`);
    return id;
}

function requiredText(value, field, maximum) {
    const text = String(value ?? '').trim();
    if (!text) throw createHttpError(400, `${field} is required.`);
    if (maximum && text.length > maximum) {
        throw createHttpError(400, `${field} must not exceed ${maximum} characters.`);
    }
    return text;
}

function validatePost(body) {
    const category = requiredText(body.category, 'category');
    if (!CATEGORIES.includes(category)) {
        throw createHttpError(400, `category must be one of: ${CATEGORIES.join(', ')}.`);
    }
    return {
        title: requiredText(body.title, 'title', 200),
        body: requiredText(body.body, 'body'),
        category
    };
}

function positiveQuery(value, field, fallback, maximum) {
    if (value === undefined || value === '') return fallback;
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0) throw createHttpError(400, `${field} must be a positive integer.`);
    return maximum ? Math.min(parsed, maximum) : parsed;
}

function validateFilters(query) {
    const category = String(query.category || '').trim() || null;
    if (category && !CATEGORIES.includes(category)) throw createHttpError(400, 'Invalid forum category.');

    const normalizedSort = String(query.sort || 'newest').trim().toLowerCase().replace(/[-_]+/g, ' ');
    if (!SORTS.includes(normalizedSort)) {
        throw createHttpError(400, 'sort must be newest, oldest, or most commented.');
    }

    const authorValue = String(query.author || '').trim();
    const explicitAuthorId = query.authorId ?? query.author_id;
    const authorId = explicitAuthorId
        ? parseId(explicitAuthorId, 'authorId')
        : /^\d+$/.test(authorValue) ? parseId(authorValue, 'author') : null;
    const page = positiveQuery(query.page, 'page', 1);
    const limit = positiveQuery(query.limit, 'limit', 20, 100);

    return {
        category,
        authorId,
        author: authorId ? null : authorValue || null,
        keyword: String(query.keyword || '').trim() || null,
        sort: normalizedSort,
        page,
        limit,
        offset: (page - 1) * limit
    };
}

function mapPost(post) {
    return {
        post_id: post.post_id,
        author: {
            id: post.author_id,
            full_name: post.author_full_name,
            email: post.author_email,
            role: post.author_role
        },
        title: post.title,
        body: post.body,
        category: post.category,
        comment_count: post.comment_count,
        created_at: post.created_at,
        updated_at: post.updated_at
    };
}

async function requirePost(postId) {
    const post = await postModel.findPostById(parseId(postId, 'post id'));
    if (!post) throw createHttpError(404, 'Forum post not found.');
    return post;
}

async function getPosts(session, query) {
    assertForumUser(session);
    const filters = validateFilters(query);
    const result = await postModel.findPosts(filters);
    return {
        posts: result.posts.map(mapPost),
        pagination: {
            current_page: filters.page,
            page_size: filters.limit,
            total_posts: result.total,
            total_pages: Math.ceil(result.total / filters.limit)
        }
    };
}

async function getPostById(session, postId) {
    assertForumUser(session);
    return mapPost(await requirePost(postId));
}

async function createPost(session, body) {
    assertForumUser(session);
    const payload = validatePost(body);
    return mapPost(await postModel.createPost({ authorId: session.userId, ...payload }));
}

async function updatePost(session, postId, body) {
    assertForumUser(session);
    const existing = await requirePost(postId);
    if (existing.author_id !== session.userId) {
        throw createHttpError(403, 'You may only edit your own forum posts.');
    }

    const payload = validatePost({
        title: body.title ?? existing.title,
        body: body.body ?? existing.body,
        category: body.category ?? existing.category
    });
    // Owner-scoped SQL is a second guard if ownership changes between read and write.
    const updated = await postModel.updatePost({
        postId: existing.post_id,
        authorId: session.userId,
        ...payload
    });
    if (!updated) throw createHttpError(409, 'Forum post changed before the update completed.');
    return mapPost(updated);
}

async function deletePost(session, postId) {
    assertForumUser(session);
    const existing = await requirePost(postId);
    if (existing.author_id !== session.userId) {
        throw createHttpError(403, 'You may only delete your own forum posts.');
    }
    if (!(await postModel.deletePost(existing.post_id, session.userId))) {
        throw createHttpError(409, 'Forum post changed before deletion completed.');
    }
}

// Reusable dashboard methods deliberately share the same authorization and mapping rules.
async function getMyPosts(session, limit = 10) {
    assertForumUser(session);
    const result = await postModel.findPosts({
        authorId: session.userId,
        sort: 'newest',
        limit,
        offset: 0
    });
    return result.posts.map(mapPost);
}

async function getUnansweredPosts(session, limit = 10) {
    assertForumUser(session);
    return (await postModel.findUnansweredPosts(limit)).map(mapPost);
}

async function getPostCountsByCategory(session) {
    assertForumUser(session);
    return postModel.countPostsByCategory();
}

async function getForumActivityStats(session) {
    assertForumUser(session);
    return postModel.getForumActivityStats(session.userId);
}

module.exports = {
    CATEGORIES,
    assertForumUser,
    parseId,
    requiredText,
    requirePost,
    getPosts,
    getPostById,
    createPost,
    updatePost,
    deletePost,
    getMyPosts,
    getUnansweredPosts,
    getPostCountsByCategory,
    getForumActivityStats
};
