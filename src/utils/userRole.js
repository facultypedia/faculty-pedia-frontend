// Utility functions for handling user roles and data

/**
 * Get the current user's role from localStorage
 * @returns {'student' | 'educator' | null}
 */
export const getUserRole = () => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('user-role');
};

/**
 * Get the current user's data from localStorage based on their role
 * @returns {Object | null} User data object or null if not found
 */
export const getUserData = () => {
  if (typeof window === 'undefined') return null;
  
  const role = getUserRole();
  if (!role) return null;

  const storageKey = role === 'student' 
    ? 'faculty-pedia-student-data' 
    : 'faculty-pedia-educator-data';
    
  const userData = localStorage.getItem(storageKey);
  return userData ? JSON.parse(userData) : null;
};

/**
 * Check if user is logged in
 * @returns {boolean}
 */
export const isUserLoggedIn = () => {
  if (typeof window === 'undefined') return false;
  
  const role = getUserRole();
  const userData = getUserData();
  
  return !!(role && userData);
};

/**
 * Check if current user is a student
 * @returns {boolean}
 */
export const isStudent = () => {
  return getUserRole() === 'student';
};

/**
 * Check if current user is an educator
 * @returns {boolean}
 */
export const isEducator = () => {
  return getUserRole() === 'educator';
};

/**
 * Clear all user data from localStorage
 */
export const clearUserData = () => {
  if (typeof window === 'undefined') return;
  
  localStorage.removeItem('user-role');
  localStorage.removeItem('faculty-pedia-student-data');
  localStorage.removeItem('faculty-pedia-educator-data');
  localStorage.removeItem('token'); // Clear auth token as well
};

/**
 * Get the appropriate dashboard URL for the current user
 * @returns {string} Dashboard URL
 */
export const getDashboardUrl = () => {
  const role = getUserRole();
  switch (role) {
    case 'student':
      return '/';
    case 'educator': {
      const baseUrl = (
        process.env.NEXT_PUBLIC_EDUCATOR_DASHBOARD_URL ||
        (process.env.NODE_ENV === 'production'
          ? 'https://educator.facultypedia.com'
          : 'http://localhost:3001')
      )
        .trim()
        .replace(/\/+$/, '');
      return `${baseUrl}/dashboard`;
    }
    default:
      return '/';
  }
};

/**
 * Return `value` when it is a same-origin relative path (such as the
 * `?redirect=` param set by middleware), otherwise `fallback`. This prevents
 * open redirects through values like "//evil.com", "/\evil.com" or full URLs.
 * @param {string | null | undefined} value
 * @param {string | null} fallback
 * @returns {string | null}
 */
export const getSafeRedirectPath = (value, fallback = '/') => {
  if (typeof value !== 'string') return fallback;
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return fallback;
  }
  // Resolve it the way a browser would: URL parsing drops tabs and newlines and
  // treats "\" as "/", so "/\t/evil.com" resolves to another origin.
  try {
    const base = 'http://localhost';
    if (new URL(value, base).origin !== base) return fallback;
  } catch {
    return fallback;
  }

  return value;
};