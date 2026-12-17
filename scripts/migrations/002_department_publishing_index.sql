-- Speeds up department member counts and contributor permission checks.
CREATE INDEX IF NOT EXISTS idx_department_memberships_department_role
  ON department_memberships(department_id, role);
