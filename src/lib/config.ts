
// Use this file to store application-wide configuration.
// For sensitive data, you should use environment variables.

/**
 * The email addresses of the users who have super administrator privileges.
 * These users bypass normal role checks and have access to all establishments and permissions.
 */
export const ALLOWED_ADMIN_EMAILS = [
  'odmera77@hotmail.com',
  'william@hotmail.com'
];

// For backward compatibility during migration
export const SUPER_ADMIN_EMAIL = ALLOWED_ADMIN_EMAILS[0];
