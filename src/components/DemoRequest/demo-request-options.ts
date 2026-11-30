// Mirrors the server's demo-request constants (facultypedia-server/util/demoRequest.js).
// The server re-validates everything; these exist for instant client feedback.

export type DemoCourseType = "pay-per-hour" | "one-to-one" | "one-to-all";

export const DEMO_COURSE_TYPE_OPTIONS: { value: DemoCourseType; label: string }[] = [
  { value: "pay-per-hour", label: "Pay Per Hour" },
  { value: "one-to-one", label: "1-1 Live Course" },
  { value: "one-to-all", label: "1-All Live Course" },
];

export const MIN_DEMO_TIME_SLOTS = 3;

const formatHour = (hour24: number) => {
  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:00 ${suffix}`;
};

/** One-hour IST slots from 8:00 AM to 10:00 PM. */
export const DEMO_TIME_SLOTS = Array.from({ length: 14 }, (_, index) => {
  const start = 8 + index;
  return {
    key: `${String(start).padStart(2, "0")}-${String(start + 1).padStart(2, "0")}`,
    label: `${formatHour(start)} – ${formatHour(start + 1)}`,
  };
});

/**
 * Same rules as the server: Indian mobile numbers (10 digits starting 6-9,
 * optional +91/91/0 prefix) or an international number starting with "+".
 */
export const isValidWhatsappNumber = (value: string) => {
  const raw = value.trim();
  if (!raw || raw.length > 25 || !/^\+?[\d\s\-().]+$/.test(raw)) return false;

  const hasPlus = raw.startsWith("+");
  const digits = raw.replace(/\D/g, "");

  let national: string | null = null;
  if (digits.length === 10) national = digits;
  else if (digits.length === 11 && digits.startsWith("0")) national = digits.slice(1);
  else if (digits.length === 12 && digits.startsWith("91")) national = digits.slice(2);

  if (national && (!hasPlus || digits.startsWith("91"))) {
    return /^[6-9]\d{9}$/.test(national);
  }
  return hasPlus && /^[1-9]\d{7,14}$/.test(digits) && !digits.startsWith("91");
};

export const STUDENT_NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u;
