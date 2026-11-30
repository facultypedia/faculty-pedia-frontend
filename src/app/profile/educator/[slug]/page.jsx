"use client";
import { use, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { initAOS } from "@/lib/aos";
import ViewProfileLoader from "@/components/others/viewProfileLoader";

// Deferred — ViewProfile is 1900+ lines with heavy deps (Vimeo, framer-motion, etc.)
// Splitting it here keeps the educator profile initial bundle lean.
const ViewProfile = dynamic(
  () => import("@/components/Educator/ViewProfile"),
  { loading: () => <ViewProfileLoader /> }
);
import { getEducatorBySlug, getEducatorProfile } from "@/components/server/educators.routes";
import ShareButton from "@/components/Common/ShareButton";
import CourseCard from "@/components/Courses/CourseCard";
import { TestSeriesCard } from "@/components/Exams/IIT-JEE/TestSeriesCard";
import { getCoursesByEducator } from "@/components/server/course.routes";
import { getTestSeriesByEducator } from "@/components/server/test-series.route";
import { getWebinarsByEducator } from "@/components/server/webinars.routes";
import Link from "next/link";
import WebinarCard from "@/components/Webinars/WebinarCard";
import FreeDemoBanner from "@/components/DemoRequest/FreeDemoBanner";

const Page = ({ params }) => {
  const resolvedParams = use(params);

  useEffect(() => {
    initAOS();
  }, []);

  const [educatorData, setEducatorData] = useState(null);
  const [courses, setCourses] = useState([]);
  const [webinars, setWebinars] = useState([]);
  const [testSeries, setTestSeries] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [webinarsLoading, setWebinarsLoading] = useState(true);
  const [testSeriesLoading, setTestSeriesLoading] = useState(true);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!resolvedParams?.slug) {
      setError("No educator slug provided");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const fetchEducators = async () => {
      try {
        const isObjectId = /^[a-f\d]{24}$/i.test(resolvedParams.slug);
        const apiResponse = isObjectId
          ? await getEducatorProfile(resolvedParams.slug)
          : await getEducatorBySlug(resolvedParams.slug);

        // Backend returns: { success: true, data: { educator: {...} } }
        // getEducatorProfile returns response.data which gives us the full response object
        let educator = null;

        if (apiResponse?.data?.educator) {
          // Standard backend response: data.educator
          educator = apiResponse.data.educator;
        } else if (apiResponse?.educator) {
          // Direct access to educator
          educator = apiResponse.educator;
        } else if (apiResponse?._id) {
          // Sometimes the educator data is returned directly
          educator = apiResponse;
        } else {
          console.error("✗ Could not extract educator from response");
          throw new Error("Educator data not found in response");
        }

        setEducatorData(educator);
      } catch (error) {
        console.error("✗ Error fetching educator:", error);
        console.error("Error response:", error.response?.data);
        console.error("Error status:", error.response?.status);

        let errorMessage = "Failed to load educator profile";

        if (error.response?.status === 404) {
          errorMessage =
            "Educator not found. This profile may have been removed.";
        } else if (error.response?.status === 500) {
          errorMessage = "Server error. Please try again later.";
        } else if (error.response?.data?.message) {
          errorMessage = error.response.data.message;
        } else if (error.message) {
          errorMessage = error.message;
        }

        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    fetchEducators();
  }, [resolvedParams?.slug]);

  // Fetch educator's courses and test series
  // The three lists are independent, so fetch them in parallel.
  useEffect(() => {
    if (!educatorData?._id) {
      // An educator without an id has no content to fetch: show the empty states.
      if (educatorData) {
        setCoursesLoading(false);
        setWebinarsLoading(false);
        setTestSeriesLoading(false);
      }
      return;
    }

    const educatorId = educatorData._id;
    let cancelled = false;

    setCoursesLoading(true);
    setWebinarsLoading(true);
    setTestSeriesLoading(true);

    // Fetch courses
    (async () => {
      try {
        const coursesResponse = await getCoursesByEducator(educatorId, { limit: 100 });
        const coursesList = coursesResponse?.courses || coursesResponse?.data?.courses || [];
        if (!cancelled) setCourses(Array.isArray(coursesList) ? coursesList : []);
      } catch (err) {
        console.error("Error fetching educator courses:", err);
        if (!cancelled) setCourses([]);
      } finally {
        if (!cancelled) setCoursesLoading(false);
      }
    })();

    // Fetch webinars
    (async () => {
      try {
        const webinarsResponse = await getWebinarsByEducator(educatorId, {
          limit: 100,
        });
        const webinarsList =
          webinarsResponse?.data?.webinars || webinarsResponse?.webinars || [];
        if (!cancelled) setWebinars(Array.isArray(webinarsList) ? webinarsList : []);
      } catch (err) {
        console.error("Error fetching educator webinars:", err);
        if (!cancelled) setWebinars([]);
      } finally {
        if (!cancelled) setWebinarsLoading(false);
      }
    })();

    // Fetch test series (only non-course-specific ones)
    (async () => {
      try {
        const testSeriesResponse = await getTestSeriesByEducator(educatorId, { limit: 100 });
        const testSeriesList = testSeriesResponse?.testSeries || testSeriesResponse?.data?.testSeries || [];
        // Filter out course-specific test series
        const standaloneTestSeries = (Array.isArray(testSeriesList) ? testSeriesList : []).filter(
          (ts) => !ts.courseId && !ts.course
        );
        if (!cancelled) setTestSeries(standaloneTestSeries);
      } catch (err) {
        console.error("Error fetching educator test series:", err);
        if (!cancelled) setTestSeries([]);
      } finally {
        if (!cancelled) setTestSeriesLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [educatorData]);

  if (loading) {
    return <ViewProfileLoader />;
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-6">
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-8 text-center max-w-md">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <p className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">
            Error Loading Profile
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!educatorData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-6">
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-8 text-center max-w-md">
          <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Educator profile unavailable
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
            We could not load the requested educator. Please verify the profile
            link and try again.
          </p>
        </div>
      </div>
    );
  }

  const educatorName = educatorData?.fullName || educatorData?.username || "this educator";
  const oneToOneCourses = courses.filter(
    (course) => course?.courseType === "one-to-one" || course?.courseType === "OTO"
  );
  const oneToAllCourses = courses.filter(
    (course) => course?.courseType === "one-to-all" || course?.courseType === "OTA"
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-6xl mx-auto px-4 pt-6 flex justify-end">
        <ShareButton
          title={
            educatorData?.fullName ||
            educatorData?.username ||
            "Educator Profile"
          }
          text={`Check out ${
            educatorData?.fullName || educatorData?.username || "this educator"
          } on Facultypedia.`}
          useCurrentUrl
          size="sm"
        />
      </div>
      <ViewProfile educatorData={educatorData} />

      {/* Ask for Free Demo */}
      <div className="max-w-7xl mx-auto px-4 pt-8">
        <FreeDemoBanner
          context={{
            educatorId: educatorData._id,
            educatorName,
            examCategories: Array.isArray(educatorData?.specialization)
              ? educatorData.specialization
              : educatorData?.specialization
              ? [educatorData.specialization]
              : [],
          }}
        />
      </div>

      {/* Courses Section */}
      <div className="max-w-7xl mx-auto px-4 py-12">

        {coursesLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-80 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : courses.length > 0 ? (
          <>
            <div className="mb-10">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
                One to One Live Course
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Personalized live sessions for focused preparation
              </p>
              {oneToOneCourses.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {oneToOneCourses.slice(0, 6).map((course) => (
                      <CourseCard key={course._id} course={course} />
                    ))}
                  </div>
                  {oneToOneCourses.length > 6 && (
                    <div className="mt-8 text-center">
                      <Link
                        href="/courses"
                        className="inline-flex items-center px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        View All {oneToOneCourses.length} One to One Live Course
                      </Link>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-10 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
                  <p className="text-gray-600 dark:text-gray-400 text-lg">
                    No one to one live course available yet
                  </p>
                </div>
              )}
            </div>

            <div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
                One to All Live Course
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Interactive live classes designed for group learning
              </p>
              {oneToAllCourses.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {oneToAllCourses.slice(0, 6).map((course) => (
                      <CourseCard key={course._id} course={course} />
                    ))}
                  </div>
                  {oneToAllCourses.length > 6 && (
                    <div className="mt-8 text-center">
                      <Link
                        href="/courses"
                        className="inline-flex items-center px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        View All {oneToAllCourses.length} One to All Live Course
                      </Link>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-10 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
                  <p className="text-gray-600 dark:text-gray-400 text-lg">
                    No one to all live course available yet
                  </p>
                </div>
              )}
              </div>
          </>
        ) : (
          <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="text-gray-400 text-5xl mb-4">📚</div>
            <p className="text-gray-600 dark:text-gray-400 text-lg">
              No courses available yet
            </p>
          </div>
        )}
      </div>

      {/* Test Series Section */}
      <div className="max-w-7xl mx-auto px-4 pb-12">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            Webinars by {educatorName}
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Join live and upcoming webinars by this educator
          </p>
        </div>

        {webinarsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-80 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : webinars.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {webinars.slice(0, 6).map((webinar) => (
                <WebinarCard
                  key={webinar._id || webinar.id}
                  webinar={webinar}
                />
              ))}
            </div>
            {webinars.length > 6 && (
              <div className="mt-8 text-center">
                <Link
                  href={`/webinars?educator=${educatorData._id}`}
                  className="inline-flex items-center px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
                >
                  View All {webinars.length} Webinars
                </Link>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="text-gray-400 text-5xl mb-4">📅</div>
            <p className="text-gray-600 dark:text-gray-400 text-lg">
              No webinars available yet
            </p>
          </div>
        )}
      </div>

      {/* Test Series Section */}
      <div className="max-w-7xl mx-auto px-4 pb-12">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            Test Series by {educatorName}
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Practice with comprehensive test series
          </p>
        </div>

        {testSeriesLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-80 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : testSeries.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {testSeries.slice(0, 6).map((ts) => (
                <TestSeriesCard key={ts._id} testSeries={ts} />
              ))}
            </div>
            {testSeries.length > 6 && (
              <div className="mt-8 text-center">
                <Link
                  href="/test-series"
                  className="inline-flex items-center px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
                >
                  View All {testSeries.length} Test Series
                </Link>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="text-gray-400 text-5xl mb-4">📝</div>
            <p className="text-gray-600 dark:text-gray-400 text-lg">
              No test series available yet
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Page;
