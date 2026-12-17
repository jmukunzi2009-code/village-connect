# VillageConnect

VillageConnect is a private community application for Agahozo-Shalom Youth Village, built with Next.js App Router, NextAuth v4, Neon PostgreSQL, and Cloudinary.

## Local setup

1. Install Node.js and npm, then run `npm install`.
2. Copy `.env.example` to `.env.local` and set your Neon, Google OAuth, NextAuth, bootstrap administrator, and Cloudinary values. Do not commit `.env.local`.
3. In the Google OAuth client, add `http://localhost:3000/api/auth/callback/google` as an authorized redirect URI.
4. Set `DATABASE_URL` to the connection string from your Neon project. Apply the database schema and indexes before starting the app. The recommended method is:

   ```sh
   npm run db:migrate
   ```

   To run SQL manually in Neon Console, open **SQL Editor**, select the correct database, then run [`scripts/migrations/001_initial_schema.sql`](./scripts/migrations/001_initial_schema.sql) followed by [`scripts/migrations/002_department_publishing_index.sql`](./scripts/migrations/002_department_publishing_index.sql). Keep the files in order; the second migration is safe to run more than once.


5. Seed the initial roles, permissions, departments, and authorized invitations:

   ```sh
   npm run db:seed
   ```

6. Start the application with `npm run dev`, then open `http://localhost:3000`. To check the database connection, open `http://localhost:3000/api/health`; a healthy response confirms the app can reach Neon without exposing connection details.

The seed command requires `BOOTSTRAP_ADMIN_EMAIL` and does not create user accounts for invitees. The initial administrator must use an email present in `authorized_emails`; their Super Admin role is assigned when they first sign in. The seed can be safely rerun and does not remove existing rows. Administrators can assign active members as department contributors; contributors can publish department posts without receiving administrator permissions.

## Production setup

- Set the same environment variables in the hosting provider. Use the Neon connection string with `sslmode=verify-full` and keep all credentials server-side.
- Set `NEXTAUTH_URL` to the production origin and add `https://YOUR-DOMAIN/api/auth/callback/google` to the Google OAuth redirect URIs.
- Run `npm run db:migrate` and `npm run db:seed` against the intended Neon database before opening the application to users.
- Configure Cloudinary with `CLOUDINARY_URL`, or use the separate `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` values.
- Confirm `/api/health` reports a database connection after deployment. It does not expose connection details.

## Current implementation notes

Google access is invitation-only. Server-side session checks load current account status and roles from PostgreSQL so suspensions and revoked invitations take effect for existing sessions. The administration overview and student-invitation workflow use live Neon data. Protected feed queries and the posts, stories, event, and announcement APIs enforce configured visibility.

Member pages include search, explore, departments, events, notifications, reels, stories, profile, and settings. The post/story/reel composer and community actions use the application APIs, with loading, empty, and error states. The administration activity chart displays six calendar weeks, including weeks with no activity.

The landing page uses illustrative Unsplash student photos; they are not presented as photographs of ASYV members.

Real Google OAuth and media uploads require valid provider credentials. No real-time messaging provider is configured; messaging currently uses the database-backed API with periodic refresh and does not claim real-time delivery.
