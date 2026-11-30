import Banner from "@/components/Common/Banner";
import React from "react";
import EducatorsCarousel from "@/components/Educator/EducatorsCarousel";
import CourseCarousel from "@/components/Courses/CourseCarousal";
import UpcomingWebinarCarousel from "@/components/Webinars/UpcomingWebinarCarousel";
import TestSeriesCarousel from "@/components/Exams/IIT-JEE/TestSeriesCarousel";
import PostCarousel from "@/components/Posts/PostsCarousal";

export const metadata = { title: "CBSE" };

const page = () => {
  return (
    <>
      <Banner
        url="/images/Banner/cbse.png"
        title="CBSE"
        subtitle="Prepare for your CBSE exams with comprehensive study materials, expert guidance, and personalized coaching."
        btnTitle={" Join as Educator"}
        btnUrl={"/join-as-educator"}
      />
      <EducatorsCarousel specialization="CBSE" />

      <CourseCarousel
        title="Courses for CBSE"
        specialization="CBSE"
        viewMoreLink="/courses?specialization=CBSE"
      />

      <CourseCarousel
        title="One to All Live Courses"
        viewMoreLink="/courses"
        specialization="CBSE"
        courseType="one-to-all"
        bgColor="bg-gray-50 dark:bg-gray-800"
      />
      <CourseCarousel
        title="One to One Live Courses"
        viewMoreLink="/courses"
        specialization="CBSE"
        courseType="one-to-one"
        bgColor="bg-white dark:bg-gray-900"
      />     

      <UpcomingWebinarCarousel specialization="CBSE" />
      <TestSeriesCarousel specialization="CBSE" />
      <PostCarousel subject="CBSE" />
    </>
  );
};

export default page;
