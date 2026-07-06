const { pool } = require('../config/db');

const PROFILE_COLUMNS = [
    'profile_photo_url',
    'headline',
    'professional_summary',
    'company',
    '"current_role"',
    'industry',
    'location',
    'years_of_experience',
    'university',
    'degree',
    'graduation_year',
    'mentorship_topics',
    'preferred_session_duration',
    'session_mode',
    'accepting_bookings',
    'max_active_mentees',
    'linkedin_url',
    'github_url',
    'portfolio_url',
    'domain',
    'bio',
    'availability'
];

function buildProfileSelect() {
    return `
        SELECT
            mp.id,
            mp.user_id,
            u.full_name,
            u.email,
            mp.profile_photo_url,
            mp.headline,
            mp.professional_summary,
            mp.company,
            mp."current_role" AS current_role,
            mp.industry,
            mp.location,
            mp.years_of_experience,
            mp.university,
            mp.degree,
            mp.graduation_year,
            mp.mentorship_topics,
            mp.preferred_session_duration,
            mp.session_mode,
            mp.accepting_bookings,
            mp.max_active_mentees,
            mp.linkedin_url,
            mp.github_url,
            mp.portfolio_url,
            mp.created_at,
            mp.updated_at,
            COALESCE(
                array_agg(DISTINCT ms.skill_name) FILTER (WHERE ms.id IS NOT NULL),
                ARRAY[]::VARCHAR[]
            ) AS skills,
            COALESCE(
                jsonb_agg(
                    DISTINCT jsonb_build_object(
                        'id', ma.id,
                        'day_of_week', ma.day_of_week,
                        'start_time', to_char(ma.start_time, 'HH24:MI'),
                        'end_time', to_char(ma.end_time, 'HH24:MI')
                    )
                ) FILTER (WHERE ma.id IS NOT NULL),
                '[]'::jsonb
            ) AS availability_slots
        FROM mentor_profiles mp
        INNER JOIN users u ON u.id = mp.user_id
        LEFT JOIN mentor_skills ms ON ms.mentor_profile_id = mp.id
        LEFT JOIN mentor_availability ma ON ma.mentor_profile_id = mp.id
    `;
}

function mapProfile(row) {
    if (!row) {
        return null;
    }

    return {
        id: row.id,
        user_id: row.user_id,
        full_name: row.full_name,
        email: row.email,
        profile_photo_url: row.profile_photo_url,
        headline: row.headline,
        professional_summary: row.professional_summary,
        company: row.company,
        current_role: row.current_role,
        industry: row.industry,
        location: row.location,
        years_of_experience: row.years_of_experience,
        university: row.university,
        degree: row.degree,
        graduation_year: row.graduation_year,
        mentorship_topics: row.mentorship_topics,
        preferred_session_duration: row.preferred_session_duration,
        session_mode: row.session_mode,
        accepting_bookings: row.accepting_bookings,
        max_active_mentees: row.max_active_mentees,
        linkedin_url: row.linkedin_url,
        github_url: row.github_url,
        portfolio_url: row.portfolio_url,
        skills: row.skills || [],
        availability_slots: row.availability_slots || [],
        created_at: row.created_at,
        updated_at: row.updated_at
    };
}

function mapMentorDiscoveryProfile(row) {
    if (!row) {
        return null;
    }

    return {
        id: row.id,
        user_id: row.user_id,
        full_name: row.full_name,
        profile_photo_url: row.profile_photo_url,
        headline: row.headline,
        company: row.company,
        current_role: row.current_role,
        industry: row.industry,
        years_of_experience: row.years_of_experience,
        location: row.location,
        skills: row.skills || [],
        mentorship_topics: row.mentorship_topics,
        accepting_bookings: row.accepting_bookings,
        session_mode: row.session_mode
    };
}

async function replaceSkills(client, profileId, skills) {
    await client.query('DELETE FROM mentor_skills WHERE mentor_profile_id = $1', [profileId]);

    for (const skill of skills) {
        await client.query(
            `INSERT INTO mentor_skills (mentor_profile_id, skill_name)
             VALUES ($1, $2)
             ON CONFLICT (mentor_profile_id, skill_name) DO NOTHING`,
            [profileId, skill]
        );
    }
}

async function replaceAvailability(client, profileId, availabilitySlots) {
    await client.query('DELETE FROM mentor_availability WHERE mentor_profile_id = $1', [profileId]);

    for (const slot of availabilitySlots) {
        await client.query(
            `INSERT INTO mentor_availability (mentor_profile_id, day_of_week, start_time, end_time)
             VALUES ($1, $2, $3, $4)`,
            [profileId, slot.day_of_week, slot.start_time, slot.end_time]
        );
    }
}

function addWhere(where, values, sql, value) {
    values.push(value);
    where.push(sql.replace('?', `$${values.length}`));
}

function addTextFilter(where, values, column, value) {
    if (value) {
        addWhere(where, values, `${column} ILIKE ?`, `%${value}%`);
    }
}

function addMultiTextFilter(where, values, column, valuesToMatch) {
    if (!valuesToMatch || valuesToMatch.length === 0) {
        return;
    }

    const placeholders = valuesToMatch.map((value) => {
        values.push(`%${value}%`);
        return `${column} ILIKE $${values.length}`;
    });

    where.push(`(${placeholders.join(' OR ')})`);
}

function addSkillFilter(where, values, skills) {
    if (!skills || skills.length === 0) {
        return;
    }

    const placeholders = skills.map((skill) => {
        values.push(`%${skill}%`);
        return `skill_filter.skill_name ILIKE $${values.length}`;
    });

    where.push(`EXISTS (
        SELECT 1
        FROM mentor_skills skill_filter
        WHERE skill_filter.mentor_profile_id = mp.id
          AND (${placeholders.join(' OR ')})
    )`);
}

function addSearchFilter(where, values, search) {
    if (!search) {
        return;
    }

    values.push(`%${search}%`);
    const placeholder = `$${values.length}`;

    where.push(`(
        u.full_name ILIKE ${placeholder}
        OR mp.headline ILIKE ${placeholder}
        OR mp.professional_summary ILIKE ${placeholder}
        OR mp.company ILIKE ${placeholder}
        OR mp."current_role" ILIKE ${placeholder}
        OR mp.industry ILIKE ${placeholder}
        OR mp.mentorship_topics ILIKE ${placeholder}
        OR EXISTS (
            SELECT 1
            FROM mentor_skills search_skills
            WHERE search_skills.mentor_profile_id = mp.id
              AND search_skills.skill_name ILIKE ${placeholder}
        )
    )`);
}

function addExperienceFilter(where, filters) {
    if (!filters.experience) {
        return;
    }

    if (filters.experience === '0-2') {
        where.push('mp.years_of_experience BETWEEN 0 AND 2');
    }

    if (filters.experience === '3-5') {
        where.push('mp.years_of_experience BETWEEN 3 AND 5');
    }

    if (filters.experience === '5-10') {
        where.push('mp.years_of_experience BETWEEN 5 AND 10');
    }

    if (filters.experience === '10+') {
        where.push('mp.years_of_experience >= 10');
    }
}

function getSortSql(sort, order) {
    const direction = order === 'asc' ? 'ASC' : 'DESC';

    if (sort === 'name') {
        return `lower(u.full_name) ${direction}, mp.created_at DESC`;
    }

    if (sort === 'experience') {
        return `mp.years_of_experience ${direction}, lower(u.full_name) ASC`;
    }

    if (sort === 'company') {
        return `lower(mp.company) ${direction} NULLS LAST, lower(u.full_name) ASC`;
    }

    if (sort === 'oldest') {
        return 'mp.created_at ASC';
    }

    return 'mp.created_at DESC';
}

function buildMentorDiscoveryWhere(filters) {
    const values = [];
    const where = [];

    addSearchFilter(where, values, filters.search);
    addTextFilter(where, values, 'mp.industry', filters.industry);
    addTextFilter(where, values, 'mp.company', filters.company);
    addTextFilter(where, values, 'mp.location', filters.location);
    addExperienceFilter(where, filters);
    addSkillFilter(where, values, filters.skills);
    addMultiTextFilter(where, values, 'mp.mentorship_topics', filters.topics);

    if (filters.sessionMode) {
        addWhere(where, values, 'mp.session_mode = ?', filters.sessionMode);
    }

    if (filters.accepting !== undefined) {
        addWhere(where, values, 'mp.accepting_bookings = ?', filters.accepting);
    }

    if (filters.graduationYear !== null && filters.graduationYear !== undefined) {
        addWhere(where, values, 'mp.graduation_year = ?', filters.graduationYear);
    }

    return {
        whereSql: where.length > 0 ? `WHERE ${where.join(' AND ')}` : '',
        values
    };
}

async function findMentors(filters = {}) {
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const offset = (page - 1) * limit;
    const { whereSql, values } = buildMentorDiscoveryWhere(filters);

    const countResult = await pool.query(
        `SELECT COUNT(DISTINCT mp.id)::INTEGER AS total
         FROM mentor_profiles mp
         INNER JOIN users u ON u.id = mp.user_id
         ${whereSql}`,
        values
    );

    const totalMentors = countResult.rows[0].total;
    const paginatedValues = [...values, limit, offset];
    const limitPlaceholder = `$${paginatedValues.length - 1}`;
    const offsetPlaceholder = `$${paginatedValues.length}`;

    const result = await pool.query(
        `${buildProfileSelect()}
         ${whereSql}
         GROUP BY mp.id, u.id
         ORDER BY ${getSortSql(filters.sort, filters.order)}
         LIMIT ${limitPlaceholder}
         OFFSET ${offsetPlaceholder}`,
        paginatedValues
    );

    return {
        mentors: result.rows.map(mapMentorDiscoveryProfile),
        pagination: {
            current_page: page,
            total_mentors: totalMentors,
            total_pages: Math.ceil(totalMentors / limit),
            page_size: limit
        }
    };
}

async function findMentorById(id) {
    const result = await pool.query(
        `${buildProfileSelect()}
         WHERE mp.id = $1
         GROUP BY mp.id, u.id`,
        [id]
    );

    return mapProfile(result.rows[0]);
}

async function findMentorByUserId(userId) {
    const result = await pool.query(
        `${buildProfileSelect()}
         WHERE mp.user_id = $1
         GROUP BY mp.id, u.id`,
        [userId]
    );
    return mapProfile(result.rows[0]);
}

async function findProfileByUserId(userId) {
    const result = await pool.query(
        'SELECT * FROM mentor_profiles WHERE user_id = $1',
        [userId]
    );

    return result.rows[0] || null;
}

async function createProfile(userId, profileData, skills, availabilitySlots) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const values = PROFILE_COLUMNS.map((column) => profileData[column.replaceAll('"', '')] ?? null);
        const placeholders = PROFILE_COLUMNS.map((_, index) => `$${index + 2}`).join(', ');

        const result = await client.query(
            `INSERT INTO mentor_profiles (user_id, ${PROFILE_COLUMNS.join(', ')})
             VALUES ($1, ${placeholders})
             RETURNING id`,
            [userId, ...values]
        );

        const profileId = result.rows[0].id;
        await replaceSkills(client, profileId, skills);
        await replaceAvailability(client, profileId, availabilitySlots);
        await client.query('COMMIT');

        return findMentorById(profileId);
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

async function updateProfile(profileId, profileData, skills, availabilitySlots) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const assignments = PROFILE_COLUMNS.map((column, index) => `${column} = $${index + 2}`).join(', ');
        const values = PROFILE_COLUMNS.map((column) => profileData[column.replaceAll('"', '')] ?? null);

        await client.query(
            `UPDATE mentor_profiles
             SET ${assignments}
             WHERE id = $1`,
            [profileId, ...values]
        );

        await replaceSkills(client, profileId, skills);
        await replaceAvailability(client, profileId, availabilitySlots);
        await client.query('COMMIT');

        return findMentorById(profileId);
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

async function deleteProfile(profileId) {
    const result = await pool.query(
        'DELETE FROM mentor_profiles WHERE id = $1 RETURNING id',
        [profileId]
    );

    return result.rowCount > 0;
}

module.exports = {
    findMentors,
    findMentorById,
    findMentorByUserId,
    findProfileByUserId,
    createProfile,
    updateProfile,
    deleteProfile
};
