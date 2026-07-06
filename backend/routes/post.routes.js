const express = require('express');
const postController = require('../controllers/post.controller');
const commentController = require('../controllers/comment.controller');
const { requireLogin, requireRole } = require('../middleware/auth.middleware');

const router = express.Router();
const forumAccess = [requireLogin, requireRole('Student', 'Mentor')];

router.get('/posts', ...forumAccess, postController.getPosts);
router.get('/posts/:id', ...forumAccess, postController.getPostById);
router.post('/posts', ...forumAccess, postController.createPost);
router.patch('/posts/:id', ...forumAccess, postController.updatePost);
router.delete('/posts/:id', ...forumAccess, postController.deletePost);
router.get('/posts/:id/comments', ...forumAccess, commentController.getComments);
router.post('/posts/:id/comments', ...forumAccess, commentController.createComment);

module.exports = router;
