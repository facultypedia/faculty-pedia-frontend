import API_CLIENT from "./config";

const EDUCATORS_BASE_PATH = "/api/educators";

export const getAllEducators = async (params = {}) => {
  try {
    const response = await API_CLIENT.get(`${EDUCATORS_BASE_PATH}`, { params });
    return response.data;
  } catch (error) {
    console.error("Error fetching all educators:", error);
    throw error;
  }
};

export const getEducatorsBySpecialization = async (specialization, params = {}) => {
  try {
    const response = await API_CLIENT.get(
      `${EDUCATORS_BASE_PATH}/specialization/${specialization}`,
      { params }
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching educators by specialization:", error);
    throw error;
  }
};

export const getEducatorProfile = async (id) => {
  try {
    const response = await API_CLIENT.get(`${EDUCATORS_BASE_PATH}/${id}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching educator profile:", error);
    throw error;
  }
};

export const getEducatorBySlug = async (slug) => {
  try {
    const response = await API_CLIENT.get(`${EDUCATORS_BASE_PATH}/slug/${slug}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching educator by slug:", error);
    throw error;
  }
};

export const rateEducator = async (educatorId, data) => {
  try {
    const payload =
      typeof data === "number" ? { rating: data } : { ...data };
    if (payload.rating === undefined) {
      throw new Error("Rating value is required");
    }
    const response = await API_CLIENT.post(
      `${EDUCATORS_BASE_PATH}/${educatorId}/rating`,
      payload
    );
    return response.data;
  } catch (error) {
    console.error("Error submitting educator rating:", error);
    throw error;
  }
};
