export const AUTH_SESSION_KEY = 'air_dream_auth_session_v1'
export const USERS_STORAGE_KEY = 'air_dream_users_v1'

export const DEFAULT_USERS = [
  {
    id: 'admin-1',
    role: 'admin',
    name: 'Admin',
    username: 'admin',
    password: 'admin123',
  },
  {
    id: 'emp-1',
    role: 'employee',
    name: 'Hariom Kumar',
    username: 'hariom',
    password: 'emp123',
  },
  {
    id: 'emp-2',
    role: 'employee',
    name: 'Ahmed Al Mansoori',
    username: 'ahmed',
    password: 'emp123',
  },
  {
    id: 'emp-3',
    role: 'employee',
    name: 'Sara Khan',
    username: 'sara',
    password: 'emp123',
  },
  {
    id: 'emp-4',
    role: 'employee',
    name: 'Mohammed Ali',
    username: 'mohammed',
    password: 'emp123',
  },
]

export function loadLocalUsers() {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
  } catch {
    // Ignore invalid storage
  }
  return DEFAULT_USERS
}

export function saveLocalUsers(users) {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users))
  } catch {
    // Ignore storage errors
  }
}

export function loadAuthSession() {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && (parsed.role === 'admin' || parsed.role === 'employee')) {
      return parsed
    }
  } catch {
    // Ignore invalid storage
  }
  return null
}

export function saveAuthSession(session) {
  try {
    if (!session) {
      localStorage.removeItem(AUTH_SESSION_KEY)
    } else {
      localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session))
    }
  } catch {
    // Ignore storage errors
  }
}

export function authenticateLocal(users, { role, identifier, password }) {
  const cleanId = (identifier || '').trim().toLowerCase()
  const cleanPass = String(password || '')

  const match = (users || []).find(
    (u) =>
      u.role === role &&
      (u.username.toLowerCase() === cleanId ||
        u.name.toLowerCase() === cleanId) &&
      u.password === cleanPass
  )

  if (!match) return null

  return {
    id: match.id,
    role: match.role,
    name: match.name,
    username: match.username,
    loggedInAt: new Date().toISOString(),
  }
}
