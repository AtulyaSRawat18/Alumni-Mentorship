const authService = require('./auth.service');
const bookingService = require('./booking.service');
const mentorService = require('./mentor.service');
const postService = require('./post.service');
const commentService = require('./comment.service');
const createHttpError = require('../utils/http-error');

const DASHBOARD_LIST_LIMIT = 5;

function assertDashboardRole(session, role) {
    if (!session || !session.userId) throw createHttpError(401, 'Login required.');
    if (session.role !== role) {
        throw createHttpError(403, `Only ${role.toLowerCase()}s may access this dashboard.`);
    }
}

async function getStudentDashboard(session) {
    assertDashboardRole(session, 'Student');

    // Independent module reads run concurrently to keep dashboard latency bounded.
    const [account, bookingData, myPosts, commentsReceived, forumStats, mentors] = await Promise.all([
        authService.getCurrentUser(session.userId),
        bookingService.getStudentDashboardData(session),
        postService.getMyPosts(session, DASHBOARD_LIST_LIMIT),
        commentService.getRecentCommentsOnMyPosts(session, DASHBOARD_LIST_LIMIT),
        postService.getForumActivityStats(session),
        mentorService.getMentors({
            accepting: true,
            sort: 'newest',
            order: 'desc',
            page: 1,
            limit: DASHBOARD_LIST_LIMIT
        })
    ]);

    return {
        profile: { account, mentor_profile: null },
        bookings: {
            upcoming_accepted: bookingData.upcoming_accepted,
            pending_requests: bookingData.pending_requests,
            completed_sessions: bookingData.completed_sessions,
            recently_cancelled: bookingData.recently_cancelled
        },
        forum: {
            my_posts: myPosts,
            recent_comments_on_my_posts: commentsReceived
        },
        recommended_mentors: mentors.mentors,
        statistics: {
            total_bookings: bookingData.statistics.total_bookings,
            completed_sessions: bookingData.statistics.completed_sessions,
            pending_requests: bookingData.statistics.pending_requests,
            forum_posts_created: forumStats.forum_posts,
            forum_comments_created: forumStats.forum_comments
        }
    };
}

async function getMentorDashboard(session) {
    assertDashboardRole(session, 'Mentor');

    const [account, mentorProfile, bookingData, recentPosts, commentsReceived, forumStats] = await Promise.all([
        authService.getCurrentUser(session.userId),
        mentorService.getOwnMentorProfile(session).catch(error => {
            if (error.statusCode === 404) return null;
            throw error;
        }),
        bookingService.getMentorDashboardData(session),
        postService.getPosts(session, { sort: 'newest', page: 1, limit: DASHBOARD_LIST_LIMIT }),
        commentService.getRecentCommentsOnMyPosts(session, DASHBOARD_LIST_LIMIT),
        postService.getForumActivityStats(session)
    ]);

    return {
        profile: { account, mentor_profile: mentorProfile },
        bookings: {
            pending_requests: bookingData.pending_requests,
            accepted_upcoming: bookingData.accepted_upcoming,
            completed_sessions: bookingData.completed_sessions
        },
        forum: {
            recent_posts: recentPosts.posts,
            recent_comments_received: commentsReceived
        },
        recommended_mentors: [],
        statistics: {
            total_students_mentored: bookingData.statistics.total_students_mentored,
            pending_requests: bookingData.statistics.pending_requests,
            accepted_bookings: bookingData.statistics.accepted_bookings,
            completed_sessions: bookingData.statistics.completed_sessions,
            forum_posts: forumStats.forum_posts,
            forum_comments: forumStats.forum_comments
        }
    };
}

module.exports = { getStudentDashboard, getMentorDashboard };
