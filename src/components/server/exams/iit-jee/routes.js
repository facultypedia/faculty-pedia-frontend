"use client";
import API_CLIENT from "../../config";

// Fetch webinars by specialization using GET with query params
export const fetchWebinarsBySpecialization = async (
  specialization,
  params = {}
) => {
  try {
    const queryParams = {
      limit: 100,
      ...params,
    };

    if (specialization && specialization !== "All") {
      queryParams.specialization = specialization;
    }

    const response = await API_CLIENT.get("/api/webinars", {
      params: queryParams,
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching webinars:", error);
    throw error;
  }
};

// Fetch all webinars
export const fetchAllWebinars = async (params = {}) => {
  try {
    const queryParams = {
      limit: 100,
      ...params,
    };
    const response = await API_CLIENT.get("/api/webinars", {
      params: queryParams,
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching webinars:", error);
    throw error;
  }
};

// Fetch test series by specialization using GET with query params
export const fetchTestSeriesBySpecialization = async (
  specialization,
  params = {}
) => {
  try {
    const queryParams = {
      limit: 100,
      ...params,
    };

    if (specialization && specialization !== "All") {
      queryParams.specialization = specialization;
    }

    const response = await API_CLIENT.get("/api/test-series", {
      params: queryParams,
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching test series:", error);
    throw error;
  }
};

export const fetchIITJEEBlogs = async (specialization = "IIT-JEE") => {
  try {
    const response = await API_CLIENT.get(
      `/api/posts/specialization/${specialization}`
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching posts:", error);
    throw error;
  }
};

// Fetch live class by ID
export const fetchLiveClassById = async (id) => {
  try {
    const response = await API_CLIENT.get(`/api/live-classes/${id}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching live class:", error);
    throw error;
  }
};

// Fetch live class by slug
export const fetchLiveClassBySlug = async (slug) => {
  try {
    const response = await API_CLIENT.get(`/api/live-classes/slug/${slug}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching live class by slug:", error);
    throw error;
  }
};

// Fetch post by ID
export const fetchPostById = async (id) => {
  try {
    const response = await API_CLIENT.get(`/api/posts/${id}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching post:", error);
    throw error;
  }
};
