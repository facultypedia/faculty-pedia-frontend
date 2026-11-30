"use client";

import { FormEvent, useEffect, useId, useRef, useState } from "react";
import { CheckCircle2, Loader2, X } from "lucide-react";
import { submitDemoRequest } from "@/components/server/demo-request.routes";
import {
  DEMO_COURSE_TYPE_OPTIONS,
  DEMO_TIME_SLOTS,
  DemoCourseType,
  MIN_DEMO_TIME_SLOTS,
  STUDENT_NAME_PATTERN,
  isValidWhatsappNumber,
} from "./demo-request-options";

export type DemoRequestContext = {
  educatorId: string;
  educatorName: string;
  courseId?: string | null;
  courseName?: string | null;
  /** Exam categories of the course (or educator, on profile pages). */
  examCategories?: string[];
  /** Preselected course type, e.g. from a course details page. */
  defaultCourseType?: DemoCourseType | null;
};

type DemoRequestModalProps = {
  isOpen: boolean;
  onClose: () => void;
  context: DemoRequestContext;
};

type FieldErrors = Partial<
  Record<"studentName" | "whatsappNumber" | "courseType" | "timeSlots" | "examCategory", string>
>;

const SUCCESS_MESSAGE =
  "Your free demo request has been submitted successfully. Our team will contact you shortly to arrange your demo.";

const inputClass =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-gray-100";

const chipClass = (selected: boolean) =>
  `rounded-xl border px-3 py-2 text-xs sm:text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
    selected
      ? "border-blue-600 bg-blue-600 text-white shadow-sm"
      : "border-gray-200 bg-white text-gray-700 hover:border-blue-300 hover:text-blue-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
  }`;

const DemoRequestModal = ({ isOpen, onClose, context }: DemoRequestModalProps) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);

  const examCategories = Array.from(new Set((context.examCategories || []).filter(Boolean)));
  const needsExamChoice = examCategories.length > 1;

  const [studentName, setStudentName] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [courseType, setCourseType] = useState<DemoCourseType | "">("");
  const [timeSlots, setTimeSlots] = useState<string[]>([]);
  const [examCategory, setExamCategory] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [serverMessage, setServerMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null);

  // Fresh form each time the modal opens; keep the preselected course type.
  useEffect(() => {
    if (!isOpen) return;
    setCourseType(context.defaultCourseType || "");
    setTimeSlots([]);
    setExamCategory(examCategories.length === 1 ? examCategories[0] : "");
    setHoneypot("");
    setShowErrors(false);
    setStatus("idle");
    setServerMessage(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, context.defaultCourseType]);

  // Kept in a ref so a new onClose identity never re-runs the effect below.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Scroll lock, initial focus, Escape to close and a simple focus trap.
  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    nameInputRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submittingRef.current) {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), [href], [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const trimmedName = studentName.replace(/\s+/g, " ").trim();
  const errors: FieldErrors = {};
  if (!trimmedName) errors.studentName = "Please enter the student's name.";
  else if (trimmedName.length < 2 || trimmedName.length > 100)
    errors.studentName = "Name must be between 2 and 100 characters.";
  else if (!STUDENT_NAME_PATTERN.test(trimmedName))
    errors.studentName = "Use letters, spaces, apostrophes, dots or hyphens only.";
  if (!whatsappNumber.trim()) errors.whatsappNumber = "Please enter a WhatsApp number.";
  else if (!isValidWhatsappNumber(whatsappNumber))
    errors.whatsappNumber = "Enter a valid 10-digit mobile number (or + country code).";
  if (!courseType) errors.courseType = "Choose the course type you're interested in.";
  if (timeSlots.length < MIN_DEMO_TIME_SLOTS)
    errors.timeSlots = `Select at least ${MIN_DEMO_TIME_SLOTS} preferred time slots.`;
  if (needsExamChoice && !examCategory) errors.examCategory = "Select the exam you're preparing for.";

  const visibleErrors = showErrors ? errors : {};
  const isSubmitting = status === "submitting";

  const toggleSlot = (key: string) => {
    setTimeSlots((prev) => (prev.includes(key) ? prev.filter((slot) => slot !== key) : [...prev, key]));
  };

  const handleClose = () => {
    if (!submittingRef.current) onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return;

    setShowErrors(true);
    setServerMessage(null);
    if (Object.keys(errors).length > 0) return;

    submittingRef.current = true;
    setStatus("submitting");
    try {
      await submitDemoRequest({
        studentName: trimmedName,
        whatsappNumber: whatsappNumber.trim(),
        courseTypePreference: courseType,
        preferredTimeSlots: timeSlots,
        examCategory: examCategory || undefined,
        educatorId: context.educatorId,
        courseId: context.courseId || undefined,
        sourcePageUrl: window.location.href,
        website: honeypot,
      });
      setStatus("success");
    } catch (error: any) {
      const statusCode = error?.response?.status;
      const message =
        error?.response?.data?.message ||
        (statusCode
          ? "Could not submit your demo request. Please try again."
          : "Could not reach the server. Please check your connection and try again.");
      setServerMessage({ tone: statusCode === 409 ? "info" : "error", text: message });
      setStatus("idle");
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-gray-900 sm:max-w-xl sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4 dark:border-gray-800 sm:px-6">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-bold text-gray-900 dark:text-gray-100 sm:text-xl">
              Ask for a Free Demo
            </h2>
            <p className="mt-0.5 truncate text-xs text-gray-600 dark:text-gray-400 sm:text-sm">
              with <span className="font-semibold text-blue-600 dark:text-blue-400">{context.educatorName}</span>
              {context.courseName ? <> · {context.courseName}</> : null}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 dark:hover:bg-gray-800"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {status === "success" ? (
          <div className="flex flex-col items-center px-6 py-10 text-center" role="status">
            <CheckCircle2 className="mb-4 h-14 w-14 text-green-600" aria-hidden="true" />
            <p className="max-w-sm text-base font-medium text-gray-800 dark:text-gray-200">{SUCCESS_MESSAGE}</p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-full bg-blue-600 px-8 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
              {/* Honeypot — hidden from people, tempting for bots */}
              <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
                <label>
                  Website
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${titleId}-name`} className="mb-1.5 block text-sm font-semibold text-gray-800 dark:text-gray-200">
                    Student Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    id={`${titleId}-name`}
                    type="text"
                    autoComplete="name"
                    maxLength={100}
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(visibleErrors.studentName)}
                    aria-describedby={visibleErrors.studentName ? `${titleId}-name-error` : undefined}
                    className={`${inputClass} ${visibleErrors.studentName ? "border-red-400" : "border-gray-200 dark:border-gray-700"}`}
                    placeholder="Full name"
                  />
                  {visibleErrors.studentName && (
                    <p id={`${titleId}-name-error`} className="mt-1 text-xs text-red-600">{visibleErrors.studentName}</p>
                  )}
                </div>
                <div>
                  <label htmlFor={`${titleId}-phone`} className="mb-1.5 block text-sm font-semibold text-gray-800 dark:text-gray-200">
                    WhatsApp Number <span className="text-red-600">*</span>
                  </label>
                  <input
                    id={`${titleId}-phone`}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={20}
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(visibleErrors.whatsappNumber)}
                    aria-describedby={`${titleId}-phone-hint`}
                    className={`${inputClass} ${visibleErrors.whatsappNumber ? "border-red-400" : "border-gray-200 dark:border-gray-700"}`}
                    placeholder="98765 43210"
                  />
                  <p id={`${titleId}-phone-hint`} className={`mt-1 text-xs ${visibleErrors.whatsappNumber ? "text-red-600" : "text-gray-500 dark:text-gray-400"}`}>
                    {visibleErrors.whatsappNumber || "10-digit Indian number, or include + country code."}
                  </p>
                </div>
              </div>

              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
                  Course Interested In <span className="text-red-600">*</span>
                </legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup">
                  {DEMO_COURSE_TYPE_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={courseType === option.value}
                      onClick={() => setCourseType(option.value)}
                      disabled={isSubmitting}
                      className={chipClass(courseType === option.value)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                {visibleErrors.courseType && <p className="mt-1 text-xs text-red-600">{visibleErrors.courseType}</p>}
              </fieldset>

              {needsExamChoice && (
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
                    Exam Preparing For <span className="text-red-600">*</span>
                  </legend>
                  <div className="flex flex-wrap gap-2" role="radiogroup">
                    {examCategories.map((exam) => (
                      <button
                        key={exam}
                        type="button"
                        role="radio"
                        aria-checked={examCategory === exam}
                        onClick={() => setExamCategory(exam)}
                        disabled={isSubmitting}
                        className={chipClass(examCategory === exam)}
                      >
                        {exam}
                      </button>
                    ))}
                  </div>
                  {visibleErrors.examCategory && <p className="mt-1 text-xs text-red-600">{visibleErrors.examCategory}</p>}
                </fieldset>
              )}

              <fieldset aria-describedby={`${titleId}-slots-hint`}>
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <legend className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    Preferred Time Slots (IST) <span className="text-red-600">*</span>
                  </legend>
                  <span
                    className={`text-xs font-semibold ${
                      timeSlots.length >= MIN_DEMO_TIME_SLOTS ? "text-green-700 dark:text-green-400" : "text-gray-500 dark:text-gray-400"
                    }`}
                    aria-live="polite"
                  >
                    {timeSlots.length} selected · min {MIN_DEMO_TIME_SLOTS}
                  </span>
                </div>
                <p id={`${titleId}-slots-hint`} className="mb-2.5 text-xs text-gray-500 dark:text-gray-400">
                  Pick at least {MIN_DEMO_TIME_SLOTS} slots when you&apos;re usually free. These are preferences, not a confirmed booking.
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {DEMO_TIME_SLOTS.map((slot) => {
                    const selected = timeSlots.includes(slot.key);
                    return (
                      <button
                        key={slot.key}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleSlot(slot.key)}
                        disabled={isSubmitting}
                        className={`${chipClass(selected)} whitespace-nowrap px-2`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
                {visibleErrors.timeSlots && <p className="mt-1.5 text-xs text-red-600">{visibleErrors.timeSlots}</p>}
              </fieldset>

              {serverMessage && (
                <div
                  role="alert"
                  className={`rounded-xl border px-3.5 py-2.5 text-sm ${
                    serverMessage.tone === "info"
                      ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300"
                      : "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300"
                  }`}
                >
                  {serverMessage.text}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-gray-100 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 dark:border-gray-800 sm:px-6 sm:pb-4">
              <p className="mb-3 text-[11px] leading-snug text-gray-500 dark:text-gray-400 sm:text-xs">
                By submitting, you agree that Facultypedia may use these details to contact you and coordinate your requested demo.
              </p>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-blue-600 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Submitting…
                  </>
                ) : (
                  "Request Free Demo"
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default DemoRequestModal;
