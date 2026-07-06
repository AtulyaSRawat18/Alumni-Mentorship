const mentorModel = require('../models/mentor.model');
const createHttpError = require('../utils/http-error');

const VALID_DURATIONS = [30, 45, 60];
const VALID_MODES = ['Online', 'Offline', 'Hybrid'];
const VALID_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const VALID_EXPERIENCE = ['0-2', '3-5', '5-10', '10+'];
const VALID_SORTS = ['name', 'experience', 'company', 'newest', 'oldest'];
const VALID_ORDERS = ['asc', 'desc'];

function optionalString(value) {
    if (value === undefined || value === null) return null;
    const text = String(value).trim();
    return text || null;
}

function optionalInteger(value, fieldName) {
    if (value === undefined || value === null || value === '') return null;
    const parsed = Number(value);
    if (!Number.isInteger(parsed)) throw createHttpError(400, `${fieldName} must be an integer`);
    return parsed;
}

function optionalBoolean(value, fieldName, defaultValue) {
    if (value === undefined || value === null || value === '') return defaultValue;
    if (value === true || value === 'true') return true;
    if (value === false || value === 'false') return false;
    throw createHttpError(400, `${fieldName} must be true or false`);
}

function isValidUrl(value) {
    if (!value) return true;
    try {
        const url = new URL(value);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (error) {
        return false;
    }
}

function validateProfile(body) {
    const years = optionalInteger(body.years_of_experience, 'years_of_experience');
    const graduationYear = optionalInteger(body.graduation_year, 'graduation_year');
    const duration = optionalInteger(body.preferred_session_duration, 'preferred_session_duration');
    const maxMentees = optionalInteger(body.max_active_mentees, 'max_active_mentees');
    const mode = optionalString(body.session_mode);

    if (years === null || years < 0) {
        throw createHttpError(400, 'years_of_experience must be a non-negative integer');
    }
    if (graduationYear !== null && (graduationYear < 1900 || graduationYear > new Date().getFullYear() + 10)) {
        throw createHttpError(400, 'graduation_year must be valid');
    }
    if (duration !== null && !VALID_DURATIONS.includes(duration)) {
        throw createHttpError(400, 'preferred_session_duration must be 30, 45, or 60');
    }
    if (mode !== null && !VALID_MODES.includes(mode)) {
        throw createHttpError(400, 'session_mode must be Online, Offline, or Hybrid');
    }
    if (maxMentees !== null && maxMentees < 0) {
        throw createHttpError(400, 'max_active_mentees must be a non-negative integer');
    }

    for (const field of ['profile_photo_url', 'linkedin_url', 'github_url', 'portfolio_url']) {
        if (!isValidUrl(optionalString(body[field]))) {
            throw createHttpError(400, `${field} must be a valid http or https URL`);
        }
    }

    const industry = optionalString(body.industry);
    const summary = optionalString(body.professional_summary);
    const topics = optionalString(body.mentorship_topics);
    return {
        profile_photo_url: optionalString(body.profile_photo_url),
        headline: optionalString(body.headline),
        professional_summary: summary,
        company: optionalString(body.company),
        current_role: optionalString(body.current_role),
        industry,
        location: optionalString(body.location),
        years_of_experience: years,
        university: optionalString(body.university),
        degree: optionalString(body.degree),
        graduation_year: graduationYear,
        mentorship_topics: topics,
        preferred_session_duration: duration,
        session_mode: mode,
        accepting_bookings: optionalBoolean(body.accepting_bookings, 'accepting_bookings', true),
        max_active_mentees: maxMentees,
        linkedin_url: optionalString(body.linkedin_url),
        github_url: optionalString(body.github_url),
        portfolio_url: optionalString(body.portfolio_url),
        domain: industry,
        bio: summary,
        availability: topics
    };
}

function validateSkills(value) {
    if (value === undefined || value === null) return [];
    if (!Array.isArray(value)) throw createHttpError(400, 'skills must be an array');
    return [...new Set(value.map(optionalString).filter(Boolean))];
}

function validateAvailability(value) {
    if (value === undefined || value === null) return [];
    if (!Array.isArray(value)) throw createHttpError(400, 'availability_slots must be an array');

    return value.map((slot) => {
        const day = optionalString(slot.day_of_week);
        const start = optionalString(slot.start_time);
        const end = optionalString(slot.end_time);
        if (!VALID_DAYS.includes(day)) throw createHttpError(400, 'day_of_week must be a valid weekday');
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(start || '') || !/^([01]\d|2[0-3]):[0-5]\d$/.test(end || '')) {
            throw createHttpError(400, 'start_time and end_time must use HH:MM 24-hour format');
        }
        if (start >= end) throw createHttpError(400, 'start_time must be earlier than end_time');
        return { day_of_week: day, start_time: start, end_time: end };
    });
}

function commaList(value) {
    const text = optionalString(value);
    return text ? [...new Set(text.split(',').map(optionalString).filter(Boolean))] : [];
}

function positiveQuery(value, field, fallback, maximum) {
    if (value === undefined || value === null || value === '') return fallback;
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0) throw createHttpError(400, `${field} must be a positive integer`);
    return maximum ? Math.min(parsed, maximum) : parsed;
}

function buildFilters(query) {
    const experience = optionalString(query.experience);
    const mode = optionalString(query.sessionMode || query.session_mode);
    const sort = optionalString(query.sort) || 'newest';
    const order = (optionalString(query.order) || 'desc').toLowerCase();
    const graduationYear = optionalInteger(query.graduationYear || query.graduation_year, 'graduationYear');

    if (experience && !VALID_EXPERIENCE.includes(experience)) {
        throw createHttpError(400, 'experience must be one of 0-2, 3-5, 5-10, or 10+');
    }
    if (mode && !VALID_MODES.includes(mode)) throw createHttpError(400, 'sessionMode must be Online, Offline, or Hybrid');
    if (!VALID_SORTS.includes(sort)) throw createHttpError(400, 'sort must be name, experience, company, newest, or oldest');
    if (!VALID_ORDERS.includes(order)) throw createHttpError(400, 'order must be asc or desc');
    if (graduationYear !== null && (graduationYear < 1900 || graduationYear > new Date().getFullYear() + 10)) {
        throw createHttpError(400, 'graduationYear must be valid');
    }

    const acceptingValue = query.accepting ?? query.available;
    return {
        search: optionalString(query.search),
        industry: optionalString(query.industry),
        company: optionalString(query.company),
        location: optionalString(query.location),
        experience,
        skills: commaList(query.skill),
        topics: commaList(query.topic),
        sessionMode: mode,
        accepting: acceptingValue === undefined
            ? undefined
            : optionalBoolean(acceptingValue, query.accepting !== undefined ? 'accepting' : 'available'),
        graduationYear,
        sort,
        order,
        page: positiveQuery(query.page, 'page', 1),
        limit: positiveQuery(query.limit, 'limit', 10, 100)
    };
}

function managedUserId(session, body, query) {
    const value = session.role === 'Admin' ? body.user_id || query.user_id : session.userId;
    if (session.role === 'Admin' && !value) throw createHttpError(400, 'Admin requests must include user_id');
    const userId = Number(value);
    if (!Number.isInteger(userId) || userId <= 0) throw createHttpError(400, 'A valid user_id is required');
    return userId;
}

async function getMentors(query) {
    return mentorModel.findMentors(buildFilters(query));
}

async function getMentorById(value) {
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0) throw createHttpError(400, 'Mentor profile id must be a positive integer');
    const mentor = await mentorModel.findMentorById(id);
    if (!mentor) throw createHttpError(404, 'Mentor profile not found');
    return mentor;
}

async function getOwnMentorProfile(session) {
    if (!session || !session.userId) throw createHttpError(401, 'Login required.');
    if (session.role !== 'Mentor') throw createHttpError(403, 'Only mentors may access this profile.');
    const profile = await mentorModel.findMentorByUserId(session.userId);
    if (!profile) throw createHttpError(404, 'Mentor profile not found');
    return profile;
}

async function createProfile(session, body, query = {}) {
    const userId = managedUserId(session, body, query);
    if (await mentorModel.findProfileByUserId(userId)) throw createHttpError(409, 'Mentor profile already exists');
    return mentorModel.createProfile(userId, validateProfile(body), validateSkills(body.skills), validateAvailability(body.availability_slots));
}

async function updateProfile(session, body, query = {}) {
    const userId = managedUserId(session, body, query);
    const profile = await mentorModel.findProfileByUserId(userId);
    if (!profile) throw createHttpError(404, 'Mentor profile not found');
    return mentorModel.updateProfile(profile.id, validateProfile(body), validateSkills(body.skills), validateAvailability(body.availability_slots));
}

async function deleteProfile(session, body, query = {}) {
    const userId = managedUserId(session, body, query);
    const profile = await mentorModel.findProfileByUserId(userId);
    if (!profile) throw createHttpError(404, 'Mentor profile not found');
    await mentorModel.deleteProfile(profile.id);
}

module.exports = {
    getMentors,
    getMentorById,
    getOwnMentorProfile,
    createProfile,
    updateProfile,
    deleteProfile
};
