"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import EmailVerificationModal from "./EmailVerificationModal";
import {
  requestPreSignupVerification,
  signupStudent,
} from "../server/auth/auth.routes";
import toast from "react-hot-toast";
import {
  LuLoaderCircle,
  LuUser,
  LuGraduationCap,
  LuMail,
  LuPhone,
  LuLock,
  LuSchool,
  LuBookOpen,
  LuVideo,
  LuFileText,
  LuCircleCheck,
  LuAtSign,
} from "react-icons/lu";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";

const SPECIALIZATION_OPTIONS = ["IIT-JEE", "NEET", "CBSE"];
const CLASS_OPTIONS = [
  { label: "Class 6th", value: "class-6th" },
  { label: "Class 7th", value: "class-7th" },
  { label: "Class 8th", value: "class-8th" },
  { label: "Class 9th", value: "class-9th" },
  { label: "Class 10th", value: "class-10th" },
  { label: "Class 11th", value: "class-11th" },
  { label: "Class 12th", value: "class-12th" },
  { label: "Dropper", value: "dropper" },
];

const OTP_COOLDOWN_SECONDS = 60;

const StudentSignup = () => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [pendingUser, setPendingUser] = useState(null);
  const [pendingSubmitData, setPendingSubmitData] = useState(null);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [otpModalCooldown, setOtpModalCooldown] = useState(0);

  const [formData, setFormData] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    mobileNumber: "",
    specialization: "",
    classLevel: "",
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    let nextValue = value;

    if (name === "username") {
      nextValue = value.toLowerCase().replace(/[^a-z0-9_]/g, "");
    }

    if (name === "mobileNumber") {
      nextValue = value.replace(/[^0-9]/g, "").slice(0, 10);
    }

    setFormData((prev) => ({
      ...prev,
      [name]: nextValue,
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    } else if (formData.name.trim().length < 2) {
      newErrors.name = "Name must be at least 2 characters long";
    }

    if (!formData.username.trim()) {
      newErrors.username = "Username is required";
    } else if (!/^[a-z0-9_]{3,30}$/.test(formData.username.trim())) {
      newErrors.username =
        "Username must be 3-30 characters and use lowercase letters, numbers, or underscores";
    }

    if (!formData.email) {
      newErrors.email = "Email is required";
    } else if (!/^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(formData.email)) {
      newErrors.email = "Only @gmail.com emails are eligible";
    }

    if (!formData.specialization) {
      newErrors.specialization = "Select a specialization";
    }

    if (!formData.classLevel) {
      newErrors.classLevel = "Select a class";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters";
    } else if (!/(?=.*[a-z])(?=.*\d)/.test(formData.password)) {
      newErrors.password =
        "Password must contain at least one lowercase letter and one number";
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    if (!formData.mobileNumber) {
      newErrors.mobileNumber = "Mobile number is required";
    } else if (!/^\d{10}$/.test(formData.mobileNumber)) {
      newErrors.mobileNumber = "Please enter a valid 10-digit mobile number";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setErrors({});
    setSuccessMessage("");
    setIsEmailVerified(false);

    // Prepare data for signup after OTP verification
    const normalizedEmail = formData.email.trim().toLowerCase();

    const submitData = {
      name: formData.name.trim(),
      username: formData.username.trim(),
      email: normalizedEmail,
      password: formData.password,
      mobileNumber: formData.mobileNumber.trim(),
      specialization: formData.specialization,
      class: formData.classLevel,
    };

    try {
      await requestPreSignupVerification({
        email: normalizedEmail,
        userType: "student",
      });

      setOtpModalCooldown(OTP_COOLDOWN_SECONDS);
      setPendingSubmitData(submitData);
      setPendingUser({ email: submitData.email, userType: "student" });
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
          email: "Email is already registered",
          submit: "Student with this email already exists",
        });
        toast.error("Student with this email already exists");
        return;
      }

      // OTP already sent recently: open modal and let user verify using same code.
      if (statusCode === 429) {
        const retryAfterMs = error?.response?.data?.retryAfterMs;
        setOtpModalCooldown(
          retryAfterMs && typeof retryAfterMs === "number"
            ? Math.ceil(retryAfterMs / 1000)
            : OTP_COOLDOWN_SECONDS
        );
        setPendingSubmitData(submitData);
        setPendingUser({ email: submitData.email, userType: "student" });
        setShowVerificationModal(true);
        toast("A verification code was already sent. Please use that code.");
        return;
      }

      const message =
        backendMessage ||
        error?.message ||
        "Unable to start email verification. Please try again.";
      setErrors({ submit: message });
      toast.error(message);
    }
  };

  const handleEmailVerificationSuccess = async () => {
    if (!pendingSubmitData) {
      setShowVerificationModal(false);
      return;
    }

    setIsLoading(true);

    try {
      const response = await signupStudent(pendingSubmitData);
      const createdStudent = response?.data ?? response?.student ?? response;
      const token =
        response?.TOKEN ||
        response?.token ||
        response?.accessToken ||
        response?.data?.token ||
        response?.data?.accessToken;

      if (token) {
        localStorage.setItem("faculty-pedia-auth-token", token);
      }

      if (createdStudent) {
        localStorage.setItem(
          "faculty-pedia-student-data",
          JSON.stringify(createdStudent)
        );
        localStorage.setItem("user-role", "student");
      }

      setIsEmailVerified(true);
      setSuccessMessage(response?.message || "Account created successfully!");
      toast.success("Account created successfully!");

      const studentId = createdStudent?._id || createdStudent?.id;
      setTimeout(() => {
        router.replace(studentId ? `/profile/student/${studentId}` : "/");
      }, 1000);
    } catch (error) {
      console.error("Registration error:", error);

      const duplicateMessage = "User is Already exist with these credential";
      const backendMessage = error.response?.data?.message || "";
      const keyPattern = error.response?.data?.keyPattern || {};
      const isDuplicateError =
        error.response?.status === 409 ||
        error.response?.data?.code === 11000 ||
        /duplicate|already exists|already registered|user exists/i.test(
          backendMessage
        );

      if (isDuplicateError) {
        const duplicateErrors = {
          submit: duplicateMessage,
        };

        if (keyPattern.username || error.response?.data?.field === "username") {
          duplicateErrors.username = "Username is already taken";
        }

        if (keyPattern.email || error.response?.data?.field === "email") {
          duplicateErrors.email = "Email is already registered";
        }

        setErrors(duplicateErrors);
        toast.error(duplicateMessage);
        return;
      }

      if (error.response?.status === 400) {
        if (error.response.data?.errors) {
          const serverErrors = {};
          error.response.data.errors.forEach((err) => {
            const field = err.path || err.param;
            const mappedField = field === "class" ? "classLevel" : field;
            serverErrors[mappedField] = err.msg;
          });
          setErrors(serverErrors);
          toast.error("Please fix the highlighted fields and try again.");
        } else if (error.response.data?.message) {
          setErrors({ submit: error.response.data.message });
          toast.error(error.response.data.message);
        } else {
          setErrors({ submit: "Please check your input and try again." });
          toast.error("Please check your input and try again.");
        }
      } else if (error.response?.status === 500) {
        setErrors({ submit: "Server error. Please try again later." });
        toast.error("Server error. Please try again later.");
      } else if (error.response?.data?.message) {
        setErrors({ submit: error.response.data.message });
        toast.error(error.response.data.message);
      } else if (error.message) {
        setErrors({ submit: error.message });
        toast.error(error.message);
      } else {
        setErrors({ submit: "Registration failed. Please try again." });
        toast.error("Registration failed. Please try again.");
      }
    } finally {
      setIsLoading(false);
      setShowVerificationModal(false);
      setPendingSubmitData(null);
    }
  };

  return (
    <>
      <div className="relative min-h-screen w-full flex items-center justify-center p-4 lg:p-8 bg-linear-to-br from-[#F9FAFB] to-[#EEF2FF] dark:from-gray-950 dark:to-gray-900">
        {/* Main Container */}
        <div className="w-full max-w-250 rounded-3xl bg-white dark:bg-gray-900 shadow-xl shadow-blue-900/5 overflow-hidden flex flex-col lg:flex-row min-h-175">
          {/* Left Panel - Benefits */}
          <div className="relative flex flex-col justify-between w-full lg:w-[40%] bg-blue-600 p-8 lg:p-10 text-white overflow-hidden">
            {/* Background Gradient Effects */}
            <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
              <div className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] rounded-full bg-white dark:bg-gray-900 blur-[100px]"></div>
              <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-blue-300 blur-[80px]"></div>
            </div>

            {/* Content */}
            <div className="relative z-10 flex flex-col h-full gap-8">
              {/* Header */}
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2 text-white/80 mb-2">
                  <LuGraduationCap className="h-7 w-7" />
                  <span className="text-sm font-bold uppercase tracking-widest">
                    Facultypedia
                  </span>
                </div>
                <h1 className="text-3xl lg:text-4xl font-bold leading-tight tracking-tight">
                  Start Your <br /> Learning Journey
                </h1>
                <p className="text-blue-100 text-base lg:text-lg font-light leading-relaxed max-w-75">
                  Unlock your potential with the best educators and structured
                  learning paths.
                </p>
              </div>

              {/* Benefits List */}
              <div className="flex flex-col gap-6 mt-auto">
                <div className="flex gap-4 items-start">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-gray-900/10 backdrop-blur-sm">
                    <LuVideo className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex flex-col">
                    <p className="text-white font-medium text-sm leading-snug">
                      Live Interactive Classes
                    </p>
                    <p className="text-blue-100 text-xs leading-relaxed opacity-80">
                      Learn from the best in real-time with Q&A.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 items-start">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-gray-900/10 backdrop-blur-sm">
                    <LuFileText className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex flex-col">
                    <p className="text-white font-medium text-sm leading-snug">
                      Premium Study Material
                    </p>
                    <p className="text-blue-100 text-xs leading-relaxed opacity-80">
                      Access high-quality notes and PDFs anytime.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 items-start">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-gray-900/10 backdrop-blur-sm">
                    <LuBookOpen className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex flex-col">
                    <p className="text-white font-medium text-sm leading-snug">
                      Real-time Tests & Series
                    </p>
                    <p className="text-blue-100 text-xs leading-relaxed opacity-80">
                      Evaluate your progress effectively.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 items-start">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-gray-900/10 backdrop-blur-sm">
                    <LuCircleCheck className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex flex-col">
                    <p className="text-white font-medium text-sm leading-snug">
                      Expert Educators
                    </p>
                    <p className="text-blue-100 text-xs leading-relaxed opacity-80">
                      Guidance from top-tier mentors.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel - Form */}
          <div className="flex-1 bg-white dark:bg-gray-900 p-8 lg:p-12 flex flex-col justify-center overflow-y-auto">
            <div className="w-full max-w-lg mx-auto">
              {/* Form Header */}
              <div className="mb-8">
                <h2 className="text-[#0e121b] dark:text-gray-100 tracking-tight text-[28px] font-bold leading-tight">
                  Create Student Account
                </h2>
                <p className="text-[#4d6599] dark:text-gray-400 text-base font-normal leading-normal mt-2">
                  Join thousands of students learning smarter
                </p>
              </div>

              {/* Success Banner */}
              {successMessage && (
                <div className="mb-6">
                  <div className="flex items-center gap-3 rounded-xl bg-green-50 dark:bg-green-900/20 p-4 border border-green-100">
                    <LuCircleCheck className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="text-green-800 text-sm font-medium">
                        {successMessage}
                      </p>
                      <p className="text-green-600 text-xs">
                        Redirecting to your dashboard...
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                {/* Row 1: Name and Username */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[#0e121b] dark:text-gray-100 text-sm font-medium">
                      Full Name
                    </span>
                    <div className="relative group">
                      <LuUser className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5 group-focus-within:text-blue-600 transition-colors" />
                      <input
                        type="text"
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        className={`w-full h-12 rounded-xl border bg-[#f8f9fc] dark:bg-gray-800 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-[#94a3b8] dark:placeholder:text-gray-500 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/10 ${
                          errors.name ? "border-red-300" : "border-[#d0d7e7] dark:border-gray-700"
                        }`}
                        placeholder="John Doe"
                      />
                    </div>
                    {errors.name && (
                      <p className="text-xs text-red-500 font-medium mt-1">
                        {errors.name}
                      </p>
                    )}
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-[#0e121b] dark:text-gray-100 text-sm font-medium">
                      Username
                    </span>
                    <div className="relative group">
                      <LuAtSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5 group-focus-within:text-blue-600 transition-colors" />
                      <input
                        type="text"
                        id="username"
                        name="username"
                        value={formData.username}
                        onChange={handleInputChange}
                        className={`w-full h-12 rounded-xl border bg-[#f8f9fc] dark:bg-gray-800 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-[#94a3b8] dark:placeholder:text-gray-500 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/10 ${
                          errors.username
                            ? "border-red-300"
                            : "border-[#d0d7e7] dark:border-gray-700"
                        }`}
                        placeholder="johndoe123"
                      />
                    </div>
                    {errors.username && (
                      <p className="text-xs text-red-500 font-medium mt-1">
                        {errors.username}
                      </p>
                    )}
                  </label>
                </div>

                {/* Row 2: Email and Mobile */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[#0e121b] dark:text-gray-100 text-sm font-medium">
                      Email Address (Gmail only)
                    </span>
                    <div className="relative group">
                      <LuMail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5 group-focus-within:text-blue-600 transition-colors" />
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        className={`w-full h-12 rounded-xl border bg-[#f8f9fc] dark:bg-gray-800 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-[#94a3b8] dark:placeholder:text-gray-500 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/10 ${
                          isEmailVerified
                            ? "border-green-400"
                            : errors.email
                            ? "border-red-300"
                            : "border-[#d0d7e7] dark:border-gray-700"
                        }`}
                        placeholder="john@gmail.com"
                      />
                      {isEmailVerified && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-green-600 text-xs font-medium flex items-center gap-1">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          Verified
                        </div>
                      )}
                    </div>
                    {errors.email && (
                      <p className="text-xs text-red-500 font-medium mt-1">
                        {errors.email}
                      </p>
                    )}
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-[#0e121b] dark:text-gray-100 text-sm font-medium">
                      Mobile Number
                    </span>
                    <div className="relative group">
                      <LuPhone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5 group-focus-within:text-blue-600 transition-colors" />
                      <input
                        type="tel"
                        id="mobileNumber"
                        name="mobileNumber"
                        value={formData.mobileNumber}
                        onChange={handleInputChange}
                        className={`w-full h-12 rounded-xl border bg-[#f8f9fc] dark:bg-gray-800 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-[#94a3b8] dark:placeholder:text-gray-500 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/10 ${
                          errors.mobileNumber
                            ? "border-red-300"
                            : "border-[#d0d7e7] dark:border-gray-700"
                        }`}
                        placeholder="9876543210"
                      />
                    </div>
                    {errors.mobileNumber && (
                      <p className="text-xs text-red-500 font-medium mt-1">
                        {errors.mobileNumber}
                      </p>
                    )}
                  </label>
                </div>

                {/* Row 3: Specialization and Class */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[#0e121b] dark:text-gray-100 text-sm font-medium">
                      Exam
                    </span>
                    <div className="relative group">
                      <LuSchool className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5 group-focus-within:text-blue-600 transition-colors z-10" />
                      <select
                        id="specialization"
                        name="specialization"
                        value={formData.specialization}
                        onChange={handleInputChange}
                        className={`w-full h-12 rounded-xl border bg-[#f8f9fc] dark:bg-gray-800 pl-10 pr-10 text-sm outline-none transition-all text-[#0e121b] dark:text-gray-100 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/10 appearance-none cursor-pointer ${
                          errors.specialization
                            ? "border-red-300"
                            : "border-[#d0d7e7] dark:border-gray-700"
                        }`}
                      >
                        <option value="" disabled>
                          Select Exam
                        </option>
                        {SPECIALIZATION_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>
                    {errors.specialization && (
                      <p className="text-xs text-red-500 font-medium mt-1">
                        {errors.specialization}
                      </p>
                    )}
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-[#0e121b] dark:text-gray-100 text-sm font-medium">
                      Class/Grade
                    </span>
                    <div className="relative group">
                      <LuGraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5 group-focus-within:text-blue-600 transition-colors z-10" />
                      <select
                        id="classLevel"
                        name="classLevel"
                        value={formData.classLevel}
                        onChange={handleInputChange}
                        className={`w-full h-12 rounded-xl border bg-[#f8f9fc] dark:bg-gray-800 pl-10 pr-10 text-sm outline-none transition-all text-[#0e121b] dark:text-gray-100 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/10 appearance-none cursor-pointer ${
                          errors.classLevel
                            ? "border-red-300"
                            : "border-[#d0d7e7] dark:border-gray-700"
                        }`}
                      >
                        <option value="" disabled>
                          Select Class
                        </option>
                        {CLASS_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    {errors.classLevel && (
                      <p className="text-xs text-red-500 font-medium mt-1">
                        {errors.classLevel}
                      </p>
                    )}
                  </label>
                </div>

                {/* Row 4: Passwords */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[#0e121b] dark:text-gray-100 text-sm font-medium">
                      Password
                    </span>
                    <div className="relative group">
                      <LuLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5 group-focus-within:text-blue-600 transition-colors" />
                      <input
                        type={showPassword ? "text" : "password"}
                        id="password"
                        name="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        className={`w-full h-12 rounded-xl border bg-[#f8f9fc] dark:bg-gray-800 pl-10 pr-10 text-sm outline-none transition-all placeholder:text-[#94a3b8] dark:placeholder:text-gray-500 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/10 ${
                          errors.password
                            ? "border-red-300"
                            : "border-[#d0d7e7] dark:border-gray-700"
                        }`}
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-300 focus:outline-none"
                        onClick={() => setShowPassword(!showPassword)}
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
                        id="confirmPassword"
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        className={`w-full h-12 rounded-xl border bg-[#f8f9fc] dark:bg-gray-800 pl-10 pr-10 text-sm outline-none transition-all placeholder:text-[#94a3b8] dark:placeholder:text-gray-500 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/10 ${
                          errors.confirmPassword
                            ? "border-red-300"
                            : "border-[#d0d7e7] dark:border-gray-700"
                        }`}
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-300 focus:outline-none"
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

                {/* Submit Error */}
                {errors.submit && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <div className="text-red-600">⚠️</div>
                      <div>
                        <p className="text-sm font-medium text-red-800">
                          Registration Failed
                        </p>
                        <p className="text-sm text-red-600 mt-1">
                          {errors.submit}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Submit Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isLoading || successMessage}
                    className="group relative w-full h-13 flex justify-center items-center rounded-xl bg-blue-600 text-white text-base font-semibold shadow-md shadow-blue-500/20 transition-all hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 focus:ring-4 focus:ring-blue-600/30 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <LuLoaderCircle className="animate-spin w-5 h-5" />
                        <span>Creating Account...</span>
                      </div>
                    ) : successMessage ? (
                      <div className="flex items-center gap-2">
                        <LuCircleCheck className="w-5 h-5" />
                        <span>Account Created!</span>
                      </div>
                    ) : (
                      <>
                        <span className="group-hover:-translate-x-1 transition-transform">
                          Start Learning
                        </span>
                        <LuGraduationCap className="absolute right-6 opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0 h-5 w-5" />
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Footer Link */}
              <div className="mt-6 text-center">
                <p className="text-sm text-[#4d6599] dark:text-gray-400">
                  Already have an account?{" "}
                  <Link
                    href="/login"
                    className="font-medium text-blue-600 hover:text-blue-700 hover:underline underline-offset-4 transition-colors"
                  >
                    Sign in
                  </Link>
                </p>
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
          userType="student"
          onVerified={handleEmailVerificationSuccess}
          isPreSignup={true}
          skipInitialRequest={true}
          initialCooldown={otpModalCooldown}
        />
      </div>
    </>
  );
};

export default StudentSignup;
