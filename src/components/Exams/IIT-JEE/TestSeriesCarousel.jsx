"use client";

import { useEffect, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import Link from "next/link";
import {
  MdOutlineKeyboardArrowLeft,
  MdOutlineKeyboardArrowRight,
} from "react-icons/md";
// Import Swiper styles
import "swiper/css";
import { fetchTestSeriesBySpecialization } from "@/components/server/exams/iit-jee/routes";
import { getEducatorsBySpecialization } from "@/components/server/educators.routes";
import Loading from "@/components/Common/Loading";
import CarouselFallback from "@/components/Common/CarouselFallback";
import { isEducatorActive } from "@/utils/educatorStatus";
import { queryClient } from "@/lib/query-client";
import { queryKeys } from "@/lib/query-keys";
import { TestSeriesCard } from "./TestSeriesCard";

const TestSeriesCarousel = ({
  title = "Online Test Series",
  specialization = "IIT-JEE", // IIT-JEE | NEET | CBSE
  viewMoreLink = "/test-series",
  autoplay = true,
}) => {
  const [swiperRef, setSwiperRef] = useState(null);
  const [testsToRender, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTestSeries = async () => {
      setLoading(true);
      setError(null);
      try {
        const [tsRes, educatorRes] = await Promise.allSettled([
          fetchTestSeriesBySpecialization(specialization),
          queryClient.fetchQuery({
            queryKey: queryKeys.educators.bySpecialization(specialization),
            queryFn: () => getEducatorsBySpecialization(specialization),
            staleTime: 0,
            retry: false,
          }),
        ]);

        const educatorsList =
          educatorRes.value?.data?.educators ||
          educatorRes.value?.educators ||
          [];

        const activeEducatorIds = new Set(
          educatorsList
            .filter(isEducatorActive)
            .map((edu) => String(edu._id || edu.id))
        );

        const testSeriesData = (tsRes.value?.testSeries || []).filter((ts) => {
          const hasCourse = Boolean(ts?.courseId);
          const isCourseSpecific = Boolean(ts?.isCourseSpecific);
          const edu = ts?.educator || ts?.educatorId;
          const hasEducatorName =
            edu && (edu.fullName || edu.name || edu.firstName);
          if (!hasEducatorName || hasCourse || isCourseSpecific) return false;
          const eduId = String(
            typeof edu === "object" ? edu._id || edu.id : edu
          );
          if (activeEducatorIds.size > 0) return activeEducatorIds.has(eduId);
          return isEducatorActive(edu);
        });

        setData(testSeriesData);
      } catch (error) {
        console.error("Failed to fetch test series:", error);
        setError(error.message || "Failed to load test series");
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    if (specialization) {
      fetchTestSeries();
    }
  }, [specialization]);

  if (loading) {
    return (
      <Loading
        variant="skeleton"
        message="Loading test series"
        count={6}
      />
    );
  }

  // Show error state if there was an error
  if (error) {
    return (
      <CarouselFallback
        type="test-series"
        specialization={specialization}
        title={title}
        viewMoreLink={viewMoreLink}
        message={error}
        bgColor="bg-white dark:bg-gray-900"
      />
    );
  }

  // Show fallback if no test series found
  if (!testsToRender || testsToRender.length === 0) {
    return (
      <CarouselFallback
        type="test-series"
        specialization={specialization}
        title={title}
        viewMoreLink={viewMoreLink}
        bgColor="bg-white dark:bg-gray-900"
      />
    );
  }

  const prevSlide = () => {
    if (swiperRef) swiperRef.slidePrev();
  };

  const nextSlide = () => {
    if (swiperRef) swiperRef.slideNext();
  };

  return (
    <section className="py-16 bg-white dark:bg-gray-900 ">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-gray-100">
            {title}
          </h2>
          <Link
            href={viewMoreLink}
            className="bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 px-3 py-1 xs:px-4 xs:py-2 sm:px-6 sm:py-2 rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 hover:border-gray-400 transition-all duration-300 font-medium text-sm sm:text-base whitespace-nowrap"
          >
            View More
          </Link>
        </div>

        {/* Carousel Container */}
        <div className="relative">
          {/* Navigation Buttons */}
          <button
            onClick={prevSlide}
            className="absolute left-0 top-1/2 transform -translate-y-1/2 -translate-x-4 z-10 bg-transparent rounded-full p-3 shadow-md hover:shadow-lg transition-all duration-300 border border-gray-200 dark:border-gray-700"
            aria-label="Previous slide"
          >
            <MdOutlineKeyboardArrowLeft className="w-5 h-5 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100" />
          </button>

          <button
            onClick={nextSlide}
            className="absolute right-0 top-1/2 transform -translate-y-1/2 translate-x-4 lg:translate-x-14 z-10 bg-white dark:bg-gray-900 rounded-full p-3 shadow-md hover:shadow-lg transition-all duration-300 border border-gray-200 dark:border-gray-700"
            aria-label="Next slide"
          >
            <MdOutlineKeyboardArrowRight className="w-5 h-5 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100" />
          </button>

          {/* Swiper Carousel */}
          <Swiper
            modules={[Autoplay]}
            onSwiper={setSwiperRef}
            spaceBetween={24}
            slidesPerView={1}
            autoplay={
              autoplay && testsToRender.length > 3
                ? {
                    delay: 3000,
                    disableOnInteraction: false,
                    pauseOnMouseEnter: true,
                  }
                : false
            }
            loop={testsToRender.length > 3}
            className="test-series-carousel pb-12"
            breakpoints={{
              640: {
                slidesPerView: 2,
                spaceBetween: 20,
              },
              768: {
                slidesPerView: 3,
                spaceBetween: 24,
              },
              1024: {
                slidesPerView: 3,
                spaceBetween: 24,
              },
            }}
          >
            {testsToRender.length > 0 ? (
              testsToRender.map((testSeries) => (
                <SwiperSlide key={testSeries._id}>
                  <TestSeriesCard
                    testSeries={testSeries}
                    specialization={specialization}
                  />
                </SwiperSlide>
              ))
            ) : (
              <SwiperSlide>
                <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-10 text-center w-full">
                  <p className="text-gray-500 dark:text-gray-400 text-lg">
                    No test series available for {specialization}
                  </p>
                </div>
              </SwiperSlide>
            )}
          </Swiper>
        </div>
      </div>
    </section>
  );
};

export default TestSeriesCarousel;
