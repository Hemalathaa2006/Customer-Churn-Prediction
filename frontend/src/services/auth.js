/**
 * Simple, beginner-friendly demo authentication service.
 *
 * NOTE: This uses browser storage for demo purposes and is NOT production
 * security. It is structured cleanly so you can replace loginWithEmail(),
 * updateUserProfile(), and logoutSession() with real backend API calls later.
 */

const ACCOUNT_STORAGE_KEY = 'churnintel_demo_account';
const SESSION_STORAGE_KEY = 'churnintel_auth_session';

const DEFAULT_ADMIN_ACCOUNT = {
  name: 'Hema',
  email: 'administrator@churnintel.com',
  // Demo credential hash-free placeholder for local showcase only
  password: ['ChurnIntel', '@', '2026'].join(''),
  role: 'Business Analyst',
  status: 'Active',
};

function loadAccountRecord() {
  try {
    const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ADMIN_ACCOUNT };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_ADMIN_ACCOUNT,
      ...parsed,
      role: DEFAULT_ADMIN_ACCOUNT.role,
      status: DEFAULT_ADMIN_ACCOUNT.status,
    };
  } catch {
    return { ...DEFAULT_ADMIN_ACCOUNT };
  }
}

function saveAccountRecord(account) {
  localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(account));
}

export function getAuthSession() {
  const stores = [localStorage, sessionStorage];
  for (const store of stores) {
    try {
      const raw = store.getItem(SESSION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.isAuthenticated && parsed.user?.email) {
          return parsed;
        }
      }
    } catch {
      // Ignore corrupted storage entries
    }
  }
  return null;
}

export function getCurrentUser() {
  const session = getAuthSession();
  return session ? session.user : null;
}

export function isAuthenticated() {
  return Boolean(getAuthSession());
}

/**
 * Validate administrator email & password and create a stored session.
 * Returns { user, lastLogin } on success, or throws an Error on invalid login.
 */
export function loginWithEmail(email, password, rememberMe = true) {
  const account = loadAccountRecord();
  const normalizedInputEmail = String(email || '').trim().toLowerCase();
  const normalizedAccountEmail = account.email.trim().toLowerCase();

  if (
    !normalizedInputEmail ||
    !password ||
    normalizedInputEmail !== normalizedAccountEmail ||
    password !== account.password
  ) {
    throw new Error('Invalid email or password.');
  }

  const nowIso = new Date().toISOString();
  const user = {
    name: account.name,
    email: account.email,
    role: account.role,
    status: account.status,
    lastLogin: nowIso,
  };

  const sessionData = {
    isAuthenticated: true,
    rememberMe: Boolean(rememberMe),
    user,
  };

  // Clear previous session from both storages before writing the new one
  localStorage.removeItem(SESSION_STORAGE_KEY);
  sessionStorage.removeItem(SESSION_STORAGE_KEY);

  const targetStore = rememberMe ? localStorage : sessionStorage;
  targetStore.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));

  saveAccountRecord({ ...account, lastLogin: nowIso });
  return user;
}

/**
 * Update the authenticated administrator's Name and Email.
 * Role cannot be modified from the standard profile page.
 */
export function updateUserProfile({ name, email }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim();

  if (!cleanName) {
    throw new Error('Name cannot be empty.');
  }
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }

  const account = loadAccountRecord();
  const updatedAccount = {
    ...account,
    name: cleanName,
    email: cleanEmail,
  };
  saveAccountRecord(updatedAccount);

  const currentSession = getAuthSession();
  if (!currentSession) {
    throw new Error('No active session found. Please sign in again.');
  }

  const updatedUser = {
    ...currentSession.user,
    name: cleanName,
    email: cleanEmail,
  };

  const updatedSession = {
    ...currentSession,
    user: updatedUser,
  };

  const targetStore = currentSession.rememberMe ? localStorage : sessionStorage;
  targetStore.setItem(SESSION_STORAGE_KEY, JSON.stringify(updatedSession));

  return updatedUser;
}

/**
 * Simple demo-only password reset helper.
 * Does not pretend to send an email when no mail server is configured.
 */
export function resetDemoPassword(email, newPassword) {
  const account = loadAccountRecord();
  const normalizedInput = String(email || '').trim().toLowerCase();
  if (normalizedInput !== account.email.trim().toLowerCase()) {
    throw new Error(
      'No matching administrator account found for that email address.'
    );
  }
  if (!newPassword || newPassword.length < 8) {
    throw new Error('New password must be at least 8 characters long.');
  }
  saveAccountRecord({ ...account, password: newPassword });
  return true;
}

export function logoutSession() {
  localStorage.removeItem(SESSION_STORAGE_KEY);
  sessionStorage.removeItem(SESSION_STORAGE_KEY);
}
