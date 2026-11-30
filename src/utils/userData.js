// Utility functions for user data management

/**
 * Get user data from localStorage
 * @returns {Object|null} Parsed user data or null if not found
 */
export const getUserData = () => {
  try {
    if (typeof window === "undefined") return null; // Server-side check

    const userData = localStorage.getItem("faculty-pedia-student-data");
    if (userData) {
      return JSON.parse(userData);
    }
    return null;
  } catch (error) {
    console.error("Error parsing user data from localStorage:", error);
    return null;
  }
};
