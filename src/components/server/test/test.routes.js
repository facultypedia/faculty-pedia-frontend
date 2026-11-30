import API_CLIENT from "../config";

// Submit test results
export const submitTestResult = async (resultData) => {
  const submitViaNextApi = async () => {
    const res = await fetch("/api/results/submit-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(resultData),
    });

    if (!res.ok) {
      throw new Error(`Next API submit failed with status ${res.status}`);
    }

    return res.json().catch(() => ({}));
  };

  // Prefer the Next.js API route first to avoid backend 404s
  if (typeof window !== "undefined") {
    try {
      return await submitViaNextApi();
    } catch (nextErr) {
      console.warn("Next API submit failed, retrying backend:", nextErr);
    }
  }

  // Fallback to backend API; if it still fails, bubble up the original error
  const response = await API_CLIENT.post("/api/results/submit-test", resultData);
  return response.data;
};
