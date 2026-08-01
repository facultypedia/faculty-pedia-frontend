"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LuLoaderCircle,
  LuUser,
  LuCheck,
  LuSchool,
  LuLock,
  LuMail,
  LuPhone,
  LuGraduationCap,
  LuVideo,
  LuCircleCheck,
} from "react-icons/lu";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import toast from "react-hot-toast";
import {
  requestPreSignupVerification,
  signupAsEducator,
} from "../server/auth/auth.routes";
import EmailVerificationModal from "./EmailVerificationModal";

const EXAM_SUBJECTS = {
  "IIT-JEE": ["chemistry", "physics", "mathematics"],
  NEET: ["chemistry", "physics", "biology"],
  CBSE: ["chemistry", "physics", "mathematics", "biology", "hindi", "english"],
};

const SPECIALIZATION_OPTIONS = ["IIT-JEE", "NEET", "CBSE"];

const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
const MOBILE_REGEX = /^[6-9]\d{9}$/;
const OTP_COOLDOWN_SECONDS = 60;

const getAvailableSubjects = (selectedSpecializations = []) => {
  const validSpecs = Array.isArray(selectedSpecializations)
    ? selectedSpecializations.filter(Boolean)
    : [];

  return Array.from(
    new Set(validSpecs.flatMap((spec) => EXAM_SUBJECTS[spec] || []))
  );
};

const inputBaseClass = (hasError = false) =>
  `w-full h-12 rounded-xl border bg-[#f8f9fc] dark:bg-gray-800 pl-10 pr-4 text-sm outline-none transition-colors placeholder:text-[#94a3b8] dark:placeholder:text-gray-500 focus:border-blue-600 focus:bg-white dark:focus:bg-gray-900 focus:ring-2 focus:ring-blue-600/10 text-[#0e121b] dark:text-gray-100 ${
    hasError ? "border-red-300" : "border-[#d0d7e7] dark:border-gray-700"
  }`;

const EducatorSignup = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSameNumber, setIsSameNumber] = useState(false);

  const [pendingSubmitData, setPendingSubmitData] = useState(null);
  const [pendingUser, setPendingUser] = useState(null);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [otpModalCooldown, setOtpModalCooldown] = useState(0);

  const [formData, setFormData] = useState({
    fullName: "",
    mobileNumber: "",
    whatsappNumber: "",
    specialization: ["IIT-JEE"],
    subject: "",
    payPerHourFee: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const steps = [
    { id: 1, title: "Basic Info", icon: LuUser },
    { id: 2, title: "Teaching Info", icon: LuSchool },
    { id: 3, title: "Account", icon: LuLock },
  ];

  const progressWidth = `${((currentStep - 1) / (steps.length - 1)) * 100}%`;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    let nextValue = value;

    if (name === "mobileNumber" || name === "whatsappNumber") {
      nextValue = value.replace(/[^0-9]/g, "").slice(0, 10);
    }

    if (name === "payPerHourFee") {
      nextValue = value.replace(/[^0-9.]/g, "");
      const parts = nextValue.split(".");
      if (parts.length > 2) {
        nextValue = `${parts[0]}.${parts.slice(1).join("")}`;
      }
    }

    setFormData((prev) => {
      const updated = { ...prev, [name]: nextValue };
      if (name === "mobileNumber" && isSameNumber) {
        updated.whatsappNumber = nextValue;
      }
      return updated;
    });

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSameNumberChange = (e) => {
    const checked = e.target.checked;
    setIsSameNumber(checked);

    if (checked) {
      setFormData((prev) => ({ ...prev, whatsappNumber: prev.mobileNumber }));
      if (errors.whatsappNumber) {
        setErrors((prev) => ({ ...prev, whatsappNumber: "" }));
      }
    } else {
      setFormData((prev) => ({ ...prev, whatsappNumber: "" }));
    }
  };

  const handleEmailBlur = (e) => {
    const value = e.target.value.trim();
    if (!value || !GMAIL_REGEX.test(value)) {
      setErrors((prev) => ({
        ...prev,
        email: "Please enter a valid Gmail address",
      }));
    }
  };

  const toggleSpecialization = (value) => {
    setFormData((prev) => {
      const current = Array.isArray(prev.specialization)
        ? prev.specialization
        : [];
      const hasValue = current.includes(value);
      const nextSpecializations = hasValue
        ? current.filter((item) => item !== value)
        : [...current, value];

      const allowedSubjects = getAvailableSubjects(nextSpecializations);
      const nextSubject = allowedSubjects.includes(prev.subject)
        ? prev.subject
        : "";

      return {
        ...prev,
        specialization: nextSpecializations,
        subject: nextSubject,
      };
    });

    if (errors.specialization) {
      setErrors((prev) => ({ ...prev, specialization: "" }));
    }
  };

  const selectSubject = (value) => {
    setFormData((prev) => ({ ...prev, subject: value }));
    if (errors.subject) {
      setErrors((prev) => ({ ...prev, subject: "" }));
    }
  };

  const collectStepErrors = (step) => {
    const stepErrors = {};

    if (step === 1) {
      const fullName = formData.fullName.trim();
      const nameParts = fullName.split(/\s+/).filter(Boolean);

      if (!fullName) {
        stepErrors.fullName = "Full name is required";
      } else if (nameParts.length < 2) {
        stepErrors.fullName = "Please enter your first and last name";
      } else if (nameParts[0].length < 2) {
        stepErrors.fullName = "First name must be at least 2 characters";
      }

      const mobile = formData.mobileNumber.trim();
      if (!mobile) stepErrors.mobileNumber = "Mobile number is required";
      else if (!MOBILE_REGEX.test(mobile))
        stepErrors.mobileNumber =
          "Enter a valid 10-digit Indian mobile number starting with 6-9";

      const whatsapp = formData.whatsappNumber.trim();
      if (!whatsapp)
        stepErrors.whatsappNumber = "WhatsApp number is required";
      else if (!MOBILE_REGEX.test(whatsapp))
        stepErrors.whatsappNumber =
          "Enter a valid 10-digit Indian WhatsApp number starting with 6-9";
    }

    if (step === 2) {
      const selectedSpecializations = Array.isArray(formData.specialization)
        ? formData.specialization.filter(Boolean)
        : [];
      if (!selectedSpecializations.length) {
        stepErrors.specialization = "Select at least one exam category";
      }

      const allowedSubjects = getAvailableSubjects(selectedSpecializations);
      if (!formData.subject) {
        stepErrors.subject = "Select a subject";
      } else if (!allowedSubjects.includes(formData.subject)) {
        stepErrors.subject = "Subject must match a selected exam category";
      }

      const fee = formData.payPerHourFee;
      if (fee === "" || fee === null || typeof fee === "undefined") {
        stepErrors.payPerHourFee = "Enter your pay-per-hour fee";
      } else if (Number.isNaN(Number(fee)) || Number(fee) < 0) {
        stepErrors.payPerHourFee = "Enter a valid fee amount";
      }
    }

    if (step === 3) {
      const email = formData.email.trim();
      if (!email) stepErrors.email = "Email is required";
      else if (!GMAIL_REGEX.test(email))
        stepErrors.email = "Please enter a valid Gmail address";

      if (!formData.password) stepErrors.password = "Password is required";
      else if (!STRONG_PASSWORD_REGEX.test(formData.password))
        stepErrors.password =
          "Min 8 characters with an uppercase letter, lowercase letter, and a number";

      if (formData.password !== formData.confirmPassword)
        stepErrors.confirmPassword = "Passwords do not match";
    }

    return stepErrors;
  };

  const validateStep = (step) => {
    const stepErrors = collectStepErrors(step);
    setErrors(stepErrors);
    return Object.keys(stepErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, steps.length));
    }
  };

  const prevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSendPin = async () => {
    if (!validateStep(3)) return;

    setErrors({});
    const normalizedEmail = formData.email.trim().toLowerCase();
    const fullName = formData.fullName.trim();
    const nameParts = fullName.split(/\s+/).filter(Boolean);
    const firstName = nameParts[0] || "";
    const lastName = nameParts.slice(1).join(" ") || "";

    const submitData = {
      firstName,
      lastName,
      email: normalizedEmail,
      password: formData.password,
      mobileNumber: formData.mobileNumber.trim(),
      whatsappNumber: formData.whatsappNumber.trim(),
      specialization: formData.specialization.filter(Boolean),
      subject: [formData.subject],
      payPerHourFee: Number(formData.payPerHourFee) || 0,
    };

    setIsLoading(true);

    try {
      await requestPreSignupVerification({
        email: normalizedEmail,
        userType: "educator",
      });

      setOtpModalCooldown(OTP_COOLDOWN_SECONDS);
      setPendingSubmitData(submitData);
      setPendingUser({ email: normalizedEmail, userType: "educator" });
      setShowVerificationModal(true);
    } catch (error) {
      const statusCode = error?.response?.status;
      const backendMessage = error?.response?.data?.message || "";
      const duplicateDetected =
        statusCode === 409 ||
        /already exists|already registered|user exists|email already/i.test(
          backendMessage
        );

      if (duplicateDetected) {
        setErrors({
          email: "Educator with this email already exists",
          submit: "Educator with this email already exists",
        });
        toast.error("Educator with this email already exists");
        setIsLoading(false);
        return;
      }

      if (statusCode === 429) {
        const retryAfterMs = error?.response?.data?.retryAfterMs;
        setOtpModalCooldown(
          retryAfterMs && typeof retryAfterMs === "number"
            ? Math.ceil(retryAfterMs / 1000)
            : OTP_COOLDOWN_SECONDS
        );
        setPendingSubmitData(submitData);
        setPendingUser({ email: normalizedEmail, userType: "educator" });
        setShowVerificationModal(true);
        toast("A verification code was already sent. Please use that code.");
        setIsLoading(false);
        return;
      }

      const message =
        backendMessage ||
        error?.message ||
        "Unable to send verification code. Please try again.";
      setErrors({ submit: message });
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailVerificationSuccess = async () => {
    if (!pendingSubmitData) {
      setShowVerificationModal(false);
      return;
    }

    setIsLoading(true);

    try {
      await signupAsEducator(pendingSubmitData);

      toast.success("Account created! Please login to access your dashboard.");

      const educatorDashboardBaseUrl = (
        process.env.NEXT_PUBLIC_EDUCATOR_DASHBOARD_URL ||
        (process.env.NODE_ENV === "production"
          ? "https://educator.facultypedia.com"
          : "http://localhost:3001")
      )
        .trim()
        .replace(/\/+$/, "");
      const dashboardLoginUrl = `${educatorDashboardBaseUrl}/login`;

      // Use window.location.href for cross-origin redirect to the dashboard app
      window.location.href = dashboardLoginUrl;
    } catch (error) {
      console.error("Registration error:", error);
      const backendErrors = error.response?.data?.errors;
      let submitError =
        error.response?.data?.message ||
        error.message ||
        "Registration failed. Please try again.";

      if (Array.isArray(backendErrors) && backendErrors.length > 0) {
        submitError = backendErrors
          .map((err) => err?.msg || err?.message || err)
          .join(", ");
      }

      setErrors({ submit: submitError });
      toast.error(submitError);
    } finally {
      setIsLoading(false);
      setShowVerificationModal(false);
    }
  };

  const renderBasicInfo = () => (
    <div className="flex flex-col gap-5">
      <label className="flex flex-col gap-1.5">
        <span className="text-[#0e121b] dark:text-gray-100 text-sm font-medium">
          Full Name
        </span>
        <div className="relative group">
          <LuUser className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5 group-focus-within:text-blue-600 transition-colors" />
          <input
            type="text"
            name="fullName"
            value={formData.fullName}
            onChange={handleInputChange}
            className={inputBaseClass(Boolean(errors.fullName))}
            placeholder="e.g. Arav Sinha"
          />
        </div>
        {errors.fullName && (
          <p className="text-xs text-red-500 font-medium mt-1">
            {errors.fullName}
          </p>
        )}
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-[#0e121b] dark:text-gray-100 text-sm font-medium">
            Mobile Number
          </span>
          <div className="relative group">
            <LuPhone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5 group-focus-within:text-blue-600 transition-colors" />
            <input
              type="tel"
              name="mobileNumber"
              value={formData.mobileNumber}
              onChange={handleInputChange}
              className={inputBaseClass(Boolean(errors.mobileNumber))}
              placeholder="9876543210"
            />
          </div>
          {errors.mobileNumber && (
            <p className="text-xs text-red-500 font-medium mt-1">
              {errors.mobileNumber}
            </p>
          )}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[#0e121b] dark:text-gray-100 text-sm font-medium">
            WhatsApp Number
          </span>
          <div className="relative group">
            <LuPhone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5 group-focus-within:text-blue-600 transition-colors" />
            <input
              type="tel"
              name="whatsappNumber"
              value={formData.whatsappNumber}
              onChange={handleInputChange}
              disabled={isSameNumber}
              className={`${inputBaseClass(Boolean(errors.whatsappNumber))} ${
                isSameNumber ? "opacity-60 cursor-not-allowed" : ""
              }`}
              placeholder="9876543210"
            />
          </div>
          {errors.whatsappNumber && (
            <p className="text-xs text-red-500 font-medium mt-1">
              {errors.whatsappNumber}
            </p>
          )}
        </label>
      </div>

      <label className="flex items-center gap-2 px-1 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={isSameNumber}
          onChange={handleSameNumberChange}
          className="w-4 h-4 text-blue-600 bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-600 rounded focus:ring-blue-500 focus:ring-2 cursor-pointer"
        />
        <span className="text-sm text-slate-600 dark:text-gray-300 font-medium">
          WhatsApp number is the same as my mobile number
        </span>
      </label>
    </div>
  );

  const renderTeachingInfo = () => {
    const availableSubjects = getAvailableSubjects(formData.specialization);

    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <span className="text-[#0e121b] dark:text-gray-100 text-sm font-medium">
            Which exams do you teach for?
          </span>
          <div className="flex flex-wrap gap-2">
            {SPECIALIZATION_OPTIONS.map((option) => {
              const isSelected = formData.specialization.includes(option);
              return (
                <button
                  type="button"
                  key={option}
                  onClick={() => toggleSpecialization(option)}
                  className={`cursor-pointer px-4 py-2 rounded-lg border shadow-sm text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                    isSelected
                      ? "bg-blue-50 dark:bg-blue-900/30 border-blue-500 text-blue-700 dark:text-blue-300"
                      : "bg-white dark:bg-gray-800 border-[#d0d7e7] dark:border-gray-700 text-slate-700 dark:text-gray-200 hover:bg-slate-50 dark:hover:bg-gray-700/50"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    {isSelected && <LuCheck className="h-4 w-4" />}
                    {option}
                  </span>
                </button>
              );
            })}
          </div>
          {errors.specialization && (
            <p className="text-xs text-red-500 font-medium mt-1">
              {errors.specialization}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[#0e121b] dark:text-gray-100 text-sm font-medium">
            Pick your subject
          </span>
          {availableSubjects.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-gray-400 bg-slate-50 dark:bg-gray-800/50 border border-[#d0d7e7] dark:border-gray-700 rounded-lg px-3 py-2">
              Choose an exam category above to see subjects.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {availableSubjects.map((subj) => {
                const isSelected = formData.subject === subj;
                return (
                  <button
                    type="button"
                    key={subj}
                    onClick={() => selectSubject(subj)}
                    className={`cursor-pointer px-3 py-2 rounded-lg border shadow-sm text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                      isSelected
                        ? "bg-blue-600 border-blue-600 text-white"
                        : "bg-white dark:bg-gray-800 border-[#d0d7e7] dark:border-gray-700 text-slate-700 dark:text-gray-200 hover:bg-slate-50 dark:hover:bg-gray-700/50"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      {isSelected && <LuCheck className="h-4 w-4" />}
                      {subj.charAt(0).toUpperCase() + subj.slice(1)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {errors.subject && (
            <p className="text-xs text-red-500 font-medium mt-1">
              {errors.subject}
            </p>
          )}
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-[#0e121b] dark:text-gray-100 text-sm font-medium">
            Your fee per hour (₹)
          </span>
          <div className="relative group">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors text-sm font-semibold">
              ₹
            </span>
            <input
              type="text"
              inputMode="decimal"
              name="payPerHourFee"
              value={formData.payPerHourFee}
              onChange={handleInputChange}
              className={inputBaseClass(Boolean(errors.payPerHourFee))}
              placeholder="e.g. 500"
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-gray-400">
            You can change this anytime from your dashboard.
          </p>
          {errors.payPerHourFee && (
            <p className="text-xs text-red-500 font-medium mt-1">
              {errors.payPerHourFee}
            </p>
          )}
        </label>
      </div>
    );
  };

  const renderAccount = () => (
    <div className="flex flex-col gap-5">
      <label className="flex flex-col gap-1.5">
        <span className="text-[#0e121b] dark:text-gray-100 text-sm font-medium">
          Email Address (Gmail only)
        </span>
        <div className="relative group">
          <LuMail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5 group-focus-within:text-blue-600 transition-colors" />
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
            onBlur={handleEmailBlur}
            className={inputBaseClass(Boolean(errors.email))}
            placeholder="you@gmail.com"
          />
        </div>
        {errors.email && (
          <p className="text-xs text-red-500 font-medium mt-1">
            {errors.email}
          </p>
        )}
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-[#0e121b] dark:text-gray-100 text-sm font-medium">
            Password
          </span>
          <div className="relative group">
            <LuLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5 group-focus-within:text-blue-600 transition-colors" />
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              className={`${inputBaseClass(Boolean(errors.password))} pr-10`}
              placeholder="e.g. Naveen25"
            />
            <button
              type="button"
              className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-300 transition-colors focus:outline-none"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <AiOutlineEyeInvisible className="h-5 w-5" />
              ) : (
                <AiOutlineEye className="h-5 w-5" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="text-xs text-red-500 font-medium mt-1">
              {errors.password}
            </p>
          )}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[#0e121b] dark:text-gray-100 text-sm font-medium">
            Confirm Password
          </span>
          <div className="relative group">
            <LuLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5 group-focus-within:text-blue-600 transition-colors" />
            <input
              type={showConfirmPassword ? "text" : "password"}
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleInputChange}
              className={`${inputBaseClass(
                Boolean(errors.confirmPassword)
              )} pr-10`}
              placeholder="Re-enter password"
            />
            <button
              type="button"
              className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-300 transition-colors focus:outline-none"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? "Hide confirm password"
                  : "Show confirm password"
              }
            >
              {showConfirmPassword ? (
                <AiOutlineEyeInvisible className="h-5 w-5" />
              ) : (
                <AiOutlineEye className="h-5 w-5" />
              )}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="text-xs text-red-500 font-medium mt-1">
              {errors.confirmPassword}
            </p>
          )}
        </label>
      </div>

      <p className="text-xs text-slate-500 dark:text-gray-400 -mt-2">
        Must be at least 8 characters with an uppercase letter, a lowercase
        letter, and a number.
      </p>
    </div>
  );

  const quotationBullets = [
    { icon: LuUser, text: "Free Educator Profile" },
    { icon: LuVideo, text: "Launch Courses in Just 10 Minutes" },
    {
      icon: LuGraduationCap,
      text: "Teach Live, 1-to-1 & Pay-per-Hour Classes",
    },
    {
      icon: LuPhone,
      text: "Receive Student Enquiries Directly on WhatsApp",
    },
  ];

  return (
    <>
      <div className="relative min-h-screen w-full flex items-center justify-center p-4 lg:p-8 bg-linear-to-br from-[#F9FAFB] to-[#EEF2FF] dark:from-gray-950 dark:to-gray-900">
        <div className="w-full max-w-250 rounded-3xl bg-white dark:bg-gray-900 shadow-xl shadow-blue-900/5 overflow-hidden flex flex-col lg:flex-row min-h-175">
          {/* Left Panel - Quotation */}
          <div className="relative flex flex-col justify-between w-full lg:w-[40%] bg-blue-600 p-8 lg:p-10 text-white overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
              <div className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] rounded-full bg-white dark:bg-gray-900 blur-[100px]"></div>
              <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-blue-300 blur-[80px]"></div>
            </div>

            <div className="relative z-10 flex flex-col h-full gap-8">
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2 text-white/80 mb-2">
                  <LuGraduationCap className="h-7 w-7" />
                  <span className="text-sm font-bold uppercase tracking-widest">
                    Teach- Earn- Grow
                  </span>
                </div>
                <h1 className="text-3xl lg:text-4xl font-bold leading-tight tracking-tight">
                  Become an Online Educator.
                  <br />
                  Build Your Own Teaching Brand.
                </h1>
              </div>

              <div className="flex flex-col gap-6 mt-auto">
                {quotationBullets.map(({ icon: Icon, text }) => (
                  <div className="flex gap-4 items-start" key={text}>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-gray-900/10 backdrop-blur-sm">
                      <Icon className="h-5 w-5 text-white" />
                    </div>
                    <p className="text-white font-medium text-sm leading-snug pt-2">
                      {text}
                    </p>
                  </div>
                ))}

                <div className="flex gap-3 items-start pt-4 mt-2 border-t border-white/20">
                  <LuCircleCheck className="h-5 w-5 text-white shrink-0 mt-0.5" />
                  <p className="text-blue-100 text-sm leading-relaxed">
                    Join India&apos;s Largest Community of Educators and Grow
                    Your Teaching Career.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel - Form */}
          <div className="flex-1 bg-white dark:bg-gray-900 p-8 lg:p-12 flex flex-col justify-center overflow-y-auto">
            <div className="w-full max-w-lg mx-auto">
              <div className="mb-8">
                <h2 className="text-[#0e121b] dark:text-gray-100 tracking-tight text-[28px] font-bold leading-tight">
                  Join as an Educator
                </h2>
                <p className="text-[#4d6599] dark:text-gray-400 text-base font-normal leading-normal mt-2">
                  A few quick steps to set up your teaching profile
                </p>
              </div>

              {/* Step Progress */}
              <div className="mb-8">
                <div className="relative mb-4 h-1 bg-slate-200 dark:bg-gray-700 rounded-full">
                  <div
                    className="absolute inset-y-0 left-0 bg-blue-600 rounded-full transition-all duration-300 motion-reduce:transition-none"
                    style={{ width: progressWidth }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-3 text-sm">
                  {steps.map((step) => {
                    const Icon = step.icon;
                    const isActive = currentStep === step.id;
                    const isDone = currentStep > step.id;
                    return (
                      <div
                        key={step.id}
                        className="flex flex-col items-center gap-2"
                      >
                        <div
                          className={`h-9 w-9 rounded-full flex items-center justify-center border-2 font-semibold shadow-sm transition-colors ${
                            isDone
                              ? "bg-emerald-50 dark:bg-emerald-900/30 border-emerald-300 text-emerald-700 dark:text-emerald-300"
                              : isActive
                                ? "bg-blue-600 border-blue-600 text-white"
                                : "bg-white dark:bg-gray-900 border-[#d0d7e7] dark:border-gray-700 text-slate-400 dark:text-gray-500"
                          }`}
                        >
                          {isDone ? (
                            <LuCheck className="h-4 w-4" />
                          ) : (
                            <Icon className="h-4 w-4" />
                          )}
                        </div>
                        <span
                          className={`text-center text-xs ${
                            isActive
                              ? "text-blue-700 dark:text-blue-300 font-semibold"
                              : isDone
                                ? "text-slate-600 dark:text-gray-300 font-medium"
                                : "text-slate-400 dark:text-gray-500"
                          }`}
                        >
                          {step.title}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mb-8">
                {currentStep === 1 && renderBasicInfo()}
                {currentStep === 2 && renderTeachingInfo()}
                {currentStep === 3 && renderAccount()}
              </div>

              {errors.submit && (
                <div className="mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
                  <p className="text-sm font-medium text-red-800 dark:text-red-300">
                    {errors.submit}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between gap-4 pt-2">
                <button
                  type="button"
                  onClick={prevStep}
                  disabled={currentStep === 1}
                  className="cursor-pointer px-5 h-11 rounded-xl font-semibold text-slate-600 dark:text-gray-300 border border-[#d0d7e7] dark:border-gray-700 hover:bg-slate-50 dark:hover:bg-gray-800/50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
                >
                  Back
                </button>

                {currentStep < steps.length ? (
                  <button
                    type="button"
                    onClick={nextStep}
                    className="cursor-pointer flex-1 sm:flex-none px-6 h-11 rounded-xl bg-blue-600 text-white font-semibold shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
                  >
                    Continue
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSendPin}
                    disabled={isLoading}
                    className="cursor-pointer flex-1 sm:flex-none px-6 h-11 rounded-xl bg-blue-600 text-white font-semibold shadow-lg shadow-blue-500/20 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
                  >
                    {isLoading ? (
                      <>
                        <LuLoaderCircle className="animate-spin w-5 h-5" />
                        <span>Sending PIN...</span>
                      </>
                    ) : (
                      <span>Send PIN to Email</span>
                    )}
                  </button>
                )}
              </div>

              <div className="mt-6 text-center">
                <p className="text-sm text-[#4d6599] dark:text-gray-400">
                  Already have an account?{" "}
                  <Link
                    href={`${process.env.NEXT_PUBLIC_EDUCATOR_DASHBOARD_URL}/login`}
                    className="font-medium text-blue-600 hover:text-blue-700 hover:underline underline-offset-4 transition-colors"
                  >
                    Sign in
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <EmailVerificationModal
        isOpen={showVerificationModal}
        onClose={() => {
          setShowVerificationModal(false);
          setOtpModalCooldown(0);
        }}
        email={pendingUser?.email}
        userType="educator"
        onVerified={handleEmailVerificationSuccess}
        isPreSignup={true}
        skipInitialRequest={true}
        initialCooldown={otpModalCooldown}
      />
    </>
  );
};

export default EducatorSignup;
