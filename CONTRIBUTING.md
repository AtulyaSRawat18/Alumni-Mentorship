# Contributing

## Local setup

1. Fork and clone the repository.
2. Run `npm ci`.
3. Copy `.env.example` to `.env` and provide local PostgreSQL credentials.
4. Apply `database/schema.sql`, then optionally `database/seed.sql`.
5. Run the API with `npm start` and the frontend with `npm run dev`.

## Pull requests

- Create a focused branch from `main`.
- Do not commit secrets, generated output, dependencies, or production data.
- Run `npm run build` before opening a pull request.
- Document database or API changes and include migration files when needed.
- Keep pull requests small and explain their behavior and verification steps.

By contributing, you agree that your contribution is licensed under the ISC
License included in this repository.
