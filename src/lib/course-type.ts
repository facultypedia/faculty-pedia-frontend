// Single source of truth for live course types (stored as "one-to-one" /
// "one-to-all"; legacy records may still use "OTO" / "OTA").

export type LiveCourseType = "one-to-one" | "one-to-all";

export const COURSE_TYPE_LABELS: Record<LiveCourseType, string> = {
  "one-to-one": "1-1 Live Course",
  "one-to-all": "1-All Live Course",
};

export const normalizeCourseType = (value: unknown): LiveCourseType | null => {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (normalized === "one-to-one" || normalized === "oto") return "one-to-one";
  if (normalized === "one-to-all" || normalized === "ota") return "one-to-all";
  return null;
};

export const isOneToOneCourse = (course: { courseType?: unknown } | null | undefined) =>
  normalizeCourseType(course?.courseType) === "one-to-one";
