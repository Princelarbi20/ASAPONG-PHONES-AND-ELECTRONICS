// The super-admin is the admin whose email is in SUPER_ADMIN_EMAIL. Keeping it in the
// server settings means nobody can promote themselves from inside the website.
const configuredEmail = () => (process.env.SUPER_ADMIN_EMAIL || '').trim().toLowerCase();

export const isSuperAdmin = (account) => {
  const email = configuredEmail();
  return Boolean(email) && account?.role === 'ADMIN' && String(account.email || '').trim().toLowerCase() === email;
};

export const refuseUnlessSuperAdmin = (req, res) => {
  if (isSuperAdmin(req.user)) return false;
  res.status(403).json({
    success: false,
    message: configuredEmail()
      ? 'Only the super-admin can add, suspend or restore admins.'
      : 'No super-admin has been set up yet. Set SUPER_ADMIN_EMAIL on the server.',
  });
  return true;
};
