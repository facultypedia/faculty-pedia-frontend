import API_CLIENT from "./config";

/**
 * Submit an "Ask for Free Demo" request. No login required; the server
 * resolves educator/course details from the IDs.
 */
export const submitDemoRequest = async (payload) => {
  const response = await API_CLIENT.post("/api/demo-requests", payload);
  return response.data;
};
