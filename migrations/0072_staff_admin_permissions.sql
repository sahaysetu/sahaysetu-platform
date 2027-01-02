-- Explicit, Super Admin-controlled permissions for Staff Admin accounts.
-- No grants are created by default: existing Staff Admin accounts receive no elevated access until assigned.
CREATE TABLE IF NOT EXISTS staff_admin_permissions (
  staff_id TEXT NOT NULL REFERENCES staff_accounts(id) ON DELETE CASCADE,
  permission_key TEXT NOT NULL CHECK (permission_key IN (
    'dashboard.view',
    'bookings.read',
    'bookings.manage',
    'appointments.view',
    'appointments.manage',
    'collections.view',
    'collections.manage',
    'payments.view',
    'payments.confirm',
    'refunds.initiate',
    'refunds.complete',
    'reconciliation.view',
    'exceptions.manage',
    'availability.view',
    'availability.manage',
    'catalogue.view',
    'providers.view',
    'system.diagnostics'
  )),
  granted_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (staff_id, permission_key)
);
CREATE INDEX IF NOT EXISTS idx_staff_admin_permissions_key
  ON staff_admin_permissions(permission_key, staff_id);
