"use client";
import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/context/AuthContext";
import { getYouTubeEmbedUrl, getVimeoEmbedUrl, pickImageUrl } from "@/lib/media";
import { formatDate } from "@/utils/dateFormatter";
import { useRouter } from "next/navigation";
import ClassCard from "./ClassCard";
import { getTestSeriesByCourse } from "@/components/server/test-series.route";
import {
  FaArrowLeft,
  FaPlay,
  FaStar,
  FaStarHalfAlt,
  FaRegStar,
  FaChevronRight,
  FaWhatsapp,
  FaBolt,
  FaShoppingCart,
  FaRupeeSign,
  FaCalendarAlt,
  FaUsers,
  FaBookOpen,
  FaVideo,
  FaFileAlt,
  FaQuestionCircle,
  FaCheckCircle,
  FaUserEdit,
  FaUserCircle,
  FaClock,
  FaChair,
  FaGraduationCap,
} from "react-icons/fa";
import { getCourseById } from "../server/course.routes";
import { getEducatorProfile } from "../server/educators.routes";
import CourseLoader from "../others/courseLoader";
import EnrollButton from "../Common/EnrollButton";
import ShareButton from "@/components/Common/ShareButton";
import VimeoPlayer from "@/components/Common/VimeoPlayer";
import { createItemReview } from "../server/reviews.routes";
import CourseTypeBadge from "@/components/Courses/CourseTypeBadge";
import FreeDemoBanner from "@/components/DemoRequest/FreeDemoBanner";
import { COURSE_TYPE_LABELS, normalizeCourseType } from "@/lib/course-type";

const EMPTY_ARRAY = [];

const CourseDetails = ({ id }) => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");
  const [isEnrolled, setIsEnrolled] = useState(false);

  const getIntroEmbedUrl = (url) => getYouTubeEmbedUrl(url) ?? getVimeoEmbedUrl(url);

  // ─── Auth ──────────────────────────────────────────────────────────────────
  const { studentId } = useAuth();

  // ─── Course query ───────────────────────────────────────────────────────────
  const {
    data: course = null,
    isLoading: loading,
    error: courseError,
  } = useQuery({
    queryKey: queryKeys.courses.byId(id),
    queryFn: () => getCourseById(id),
    enabled: !!id,
  });
  const error = courseError?.message ?? null;

  // ─── Educator query (depends on course) ────────────────────────────────────
  const rawEducatorId = course?.educatorID;
  const educatorId =
    rawEducatorId && typeof rawEducatorId === "object"
      ? rawEducatorId._id
      : rawEducatorId ?? null;

  const { data: educator = null } = useQuery({
    queryKey: queryKeys.educators.byId(educatorId ?? ""),
    queryFn: async () => {
      const res = await getEducatorProfile(educatorId);
      return res?.data?.educator || res?.educator || res;
    },
    enabled: !!educatorId,
  });

  // ─── Test series query (depends on course) ─────────────────────────────────
  const courseId = course?._id || course?.id || id;
  const initialTestSeries = Array.isArray(course?.testSeries)
    ? course.testSeries
    : [];

  const { data: courseTests = EMPTY_ARRAY, isLoading: testsLoading } = useQuery({
    queryKey: queryKeys.testSeries.byCourse(courseId),
    queryFn: async () => {
      const res = await getTestSeriesByCourse(courseId);
      const list = res?.testSeries || res?.data?.testSeries || res || [];
      return Array.isArray(list) ? list : [];
    },
    enabled: !!courseId && (!!course || /^[0-9a-fA-F]{24}$/.test(String(courseId))) && initialTestSeries.length === 0,
    initialData: initialTestSeries.length > 0 ? initialTestSeries : undefined,
  });
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewStatus, setReviewStatus] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [showReviewSuccess, setShowReviewSuccess] = useState(false);
  const [playIntro, setPlayIntro] = useState(false);


  const hasTestSeries = useMemo(
    () => Array.isArray(courseTests) && courseTests.length > 0,
    [courseTests]
  );


  useEffect(() => {
    if (!course || !studentId) {
      setIsEnrolled(false);
      return;
    }

    const matchesId = (val) => {
      if (!val) return false;
      const v = val.studentId || val._id || val.id || val;
      return v?.toString() === studentId?.toString();
    };

    const enrolledInCourse =
      (Array.isArray(course.enrolledStudents) &&
        course.enrolledStudents.some(matchesId)) ||
      (Array.isArray(course.purchase) && course.purchase.some(matchesId));

    setIsEnrolled(Boolean(enrolledInCourse));
  }, [course, studentId]);

  useEffect(() => {
    if (activeTab === "tests" && !hasTestSeries) {
      setActiveTab("overview");
    }
  }, [activeTab, hasTestSeries]);

  if (loading) {
    return <CourseLoader />;
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto p-4">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
          <p className="text-red-600 font-medium">{error}</p>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="max-w-7xl mx-auto p-4">
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-6 text-center">
          <p className="text-gray-500">Course not found.</p>
        </div>
      </div>
    );
  }

  const handleCourseReviewSubmit = async (event) => {
    event.preventDefault();
    if (!isEnrolled) {
      setReviewStatus("Only enrolled students can submit a review.");
      return;
    }
    if (!studentId) {
      setReviewStatus("Please sign in to submit your review.");
      return;
    }

    try {
      setIsSubmittingReview(true);
      setReviewStatus("");
      await createItemReview({
        studentId,
        itemId: course._id || course.id,
        itemType: "course",
        rating: Number(reviewRating),
        reviewText,
      });
      setReviewStatus("Review submitted successfully.");
      setReviewText("");
      setShowReviewSuccess(true);
    } catch (submitError) {
      const message =
        submitError?.response?.data?.message ||
        submitError?.message ||
        "Failed to submit review. Please try again.";
      setReviewStatus(message);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleCourseStarClick = (index, event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const isLeftHalf = event.clientX - rect.left <= rect.width / 2;
    const nextRating = index + (isLeftHalf ? 0.5 : 1);
    setReviewRating(nextRating);
  };

  const handleOpenCoursePanel = () => {
    const targetId = course?._id || course?.id || id;
    const query = targetId ? `?courseId=${targetId}` : "";
    router.push(`/course-panel${query}`);
  };

  const courseTypeKey = normalizeCourseType(course?.courseType);
  const isOneToOne = courseTypeKey === "one-to-one";
  const isOneToAll = courseTypeKey === "one-to-all";
  const courseTypeLabel = courseTypeKey ? COURSE_TYPE_LABELS[courseTypeKey] : null;

  const resolveEducator = () => {
    const candidates = [course?.educatorID, course?.educatorId, course?.educator];
    for (const cand of candidates) {
      if (!cand) continue;
      if (typeof cand === "string") {
        return { id: cand.trim(), name: course?.educatorName || "Instructor" };
      }
      if (typeof cand === "object") {
        const nestedId = cand._id || cand.id;
        const fullName =
          cand.fullName ||
          [cand.firstName, cand.lastName].filter(Boolean).join(" ").trim() ||
          cand.username || cand.name;
        return { id: nestedId || null, name: fullName || "Instructor" };
      }
    }
    return { id: null, name: "Instructor" };
  };

  const { id: resolvedEducatorId, name: educatorName } = resolveEducator();

  const enrolledCount = course.enrolledStudents?.length || 0;
  const maxStudents = course.maxStudents || 0;
  const enrollPct = maxStudents ? Math.min(100, Math.round((enrolledCount / maxStudents) * 100)) : 0;

  const heroImage =
    pickImageUrl(course.image) || pickImageUrl(course.courseThumbnail) || "/images/placeholders/card-16x9.svg";


  const ratingValue = Number(course.rating || course.averageRating || 0);
  const ratingCount = course.reviewsCount || course.totalReviews || (Array.isArray(course.reviews) ? course.reviews.length : 0);

  const renderStar = (index) => {
    const fillState = reviewRating - index;
    if (fillState >= 1) return <FaStar className="h-6 w-6 text-yellow-400" />;
    if (fillState >= 0.5) return <FaStarHalfAlt className="h-6 w-6 text-yellow-400" />;
    return <FaRegStar className="h-6 w-6 text-gray-300" />;
  };

  return (
    <div className="bg-[#f7f9fb] dark:bg-gray-950 min-h-screen text-[#191c1e] dark:text-gray-100">
      {showReviewSuccess && (
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl max-w-md w-full p-6 text-center">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Thanks for your review!</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Your rating has been recorded and will appear on the educator profile.
            </p>
            <button
              type="button"
              onClick={() => setShowReviewSuccess(false)}
              className="inline-flex w-full justify-center rounded-xl bg-[#0050cb] dark:bg-indigo-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#003fa4] dark:hover:bg-indigo-600"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Mobile / Small-screen Top App Bar */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white/70 dark:bg-gray-900/70 backdrop-blur-xl flex items-center justify-between px-4 h-16">
        <button
          onClick={() => router.back()}
          className="text-blue-700 active:scale-95 transition-transform duration-200 p-2"
          aria-label="Go back"
        >
          <FaArrowLeft className="text-xl" />
        </button>
        <h1 className="font-semibold tracking-tight text-slate-900 dark:text-gray-100">Course Details</h1>
        <ShareButton
          title={course?.title || "Course"}
          text={`Explore the course "${course?.title || ''}" on Facultypedia.`}
          useCurrentUrl
          variant="ghost"
          size="sm"
          className="text-blue-700 p-2!"
        />
      </header>

      <main className="pt-20 pb-36 px-3 space-y-5 max-w-7xl mx-auto sm:px-4 sm:space-y-6 lg:pt-8 lg:pb-10 lg:px-8 lg:space-y-8">
        {/* Desktop top bar */}
        <div className="hidden lg:flex items-center justify-between">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-[#0050cb] dark:text-indigo-400 font-semibold hover:underline"
          >
            <FaArrowLeft />
            <span>Back</span>
          </button>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-gray-100">Course Details</h1>
          <ShareButton
            title={course?.title || "Course"}
            text={`Explore the course "${course?.title || ''}" on Facultypedia.`}
            useCurrentUrl
            size="sm"
          />
        </div>

        {/* Desktop grid wrapper */}
        <div className="lg:grid lg:grid-cols-3 lg:gap-8 space-y-5 sm:space-y-6 lg:space-y-0">
          {/* Left / main column */}
          <div className="lg:col-span-2 space-y-5 sm:space-y-6 lg:space-y-8">
            {/* Hero Section */}
            <section>
              <div className="relative overflow-hidden rounded-2xl aspect-video shadow-xl group">
                <Image
                  src={heroImage}
                  alt={course.title || "Course"}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-cover transform transition-transform duration-700 group-hover:scale-105"
                />
                {/* Overlay — hidden entirely on mobile, shown sm+ */}
                <div className="hidden sm:flex absolute inset-0 bg-linear-to-t from-slate-900/90 via-slate-900/40 to-transparent flex-col justify-end p-5 lg:p-6">
                  <div className="flex flex-wrap gap-1.5 mb-2 sm:mb-3">
                    {course.specialization?.map((spec, idx) => (
                      <span
                        key={`spec-${idx}`}
                        className="bg-[#0066ff] text-white text-[9px] sm:text-[10px] font-bold px-2 sm:px-3 py-0.5 sm:py-1 rounded-full uppercase tracking-wider"
                      >
                        {spec}
                      </span>
                    ))}
                    {course.class?.map((cls, idx) => (
                      <span
                        key={`cls-${idx}`}
                        className="bg-[#6bff8f] text-[#007432] text-[9px] sm:text-[10px] font-bold px-2 sm:px-3 py-0.5 sm:py-1 rounded-full uppercase tracking-wider"
                      >
                        {cls}
                      </span>
                    ))}
                    {courseTypeLabel && (
                      <span
                        className={`${
                          isOneToOne ? "bg-purple-600" : "bg-emerald-600"
                        } text-white text-[9px] sm:text-[10px] font-bold px-2 sm:px-3 py-0.5 sm:py-1 rounded-full uppercase tracking-wider`}
                      >
                        {courseTypeLabel}
                      </span>
                    )}
                  </div>
                  <h2 className="text-white font-bold leading-tight sm:text-xl lg:text-3xl xl:text-4xl line-clamp-3">
                    {course.title}
                  </h2>
                  {course.description && (
                    <p className="hidden lg:block text-white/80 text-sm mt-2 line-clamp-2 max-w-3xl">
                      {course.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Mobile-only: title + short description below the banner image */}
              <div className="sm:hidden mt-3 space-y-1.5 px-0.5">
                <h2 className="text-[#191c1e] dark:text-gray-100 font-bold text-lg leading-snug">
                  {course.title}
                </h2>
                {course.description && (
                  <p className="text-xs text-[#424656] dark:text-gray-400 leading-relaxed line-clamp-3">
                    {course.description}
                  </p>
                )}
              </div>

              {/* Badges row — mobile only, shown cleanly below the image */}
              <div className="flex sm:hidden flex-wrap gap-1.5 mt-2.5 px-0.5">
                {course.specialization?.map((spec, idx) => (
                  <span
                    key={`spec-m-${idx}`}
                    className="bg-[#0066ff] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wide"
                  >
                    {spec}
                  </span>
                ))}
                {course.class?.map((cls, idx) => (
                  <span
                    key={`cls-m-${idx}`}
                    className="bg-[#6bff8f] text-[#007432] text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wide"
                  >
                    {cls}
                  </span>
                ))}
                <CourseTypeBadge courseType={course.courseType} className="py-0.5! text-[10px]!" />
              </div>
            </section>

            {/* Price / Enrollment */}
            <section className="flex items-center justify-between bg-white dark:bg-gray-800 p-4 sm:p-5 rounded-2xl shadow-sm gap-3">
              <div className="min-w-0">
                <p className="text-[#424656] dark:text-gray-400 text-[11px] sm:text-xs font-semibold mb-0.5">Total Fee</p>
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[#0050cb] dark:text-indigo-400 leading-none">
                    ₹{course.fees?.toLocaleString() || "0"}
                  </span>
                  {course.discount > 0 && (
                    <span className="text-[#424656] dark:text-gray-400 line-through text-xs sm:text-sm">
                      ₹{Math.round((course.fees || 0) / (1 - course.discount / 100)).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
              <div className="text-right shrink-0">
                {isOneToAll && (
                  <>
                    <div className="w-24 sm:w-32 h-1.5 sm:h-2 bg-[#eceef0] dark:bg-gray-700 rounded-full mb-1.5 sm:mb-2 overflow-hidden">
                      <div
                        className="h-full bg-[#006e2f] dark:bg-green-500"
                        style={{ width: `${enrollPct}%` }}
                      />
                    </div>
                    <p className="text-[11px] sm:text-xs font-medium text-[#006e2f] dark:text-green-400">
                      {enrolledCount}/{maxStudents || 0} enrolled
                    </p>
                  </>
                )}
                {!isOneToAll && (
                  <p className="text-[11px] sm:text-xs font-medium text-[#006e2f] dark:text-green-400">
                    {enrolledCount} enrolled
                  </p>
                )}
              </div>
            </section>

            {/* Quick Info Bento */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
              <div className="bg-[#f2f4f6] dark:bg-gray-800 p-3 sm:p-4 rounded-xl flex flex-col gap-2 sm:gap-3">
                <FaRupeeSign className="text-[#0050cb] dark:text-indigo-400 text-base sm:text-xl" />
                <div>
                  <p className="text-[9px] sm:text-[10px] uppercase font-bold text-[#424656] dark:text-gray-400 tracking-wider mb-0.5">Course Fee</p>
                  <p className="font-bold text-xs sm:text-sm leading-snug">₹{course.fees?.toLocaleString() || 0} One-time</p>
                </div>
              </div>
              <div className="bg-[#f2f4f6] dark:bg-gray-800 p-3 sm:p-4 rounded-xl flex flex-col gap-2 sm:gap-3">
                <FaCalendarAlt className="text-[#954000] text-base sm:text-xl" />
                <div>
                  <p className="text-[9px] sm:text-[10px] uppercase font-bold text-[#424656] dark:text-gray-400 tracking-wider mb-0.5">Timeline</p>
                  <p className="font-bold text-xs sm:text-sm leading-snug line-clamp-2">
                    {course.courseDuration ||
                      (isOneToOne || !course.startDate
                        ? "Flexible schedule"
                        : `${formatDate(course.startDate)} – ${formatDate(course.endDate)}`)}
                  </p>
                </div>
              </div>
              <div className="bg-[#f2f4f6] dark:bg-gray-800 p-3 sm:p-4 rounded-xl flex flex-col gap-2 sm:gap-3">
                <FaUsers className="text-[#006e2f] text-base sm:text-xl" />
                <div>
                  <p className="text-[9px] sm:text-[10px] uppercase font-bold text-[#424656] dark:text-gray-400 tracking-wider mb-0.5">Enrollment</p>
                  <p className="font-bold text-xs sm:text-sm leading-snug">{isOneToAll ? `${enrolledCount}/${maxStudents}` : "Open Now"}</p>
                </div>
              </div>
              <div className="bg-[#f2f4f6] dark:bg-gray-800 p-3 sm:p-4 rounded-xl flex flex-col gap-2 sm:gap-3">
                <FaBookOpen className="text-[#0050cb] dark:text-indigo-400 text-base sm:text-xl" />
                <div>
                  <p className="text-[9px] sm:text-[10px] uppercase font-bold text-[#424656] dark:text-gray-400 tracking-wider mb-0.5">Subject</p>
                  <p className="font-bold text-xs sm:text-sm leading-snug line-clamp-2">
                    {Array.isArray(course.subject) ? course.subject.join(", ") : course.subject || "N/A"}
                  </p>
                </div>
              </div>
            </section>

            {/* Ask for Free Demo */}
            {!isEnrolled && resolvedEducatorId && (
              <FreeDemoBanner
                context={{
                  educatorId: resolvedEducatorId,
                  educatorName,
                  courseId: course._id || course.id,
                  courseName: course.title,
                  examCategories: Array.isArray(course.specialization)
                    ? course.specialization
                    : course.specialization
                    ? [course.specialization]
                    : [],
                  defaultCourseType: isOneToOne ? "one-to-one" : isOneToAll ? "one-to-all" : null,
                }}
              />
            )}

            {/* Sticky Tabs */}
            <nav className="flex gap-4 sm:gap-6 overflow-x-auto hide-scrollbar border-b border-[#c2c6d8]/30 dark:border-gray-700/30 sticky top-16 lg:top-0 bg-[#f7f9fb]/80 dark:bg-gray-950/80 backdrop-blur-md z-40 py-2 -mx-3 px-3 sm:-mx-4 sm:px-4 lg:mx-0 lg:px-0">
              {[
                { key: "overview", label: "Overview" },
                { key: "features", label: "Features" },
                { key: "prerequisites", label: "Prerequisites" },
                { key: "reviews", label: "Reviews" },
                ...(hasTestSeries ? [{ key: "tests", label: `Tests (${courseTests.length})` }] : []),
                ...(course?.liveClass?.length > 0 ? [{ key: "classes", label: "Classes" }] : []),
              ].map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`${
                    activeTab === key
                      ? "text-[#0050cb] dark:text-indigo-400 font-bold border-b-2 border-[#0050cb] dark:border-indigo-400"
                      : "text-[#424656] dark:text-gray-400 font-medium"
                  } text-xs sm:text-sm whitespace-nowrap pb-2 shrink-0`}
                >
                  {label}
                </button>
              ))}
            </nav>

            {/* Tab content */}
            {activeTab === "overview" && (
              <>
                {/* Course Introduction Video */}
                {course.introVideo && (
                  <section className="space-y-3 sm:space-y-4">
                    <h3 className="text-base sm:text-lg font-bold">Course Introduction</h3>
                    {getVimeoEmbedUrl(course.introVideo) ? (
                      <VimeoPlayer
                        url={course.introVideo}
                        poster={heroImage}
                        title="Course Introduction"
                        className="rounded-2xl shadow-lg"
                      />
                    ) : (
                      <div className="relative rounded-2xl overflow-hidden aspect-video shadow-lg group cursor-pointer bg-black">
                        {playIntro ? (
                          <iframe
                            src={getIntroEmbedUrl(course.introVideo)}
                            title="Course Introduction"
                            className="w-full h-full"
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            referrerPolicy="strict-origin-when-cross-origin"
                            allowFullScreen
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPlayIntro(true)}
                            className="absolute inset-0 w-full h-full"
                          >
                            <img
                              alt="Course intro"
                              className="w-full h-full object-cover"
                              src={heroImage}
                            />
                            <div className="absolute inset-0 bg-slate-900/30 flex items-center justify-center">
                              <div className="bg-white/90 p-5 rounded-full shadow-2xl active:scale-90 transition-transform">
                                <FaPlay className="text-[#0050cb] dark:text-indigo-400 text-3xl ml-1" />
                              </div>
                            </div>
                          </button>
                        )}
                      </div>
                    )}
                  </section>
                )}

                {/* Demo Video */}
                {course.videos && course.videos.length > 0 && course.videos[0]?.links?.[0] && (
                  <section className="space-y-3 sm:space-y-4">
                    <h3 className="text-base sm:text-lg font-bold">Demo Video</h3>
                    <div className="relative rounded-2xl overflow-hidden aspect-video shadow-lg bg-black">
                      <iframe
                        src={getYouTubeEmbedUrl(course.videos[0].links[0])}
                        title={course.videos[0].title || "Course Demo"}
                        className="w-full h-full"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      />
                    </div>
                  </section>
                )}

                {course.description && (
                  <section className="bg-white dark:bg-gray-800 rounded-2xl p-4 sm:p-6 shadow-sm space-y-2 sm:space-y-3">
                    <h3 className="text-base sm:text-lg font-bold">About this course</h3>
                    <p className="text-xs sm:text-sm text-[#424656] dark:text-gray-400 leading-relaxed whitespace-pre-line">
                      {course.description}
                    </p>
                  </section>
                )}
              </>
            )}

            {activeTab === "features" && (
              <section className="bg-white dark:bg-gray-800 rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-6 shadow-sm">
                <h3 className="text-base sm:text-lg font-bold">Core Features</h3>
                {course.courseObjectives && course.courseObjectives.length > 0 ? (
                  <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
                    {course.courseObjectives.map((objective, index) => {
                      const palette = [
                        { bg: "bg-[#006e2f]/10", color: "text-[#006e2f]", Icon: FaVideo },
                        { bg: "bg-[#0050cb]/10", color: "text-[#0050cb]", Icon: FaFileAlt },
                        { bg: "bg-[#954000]/10", color: "text-[#954000]", Icon: FaQuestionCircle },
                      ];
                      const p = palette[index % palette.length];
                      const Icon = p.Icon;
                      return (
                        <div key={index} className="flex items-start gap-3 sm:gap-4">
                          <div className={`${p.bg} p-2.5 sm:p-3 rounded-lg shrink-0`}>
                            <Icon className={`${p.color} text-sm sm:text-base`} />
                          </div>
                          <div>
                            <p className="font-bold text-xs sm:text-sm leading-snug">{objective}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm text-[#424656] dark:text-gray-400">No features listed yet.</p>
                )}
              </section>
            )}

            {activeTab === "prerequisites" && (
              <section className="space-y-3 sm:space-y-4">
                <h3 className="text-base sm:text-lg font-bold">Prerequisites</h3>
                {course.prerequisites && course.prerequisites.length > 0 ? (
                  <div className="space-y-2.5 sm:space-y-3">
                    {course.prerequisites.map((prerequisite, index) => (
                      <div
                        key={index}
                        className="bg-[#bc5200]/5 dark:bg-orange-900/10 border-l-4 border-[#954000] p-3 sm:p-4 rounded-r-2xl"
                      >
                        <div className="flex items-start gap-2.5 sm:gap-3">
                          <FaCheckCircle className="text-[#954000] mt-0.5 shrink-0" />
                          <p className="text-xs sm:text-sm font-medium text-[#783200] dark:text-orange-300 leading-snug">
                            {prerequisite}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 sm:p-6 text-xs sm:text-sm text-[#424656] dark:text-gray-400">
                    No specific prerequisites for this course.
                  </div>
                )}
              </section>
            )}

            {activeTab === "reviews" && (
              <section className="space-y-3 sm:space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base sm:text-lg font-bold">Reviews</h3>
                  <div className="flex items-center gap-1 bg-[#006e2f]/10 dark:bg-green-900/20 px-2.5 sm:px-3 py-1 rounded-full shrink-0">
                    <FaStar className="text-[#006e2f] dark:text-green-400 text-[10px] sm:text-xs" />
                    <span className="text-xs sm:text-sm font-bold text-[#006e2f] dark:text-green-400">
                      {ratingValue ? ratingValue.toFixed(1) : "—"} ({ratingCount})
                    </span>
                  </div>
                </div>

                <form
                  className="bg-white dark:bg-gray-800 rounded-2xl p-4 sm:p-6 shadow-sm space-y-3 sm:space-y-4"
                  onSubmit={handleCourseReviewSubmit}
                >
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#c2c6d8] dark:bg-gray-600 flex items-center justify-center shrink-0">
                      <FaUserCircle className="text-white text-lg sm:text-xl" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-bold">Write a public review</p>
                      <p className="text-[11px] sm:text-xs text-[#424656] dark:text-gray-400">
                        Reviews are limited to enrolled students.
                      </p>
                    </div>
                    <FaUserEdit className="text-[#424656] dark:text-gray-400 shrink-0" />
                  </div>

                  <div className="flex items-center gap-0.5 sm:gap-1">
                    {[0, 1, 2, 3, 4].map((index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={(event) => handleCourseStarClick(index, event)}
                        disabled={!isEnrolled || isSubmittingReview}
                        className="p-0.5 sm:p-1 disabled:cursor-not-allowed"
                        aria-label={`Set course rating to ${index + 1}`}
                      >
                        {renderStar(index)}
                      </button>
                    ))}
                    <span className="ml-1 sm:ml-2 text-xs sm:text-sm text-[#424656] dark:text-gray-400">{reviewRating.toFixed(1)}</span>
                  </div>

                  <textarea
                    value={reviewText}
                    onChange={(event) => setReviewText(event.target.value)}
                    rows={4}
                    className="w-full rounded-xl border border-[#c2c6d8] dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-gray-100 px-3 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm outline-none focus:border-[#0050cb] dark:focus:border-indigo-400"
                    placeholder="Share what you liked and what could improve."
                    disabled={!isEnrolled || isSubmittingReview}
                    required
                  />

                  {reviewStatus && (
                    <p className="text-xs sm:text-sm text-[#424656] dark:text-gray-400">{reviewStatus}</p>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
                    <button
                      type="submit"
                      className={`inline-flex items-center justify-center rounded-xl px-5 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-white shadow-sm ${
                        isEnrolled ? "bg-[#0050cb] dark:bg-indigo-500 hover:bg-[#003fa4] dark:hover:bg-indigo-600" : "bg-gray-400 cursor-not-allowed"
                      }`}
                      disabled={!isEnrolled || isSubmittingReview}
                    >
                      {isSubmittingReview ? "Submitting..." : "Submit Review"}
                    </button>
                    {!isEnrolled && (
                      <p className="inline-flex items-center rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-[11px] sm:text-xs font-medium text-amber-800">
                        Enroll to submit a review.
                      </p>
                    )}
                  </div>
                </form>
              </section>
            )}

            {activeTab === "classes" && (
              <section className="space-y-3 sm:space-y-4">
                <h3 className="text-base sm:text-lg font-bold">Live Classes</h3>
                {course.liveClass && course.liveClass.length > 0 ? (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                    {course.liveClass.map((classItem, index) => (
                      <ClassCard key={classItem._id || index} classData={classItem} />
                    ))}
                  </div>
                ) : (
                  <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 sm:p-6 text-center text-xs sm:text-sm text-[#424656] dark:text-gray-400">
                    No live classes scheduled yet.
                  </div>
                )}
              </section>
            )}

            {activeTab === "tests" && (
              <section className="space-y-3 sm:space-y-4">
                <h3 className="text-base sm:text-lg font-bold">Test Series</h3>
                {testsLoading && (
                  <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 sm:p-6 text-center text-xs sm:text-sm text-[#424656] dark:text-gray-400">
                    Loading test series...
                  </div>
                )}
                {!testsLoading && !hasTestSeries && (
                  <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 sm:p-6 text-center text-xs sm:text-sm text-[#424656] dark:text-gray-400">
                    No test series assigned to this course yet.
                  </div>
                )}
                {hasTestSeries && (
                  <div className="space-y-2.5 sm:space-y-3">
                    {courseTests.map((test, index) => {
                      const questionCount =
                        test.totalQuestions ||
                        test.noOfQuestions ||
                        test.numberOfQuestions ||
                        (Array.isArray(test.questions) ? test.questions.length : null);
                      return (
                        <div
                          key={test._id || test.id || index}
                          className="bg-white dark:bg-gray-800 rounded-2xl p-3.5 sm:p-4 shadow-sm"
                        >
                          <div className="flex items-start justify-between gap-2 sm:gap-3">
                            <h4 className="text-sm sm:text-base font-bold line-clamp-2 leading-snug">
                              {test.title || "Untitled Test Series"}
                            </h4>
                            {questionCount != null && (
                              <span className="text-[11px] sm:text-xs font-semibold text-[#0050cb] dark:text-indigo-400 bg-[#0050cb]/10 dark:bg-indigo-400/10 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full whitespace-nowrap shrink-0">
                                {questionCount} Qs
                              </span>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-[#424656] dark:text-gray-400 line-clamp-3 mt-1.5 sm:mt-2 leading-snug">
                            {test.description || "No description provided."}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Instructor Card (always visible on overview) */}
            {activeTab === "overview" && (
              <section className="space-y-3 sm:space-y-4">
                <h3 className="text-base sm:text-lg font-bold">Primary Instructor</h3>
                <div className="bg-white dark:bg-gray-800 p-3.5 sm:p-4 rounded-2xl flex items-center gap-3 sm:gap-4 shadow-sm">
                  <img
                    alt={educatorName}
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover bg-[#c2c6d8] dark:bg-gray-600 shrink-0"
                    src={
                      educator?.profileImage ||
                      educator?.profilePicture ||
                      educator?.image ||
                      "/images/placeholders/avatar.svg"
                    }
                    onError={(e) => {
                      e.currentTarget.src = "/images/placeholders/avatar.svg";
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-sm sm:text-base truncate">{educatorName}</h4>
                    <p className="text-[11px] sm:text-xs text-[#424656] dark:text-gray-400 mb-0.5 sm:mb-1 leading-snug">
                      {(() => {
                        const t = educator?.title;
                        const q = educator?.qualification;
                        const pick = (v) =>
                          typeof v === "string"
                            ? v
                            : v && typeof v === "object"
                            ? v.title || v.name || ""
                            : "";
                        return pick(t) || pick(q) || "Faculty";
                      })()}
                      {educator?.yearsOfExperience ? ` • ${educator.yearsOfExperience}+ Yrs` : ""}
                    </p>
                    {educator?.averageRating != null && (
                      <div className="flex items-center gap-1">
                        <FaStar className="text-[#954000] text-[10px] sm:text-xs" />
                        <span className="text-[11px] sm:text-xs font-bold">
                          {Number(educator.averageRating).toFixed(1)}/5 Rating
                        </span>
                      </div>
                    )}
                  </div>
                  {resolvedEducatorId && (
                    <button
                      onClick={() => router.push(`/profile/educator/${educator?.slug || resolvedEducatorId}`)}
                      className="shrink-0 bg-[#0050cb]/5 dark:bg-indigo-400/10 p-2 rounded-full text-[#0050cb] dark:text-indigo-400"
                      aria-label="View instructor"
                    >
                      <FaChevronRight />
                    </button>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* Right column — desktop sticky sidebar */}
          <aside className="hidden lg:block lg:col-span-1">
            <div className="sticky top-6 space-y-4">
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
                <p className="text-[#424656] dark:text-gray-400 text-xs font-semibold mb-1">Total Fee</p>
                <div className="flex items-baseline gap-2 mb-4">
                  <span className="text-3xl font-extrabold text-[#0050cb] dark:text-indigo-400">
                    ₹{course.fees?.toLocaleString() || "0"}
                  </span>
                  {course.discount > 0 && (
                    <span className="text-xs font-medium text-[#006e2f] dark:text-green-400">
                      {course.discount}% off
                    </span>
                  )}
                </div>

                {isEnrolled ? (
                  <button
                    onClick={handleOpenCoursePanel}
                    className="w-full flex items-center justify-center gap-2 bg-linear-to-br from-blue-600 to-blue-500 text-white rounded-2xl h-14 shadow-lg font-bold text-sm tracking-wide active:scale-[0.98] transition-all"
                  >
                    <FaBolt />
                    Go to Course
                  </button>
                ) : (
                  <EnrollButton
                    type="course"
                    itemId={course._id || course.id}
                    price={course.fees}
                    className="w-full flex items-center justify-center gap-2 bg-linear-to-br from-blue-600 to-blue-500 text-white rounded-2xl h-14 shadow-lg font-bold text-sm tracking-wide active:scale-[0.98] transition-all"
                  />
                )}

                <div className="mt-5 pt-5 border-t border-[#c2c6d8]/30 dark:border-gray-700/30 space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[#424656] dark:text-gray-400">
                      <FaClock /> Duration
                    </span>
                    <span className="font-semibold">{course.courseDuration || "N/A"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[#424656] dark:text-gray-400">
                      <FaCalendarAlt /> Classes / Week
                    </span>
                    <span className="font-semibold">{course.classesPerWeek || "N/A"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[#424656] dark:text-gray-400">
                      <FaClock /> Per Class
                    </span>
                    <span className="font-semibold">
                      {course.classDuration ? `${course.classDuration} min` : "N/A"}
                    </span>
                  </div>
                  {course.classTiming && (
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-[#424656] dark:text-gray-400">
                        <FaClock /> Timing
                      </span>
                      <span className="font-semibold">{course.classTiming}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[#424656] dark:text-gray-400">
                      <FaChair /> Enrolled
                    </span>
                    <span className="font-semibold">{enrolledCount}</span>
                  </div>
                  {course.certificateAvailable && (
                    <div className="flex items-center gap-2 text-xs text-[#424656] dark:text-gray-400 pt-2 border-t border-[#c2c6d8]/30 dark:border-gray-700/30">
                      <FaGraduationCap /> Certificate on completion
                    </div>
                  )}
                </div>
              </div>

              {!isEnrolled && educator?.whatsappNumber && (
                <div className="bg-linear-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-2xl border border-green-200 dark:border-green-800 p-5">
                  <p className="text-sm text-[#424656] dark:text-gray-400 mb-3 text-center">
                    Worried about buying a course?
                  </p>
                  <a
                    href={`https://wa.me/${educator.whatsappNumber.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 bg-green-600 text-white py-3 px-6 rounded-xl font-semibold hover:bg-green-700 transition-colors"
                  >
                    <FaWhatsapp className="w-5 h-5" />
                    Talk to Educator
                  </a>
                </div>
              )}
            </div>
          </aside>
        </div>

        {/* Mobile WhatsApp CTA */}
        {!isEnrolled && educator?.whatsappNumber && (
          <section className="lg:hidden bg-linear-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-2xl border border-green-200 dark:border-green-800 p-5">
            <p className="text-sm text-[#424656] mb-3 text-center">
              Worried about buying a course?
            </p>
            <a
              href={`https://wa.me/${educator.whatsappNumber.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 bg-green-600 text-white py-3 px-6 rounded-xl font-semibold"
            >
              <FaWhatsapp className="w-5 h-5" />
              Talk to Educator
            </a>
          </section>
        )}
      </main>

      {/* Mobile Sticky Bottom Bar */}
      <footer className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl rounded-t-3xl shadow-[0_-12px_40px_rgba(0,80,203,0.06)] flex justify-between items-center px-3 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {isEnrolled ? (
          <button
            onClick={handleOpenCoursePanel}
            className="flex-1 flex items-center justify-center gap-2 bg-linear-to-br from-blue-600 to-blue-500 text-white rounded-2xl h-12 sm:h-14 mx-1.5 shadow-lg active:scale-[0.98] transition-all duration-150 font-bold text-sm"
          >
            <FaBolt className="shrink-0" />
            <span className="truncate">Go to Course</span>
          </button>
        ) : (
          <>
            {educator?.whatsappNumber ? (
              <a
                href={`https://wa.me/${educator.whatsappNumber.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 sm:gap-2 bg-slate-100 dark:bg-gray-800 text-slate-900 dark:text-gray-100 rounded-2xl h-12 sm:h-14 mx-1.5 font-bold text-xs sm:text-sm"
              >
                <FaWhatsapp className="shrink-0" />
                <span className="truncate">Contact</span>
              </a>
            ) : (
              <div className="flex-1 flex items-center justify-center gap-1.5 sm:gap-2 bg-slate-100 text-slate-900 rounded-2xl h-12 sm:h-14 mx-1.5 font-bold text-xs sm:text-sm">
                <FaShoppingCart className="shrink-0" />
                <span>Save</span>
              </div>
            )}
            <EnrollButton
              type="course"
              itemId={course._id || course.id}
              price={course.fees}
              className="flex-1 flex items-center justify-center gap-1.5 sm:gap-2 bg-linear-to-br from-blue-600 to-blue-500 text-white rounded-2xl h-12 sm:h-14 mx-1.5 shadow-lg active:scale-[0.98] transition-all duration-150 font-bold text-xs sm:text-sm"
            />
          </>
        )}
      </footer>

      <style jsx>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
};

export default CourseDetails;
