/** Server-owned allowlists: account IDs are explicit grants; email grants require verified ownership. */
export function hasAdminAccess(user, config = {}) {
 if (!user) return false;
 const ids = (config.ids ?? '').split(',').map(value => value.trim()).filter(Boolean);
 if (typeof user.id === 'string' && ids.includes(user.id)) return true;
 const emails = (config.emails ?? '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean);
 return user.emailVerified === true && typeof user.email === 'string' && emails.includes(user.email.toLowerCase());
}
