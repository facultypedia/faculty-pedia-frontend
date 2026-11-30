"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import PostCard from "./PostCard";
import { RiArrowLeftSLine, RiArrowRightSLine } from "react-icons/ri";

import "swiper/css";
import { fetchIITJEEBlogs } from "../server/exams/iit-jee/routes";
import Loading from "../Common/Loading";
import CarouselFallback from "../Common/CarouselFallback";

const PostCarousel = ({ subject = "All", specialization }) => {
  const [swiperRef, setSwiperRef] = useState(null);

  const [filteredPosts, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const effectiveSpecialization = useMemo(() => {
    if (specialization && specialization !== "All") {
      return specialization;
    }
    if (subject && subject !== "All") {
      return subject;
    }
    return "IIT-JEE";
  }, [subject, specialization]);

  useEffect(() => {
    const fetchPosts = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetchIITJEEBlogs(effectiveSpecialization);

        // Extract posts from response
        const postsData = response?.data?.posts || response?.posts || [];
        setData(
          postsData.filter((post) => {
            const edu = post?.educatorId || post?.educator;
            if (!edu || typeof edu === "string") return false;
            // Hide posts from inactive/disabled educators
            const status = (edu.status || "active").toLowerCase();
            if (status === "inactive" || status === "disabled") return false;
            return !!(edu.fullName || edu.name || edu.firstName);
          })
        );
      } catch (error) {
        console.error("Failed to fetch posts:", error);
        setError(error.message || "Failed to load posts");
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    if (effectiveSpecialization) {
      fetchPosts();
    }
  }, [effectiveSpecialization]);

  if (loading) {
    return (
      <Loading
        variant="skeleton"
        message="Loading posts"
        count={6}
      />
    );
  }

  // Show error state if there was an error
  if (error) {
    return (
      <CarouselFallback
        type="posts"
        title={subject === "All" ? "Latest Posts" : `${subject} Posts`}
        message={error}
      />
    );
  }

  // Show fallback if no posts found
  if (filteredPosts.length === 0) {
    return (
      <CarouselFallback
        type="posts"
        title={subject === "All" ? "Latest Posts" : `${subject} Posts`}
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
    <section className="py-12 bg-gray-50 dark:bg-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-row justify-between items-center gap-2 mb-8">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 dark:text-gray-200 truncate">
            {subject === "All" ? "Latest Posts" : `${subject} Posts`}
          </h2>
          <Link
            href="/posts"
            className="bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 px-3 py-1 xs:px-4 xs:py-2 sm:px-6 sm:py-2 rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 hover:border-gray-400 transition-all duration-300 font-medium text-sm sm:text-base whitespace-nowrap"
          >
            View More
          </Link>
        </div>
        <div className="relative">
          {/* Navigation Buttons */}
          <button
            onClick={prevSlide}
            className="absolute left-0 top-1/2 transform -translate-y-1/2  z-20 bg-transparent hover:bg-white dark:hover:bg-gray-800 rounded-full p-2 lg:p-3 shadow-lg hover:shadow-xl transition-all duration-300 group border border-gray-200 dark:border-gray-700"
            aria-label="Previous slide"
            style={{ left: "-1rem" }}
          >
            <RiArrowLeftSLine className="w-4 h-4 lg:w-6 lg:h-6 text-gray-600 dark:text-gray-400 group-hover:text-blue-600 transition-colors" />
          </button>

          <button
            onClick={nextSlide}
            className="absolute right-0 top-1/2 transform -translate-y-1/2 z-20 bg-transparent hover:bg-white dark:hover:bg-gray-800 rounded-full p-2 lg:p-3 shadow-lg hover:shadow-xl transition-all duration-300 group border border-gray-200 dark:border-gray-700"
            aria-label="Next slide"
            style={{ right: "-1rem" }}
          >
            <RiArrowRightSLine className="w-4 h-4 lg:w-6 lg:h-6 text-gray-600 dark:text-gray-400 group-hover:text-blue-600 transition-colors" />
          </button>

          <Swiper
            modules={[Autoplay]}
            onSwiper={setSwiperRef}
            spaceBetween={16}
            slidesPerView={1}
            autoplay={{
              delay: 3000,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            loop={filteredPosts.length > 1}
            className="posts-carousel"
            breakpoints={{
              480: {
                slidesPerView: 1,
                spaceBetween: 16,
              },
              640: {
                slidesPerView: 2,
                spaceBetween: 20,
              },
              1024: {
                slidesPerView: 3,
                spaceBetween: 24,
              },
            }}
          >
            {filteredPosts.map((post) => (
              <SwiperSlide key={post._id || post.id}>
                <PostCard
                  post={post}
                  activeSpecialization={effectiveSpecialization}
                />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>
    </section>
  );
};

export default PostCarousel;
