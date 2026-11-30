export const isEducatorActive = (educator) => {
  if (!educator || typeof educator === "string") return true;
  const status = (educator.status || "").toLowerCase();
  return status !== "inactive" && status !== "disabled" && status !== "banned";
};
