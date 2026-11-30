/**
 * Deployment environment detection and configuration utilities
 */

/**
 * Check if we're running in production
 */
const isProduction = () => {
  return process.env.NODE_ENV === "production";
};

/**
 * Get the appropriate API URL based on environment
 */
export const getApiUrl = () => {
  // Single source of truth: NEXT_PUBLIC_BASE_URL
  if (process.env.NEXT_PUBLIC_BASE_URL) {
    return process.env.NEXT_PUBLIC_BASE_URL;
  }

  if (isProduction()) {
    console.warn(
      "NEXT_PUBLIC_BASE_URL is not set in production; defaulting to localhost"
    );
  }

  // Default fallback for development
  return "http://localhost:5000";
};
