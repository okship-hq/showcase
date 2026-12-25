export function isAdminUser(u: { email?: string | null; role?: string | null }): boolean {
  if (u.role === 'admin') return true;
  const email = (u.email ?? '').trim().toLowerCase();
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email);
}
