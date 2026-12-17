const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') });

async function seed() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    console.log('🌱 Starting VillageConnect seed...\n');

    // 1. SEED AUTHORIZED EMAILS (19 students)
    console.log('📧 Seeding authorized emails...');
    const authorizedStudents = [
      { email: 'princemugisha789@gmail.com', name: 'Mugisha Prince' },
      { email: 'peninahmutoni85@gmail.com', name: 'Mutoni Peninah' },
      { email: 'joynirere7@gmail.com', name: null },
      { email: 'ntwarigideon604@gmail.com', name: null },
      { email: 'ellahteta2009@gmail.com', name: null },
      { email: 'alineigihozoumurerwa@gmail.com', name: null },
      { email: 'igiranezavalens2021@gmail.com', name: 'Valens' },
      { email: 'kezailynn@gmail.com', name: null },
      { email: 'jmukunzi2009@gmail.com', name: 'Mukunzi Joseph' },
      { email: 'muninialice5@gmail.com', name: null },
      { email: 'qgaborah@gmail.com', name: 'MWAMIKAZI Deborah' },
      { email: 'bonaventure039@gmail.com', name: null },
      { email: 'adores938@gmail.com', name: null },
      { email: 'julesshyaka317@gmail.com', name: 'Shyaka Jules' },
      { email: 'pacifique.sibomana27@gmail.com', name: null },
      { email: 'stephanietuyishimire@gmail.com', name: null },
      { email: 'iyizireumugiraneza@gmail.com', name: 'IYIZIRE UMUGIRANEZA Genereuse' },
      { email: 'deliceumurungi@gmail.com', name: 'Delice Umurungi' },
      { email: 'ntwalikevin922@gmail.com', name: null },
    ];

    for (const student of authorizedStudents) {
      await client.query(
        `INSERT INTO authorized_emails (email, name, account_type, status)
         VALUES ($1, $2, 'STUDENT', 'active')
         ON CONFLICT (email) DO NOTHING`,
        [student.email.toLowerCase(), student.name]
      );
    }
    console.log(`  ✅ ${authorizedStudents.length} student emails seeded`);

    // 2. SEED SYSTEM ROLES
    console.log('\n👤 Seeding roles...');
    const roles = [
      { name: 'SUPER_ADMIN', description: 'Full platform control', is_system: true },
      { name: 'PLATFORM_ADMIN', description: 'Platform administration', is_system: true },
      { name: 'DEPARTMENT_HEAD', description: 'Department management', is_system: true },
      { name: 'DEPARTMENT_CONTRIBUTOR', description: 'Department content contributor', is_system: true },
      { name: 'MODERATOR', description: 'Content moderation', is_system: true },
      { name: 'STUDENT', description: 'Standard student access', is_system: true },
      { name: 'STAFF', description: 'Staff member access', is_system: true },
    ];

    for (const role of roles) {
      await client.query(
        `INSERT INTO roles (name, description, is_system)
         VALUES ($1, $2, $3)
         ON CONFLICT (name) DO NOTHING`,
        [role.name, role.description, role.is_system]
      );
    }
    console.log(`  ✅ ${roles.length} roles seeded`);

    // 3. SEED PERMISSIONS
    console.log('\n🔑 Seeding permissions...');
    const permissions = [
      { name: 'users.view', resource: 'users', action: 'view' },
      { name: 'users.create', resource: 'users', action: 'create' },
      { name: 'users.edit', resource: 'users', action: 'edit' },
      { name: 'users.delete', resource: 'users', action: 'delete' },
      { name: 'users.suspend', resource: 'users', action: 'suspend' },
      { name: 'departments.view', resource: 'departments', action: 'view' },
      { name: 'departments.create', resource: 'departments', action: 'create' },
      { name: 'departments.edit', resource: 'departments', action: 'edit' },
      { name: 'departments.delete', resource: 'departments', action: 'delete' },
      { name: 'departments.manage_members', resource: 'departments', action: 'manage_members' },
      { name: 'posts.create', resource: 'posts', action: 'create' },
      { name: 'posts.edit_any', resource: 'posts', action: 'edit_any' },
      { name: 'posts.delete_any', resource: 'posts', action: 'delete_any' },
      { name: 'posts.pin', resource: 'posts', action: 'pin' },
      { name: 'stories.create', resource: 'stories', action: 'create' },
      { name: 'stories.delete_any', resource: 'stories', action: 'delete_any' },
      { name: 'reels.create', resource: 'reels', action: 'create' },
      { name: 'reels.delete_any', resource: 'reels', action: 'delete_any' },
      { name: 'reports.view', resource: 'reports', action: 'view' },
      { name: 'reports.manage', resource: 'reports', action: 'manage' },
      { name: 'moderation.action', resource: 'moderation', action: 'action' },
      { name: 'events.create', resource: 'events', action: 'create' },
      { name: 'events.edit_any', resource: 'events', action: 'edit_any' },
      { name: 'events.delete_any', resource: 'events', action: 'delete_any' },
      { name: 'announcements.create', resource: 'announcements', action: 'create' },
      { name: 'announcements.edit_any', resource: 'announcements', action: 'edit_any' },
      { name: 'announcements.delete_any', resource: 'announcements', action: 'delete_any' },
      { name: 'announcements.pin', resource: 'announcements', action: 'pin' },
      { name: 'admin.access', resource: 'admin', action: 'access' },
      { name: 'admin.settings', resource: 'admin', action: 'settings' },
      { name: 'admin.audit_logs', resource: 'admin', action: 'audit_logs' },
      { name: 'admin.roles', resource: 'admin', action: 'roles' },
    ];

    for (const perm of permissions) {
      await client.query(
        `INSERT INTO permissions (name, resource, action)
         VALUES ($1, $2, $3)
         ON CONFLICT (name) DO NOTHING`,
        [perm.name, perm.resource, perm.action]
      );
    }
    console.log(`  ✅ ${permissions.length} permissions seeded`);

    // 4. ASSIGN PERMISSIONS TO ROLES
    console.log('\n🔗 Assigning permissions to roles...');

    // Super Admin gets ALL permissions
    await client.query(`
      INSERT INTO role_permissions (role_id, permission_id)
      SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
      WHERE r.name = 'SUPER_ADMIN'
      ON CONFLICT (role_id, permission_id) DO NOTHING
    `);

    // Platform Admin gets most except role management
    await client.query(`
      INSERT INTO role_permissions (role_id, permission_id)
      SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
      WHERE r.name = 'PLATFORM_ADMIN' AND p.name != 'admin.roles'
      ON CONFLICT (role_id, permission_id) DO NOTHING
    `);

    // Moderator permissions
    const modPerms = ['reports.view', 'reports.manage', 'moderation.action', 'posts.edit_any', 'posts.delete_any'];
    for (const pName of modPerms) {
      await client.query(`
        INSERT INTO role_permissions (role_id, permission_id)
        SELECT r.id, p.id FROM roles r, permissions p
        WHERE r.name = 'MODERATOR' AND p.name = $1
        ON CONFLICT (role_id, permission_id) DO NOTHING
      `, [pName]);
    }

    // Department Head permissions
    const deptHeadPerms = ['departments.edit', 'departments.manage_members', 'posts.create', 'posts.pin', 'events.create', 'announcements.create'];
    for (const pName of deptHeadPerms) {
      await client.query(`
        INSERT INTO role_permissions (role_id, permission_id)
        SELECT r.id, p.id FROM roles r, permissions p
        WHERE r.name = 'DEPARTMENT_HEAD' AND p.name = $1
        ON CONFLICT (role_id, permission_id) DO NOTHING
      `, [pName]);
    }

    // Student permissions
    const studentPerms = ['posts.create', 'stories.create', 'reels.create'];
    for (const pName of studentPerms) {
      await client.query(`
        INSERT INTO role_permissions (role_id, permission_id)
        SELECT r.id, p.id FROM roles r, permissions p
        WHERE r.name = 'STUDENT' AND p.name = $1
        ON CONFLICT (role_id, permission_id) DO NOTHING
      `, [pName]);
    }
    console.log('  ✅ Permissions assigned to roles');

    // 5. SEED DEFAULT DEPARTMENTS
    console.log('\n🏫 Seeding departments...');
    const departments = [
      { name: 'School Administration', slug: 'school-administration', description: 'The administrative body overseeing all school operations and policy implementation.' },
      { name: 'Academic Affairs', slug: 'academic-affairs', description: 'Responsible for curriculum, teaching excellence, and academic programs.' },
      { name: 'Sports', slug: 'sports', description: 'Athletics, fitness programs, and competitive sports activities.' },
      { name: 'Media & Communications', slug: 'media-communications', description: 'Photography, videography, journalism, and community storytelling.' },
      { name: 'Culture & Entertainment', slug: 'culture-entertainment', description: 'Cultural events, performances, music, dance, and creative expression.' },
      { name: 'Technology & Innovation', slug: 'technology-innovation', description: 'Technology education, digital skills, coding, and innovation projects.' },
      { name: 'Health & Wellness', slug: 'health-wellness', description: 'Student health services, mental wellness, and wellbeing programs.' },
      { name: 'Environment', slug: 'environment', description: 'Environmental sustainability, gardening, and green initiatives.' },
      { name: 'Student Government', slug: 'student-government', description: 'Student leadership, representation, and community governance.' },
      { name: 'School Life', slug: 'school-life', description: 'Daily life activities, residential programs, and community building.' },
      { name: 'Community Service', slug: 'community-service', description: 'Volunteer programs, outreach, and service-learning initiatives.' },
      { name: 'Events & Activities', slug: 'events-activities', description: 'Planning and coordinating village events, celebrations, and activities.' },
    ];

    for (const dept of departments) {
      await client.query(
        `INSERT INTO departments (name, slug, description)
         VALUES ($1, $2, $3)
         ON CONFLICT (name) DO NOTHING`,
        [dept.name, dept.slug, dept.description]
      );
    }
    console.log(`  ✅ ${departments.length} departments seeded`);

    // 6. BOOTSTRAP SUPER ADMIN
    console.log('\n👑 Bootstrapping Super Admin...');
    const bootstrapEmail = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
    if (!bootstrapEmail) {
      throw new Error('BOOTSTRAP_ADMIN_EMAIL must be configured before seeding.');
    }

    await client.query(
      `UPDATE authorized_emails SET status = 'active' WHERE email = $1 AND status = 'revoked'`,
      [bootstrapEmail]
    );

    const { rows: existingUsers } = await client.query(
      'SELECT id FROM users WHERE email = $1',
      [bootstrapEmail]
    );

    if (existingUsers.length > 0) {
      const userId = existingUsers[0].id;
      await client.query(`
        INSERT INTO user_roles (user_id, role_id)
        SELECT $1, r.id FROM roles r WHERE r.name = 'SUPER_ADMIN'
        ON CONFLICT (user_id, role_id) DO NOTHING
      `, [userId]);
      console.log(`  ✅ Super Admin role assigned to existing user: ${bootstrapEmail}`);
    } else {
      console.log(`  ℹ️  Bootstrap admin ${bootstrapEmail} has not signed in yet.`);
      console.log('     Super Admin role will be assigned on first sign-in.');
    }

    await client.query('COMMIT');
    console.log('\n🎉 Seed completed successfully!\n');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seed failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
