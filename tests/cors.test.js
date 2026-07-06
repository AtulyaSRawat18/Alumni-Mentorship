const test = require('node:test');
const assert = require('node:assert/strict');

const {
    isVercelPreviewOrigin,
    isAllowedOrigin,
    createCorsOptions
} = require('../backend/config/cors');

const production = {
    isProduction: true,
    clientUrls: ['https://alumni.example.com']
};
const development = {
    isProduction: false,
    clientUrls: ['http://localhost:5173']
};

test('allows missing origins and exact configured origins', () => {
    assert.equal(isAllowedOrigin(undefined, production), true);
    assert.equal(isAllowedOrigin('https://alumni.example.com', production), true);
    assert.equal(isAllowedOrigin('https://alumni.example.com/', production), true);
});

test('allows localhost only during development', () => {
    assert.equal(isAllowedOrigin('http://localhost:5173', development), true);
    assert.equal(isAllowedOrigin('http://localhost:5173', production), false);
});

test('allows HTTPS Vercel preview deployment origins in production', () => {
    assert.equal(isVercelPreviewOrigin('https://alumni-git-feature-team.vercel.app'), true);
    assert.equal(isVercelPreviewOrigin('https://alumni-projects.vercel.app'), true);
    assert.equal(isAllowedOrigin('https://alumni-git-feature-team.vercel.app', production), true);
});

test('rejects insecure, lookalike, root, port, and unrelated origins', () => {
    const rejected = [
        'http://alumni-git-feature-team.vercel.app',
        'https://vercel.app',
        'https://vercel.app.attacker.example',
        'https://preview.vercel.app:8443',
        'https://attacker.example',
        'not-an-origin'
    ];
    for (const origin of rejected) assert.equal(isAllowedOrigin(origin, production), false, origin);
});

test('CORS options support credentialed application and preflight requests', () => {
    const options = createCorsOptions(production);
    assert.equal(options.credentials, true);
    assert.deepEqual(options.methods, ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);
    assert.deepEqual(options.allowedHeaders, ['Content-Type', 'Authorization']);
    assert.equal(options.optionsSuccessStatus, 204);
});

test('origin callback rejects disallowed origins with 403', async () => {
    const options = createCorsOptions(production);
    await new Promise(resolve => {
        options.origin('https://attacker.example', error => {
            assert.equal(error.statusCode, 403);
            resolve();
        });
    });
});
