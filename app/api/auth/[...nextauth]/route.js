import NextAuth from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { query, withTransaction } from '@/lib/db/db';

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== 'google') return false;
      if (profile?.email_verified !== true) return false;

      const email = user.email?.trim().toLowerCase();
      if (!email || profile.email?.trim().toLowerCase() !== email) return false;

      try {
        const result = await withTransaction(async (client) => {
          const { rows: invitations } = await client.query(
            `SELECT id, name, account_type, status, class_or_grade, student_id,
                    department_id, position
             FROM authorized_emails
             WHERE LOWER(email) = $1
             FOR UPDATE`,
            [email]
          );

          if (invitations.length !== 1) {
            return { redirect: '/auth/error?error=unauthorized' };
          }

          const authorized = invitations[0];
          if (authorized.status === 'revoked') {
            return { redirect: '/auth/error?error=revoked' };
          }
          if (!['active', 'used'].includes(authorized.status)) {
            return { redirect: '/auth/error?error=unauthorized' };
          }

          const { rows: existingUsers } = await client.query(
            `SELECT id, status FROM users WHERE LOWER(email) = $1 FOR UPDATE`,
            [email]
          );

          let userId;
          if (existingUsers.length > 1) {
            return { redirect: '/auth/error?error=unauthorized' };
          }

          if (existingUsers.length === 1) {
            const existingUser = existingUsers[0];
            if (existingUser.status !== 'active') {
              return {
                redirect: `/auth/error?error=${existingUser.status === 'suspended' ? 'suspended' : 'deactivated'}`,
              };
            }

            userId = existingUser.id;
            await client.query(
              `UPDATE users
               SET last_login = NOW(), image = COALESCE(image, $1),
                   google_id = $2, email_verified = true, updated_at = NOW()
               WHERE id = $3`,
              [user.image, profile.sub, userId]
            );
          } else {
            const { rows: newUsers } = await client.query(
              `INSERT INTO users
                 (email, name, image, account_type, class_or_grade, student_id,
                  position, google_id, email_verified, last_login)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, NOW())
               RETURNING id`,
              [
                email,
                authorized.name || user.name,
                user.image,
                authorized.account_type,
                authorized.class_or_grade,
                authorized.student_id,
                authorized.position,
                profile.sub,
              ]
            );
            userId = newUsers[0].id;

            const roleName = authorized.account_type === 'STAFF' ? 'STAFF' : 'STUDENT';
            await client.query(
              `INSERT INTO user_roles (user_id, role_id)
               SELECT $1, id FROM roles WHERE name = $2
               ON CONFLICT (user_id, role_id) DO NOTHING`,
              [userId, roleName]
            );

            if (authorized.department_id) {
              await client.query(
                `INSERT INTO department_memberships (user_id, department_id, role)
                 VALUES ($1, $2, 'member')
                 ON CONFLICT (user_id, department_id) DO NOTHING`,
                [userId, authorized.department_id]
              );
            }

            await client.query(
              `INSERT INTO audit_logs (user_id, action, resource, resource_id, details)
               VALUES ($1, 'user_registered', 'users', $1, $2)`,
              [userId, JSON.stringify({ email, provider: 'google' })]
            );
          }

          await client.query(
            `UPDATE authorized_emails SET status = 'used', updated_at = NOW()
             WHERE id = $1 AND status = 'active'`,
            [authorized.id]
          );

          const bootstrapEmail = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
          if (bootstrapEmail && email === bootstrapEmail) {
            await client.query(
              `INSERT INTO user_roles (user_id, role_id)
               SELECT $1, id FROM roles WHERE name = 'SUPER_ADMIN'
               ON CONFLICT (user_id, role_id) DO NOTHING`,
              [userId]
            );
          }

          return { success: true };
        });

        return result.redirect || result.success;
      } catch (error) {
        console.error('Sign-in error:', error);
        return false;
      }
    },

    async jwt({ token, user, account, trigger }) {
      if ((account && user) || trigger === 'update') {
        const email = token.email?.toLowerCase();
        try {
          const { rows } = await query(
            `SELECT u.id, u.email, u.name, u.username, u.image, u.account_type, u.status,
                    u.bio, u.position,
                    array_agg(DISTINCT r.name) FILTER (WHERE r.name IS NOT NULL) as roles,
                    array_agg(DISTINCT p.name) FILTER (WHERE p.name IS NOT NULL) as permissions
             FROM users u
             LEFT JOIN user_roles ur ON u.id = ur.user_id
             LEFT JOIN roles r ON ur.role_id = r.id
             LEFT JOIN role_permissions rp ON r.id = rp.role_id
             LEFT JOIN permissions p ON rp.permission_id = p.id
             WHERE u.email = $1
             GROUP BY u.id`,
            [email]
          );

          if (rows.length > 0) {
            const dbUser = rows[0];
            token.id = dbUser.id;
            token.email = dbUser.email;
            token.name = dbUser.name;
            token.username = dbUser.username;
            token.picture = dbUser.image;
            token.accountType = dbUser.account_type;
            token.status = dbUser.status;
            token.roles = dbUser.roles || [];
            token.permissions = dbUser.permissions || [];
            token.position = dbUser.position;
          }
        } catch (error) {
          console.error('JWT callback error:', error);
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (!token?.email || !session.user) return session;

      const { rows } = await query(
        `SELECT u.id, u.email, u.name, u.username, u.image, u.account_type,
                u.status, u.bio, u.position,
                COALESCE(array_agg(DISTINCT r.name) FILTER (WHERE r.name IS NOT NULL), '{}') AS roles,
                COALESCE(array_agg(DISTINCT p.name) FILTER (WHERE p.name IS NOT NULL), '{}') AS permissions
         FROM users u
         JOIN authorized_emails ae
           ON LOWER(ae.email) = LOWER(u.email)
          AND ae.status IN ('active', 'used')
         LEFT JOIN user_roles ur ON u.id = ur.user_id
         LEFT JOIN roles r ON ur.role_id = r.id
         LEFT JOIN role_permissions rp ON r.id = rp.role_id
         LEFT JOIN permissions p ON rp.permission_id = p.id
         WHERE LOWER(u.email) = LOWER($1) AND u.email_verified IS TRUE
         GROUP BY u.id`,
        [token.email]
      );

      const dbUser = rows[0];
      if (!dbUser || dbUser.status !== 'active') {
        delete session.user.id;
        session.user.status = dbUser?.status || 'revoked';
        session.user.roles = [];
        session.user.permissions = [];
        return session;
      }

      session.user.id = dbUser.id;
      session.user.email = dbUser.email;
      session.user.name = dbUser.name;
      session.user.username = dbUser.username;
      session.user.image = dbUser.image;
      session.user.accountType = dbUser.account_type;
      session.user.status = dbUser.status;
      session.user.bio = dbUser.bio;
      session.user.roles = dbUser.roles;
      session.user.permissions = dbUser.permissions;
      session.user.position = dbUser.position;
      return session;
    },
  },
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
