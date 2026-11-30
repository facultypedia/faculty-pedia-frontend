import Banner from "@/components/Common/Banner";
import CourseCarousel from "@/components/Courses/CourseCarousal";
import EducatorsCarousel from "@/components/Educator/EducatorsCarousel";
import PostCarousel from "@/components/Posts/PostsCarousal";
import UpcomingWebinarCarousel from "@/components/Webinars/UpcomingWebinarCarousel";
import TestSeriesCarousel from "@/components/Exams/IIT-JEE/TestSeriesCarousel";

export const metadata = { title: "NEET" };

const NeetPage = () => {
  return (
    <>
      <Banner
        url="/images/Banner/NEET 1.jpg"
        title="NEET"
        subtitle="Excel in your NEET preparation with specialized medical curriculum, expert coaching, and comprehensive study resources designed for future medical professionals."
        btnTitle={" Join as Educator"}
        btnUrl={"/join-as-educator"}
      />
      <EducatorsCarousel specialization="NEET" />
      <CourseCarousel
        title="One to All Live Courses"
        viewMoreLink="/courses"
        specialization="NEET"
        courseType="one-to-all"
        bgColor="bg-gray-50 dark:bg-gray-800"
      />
      <CourseCarousel
        title="One to One Live Courses"
        viewMoreLink="/courses"
        specialization="NEET"
        courseType="one-to-one"
        bgColor="bg-white dark:bg-gray-900"
      />
      
      <UpcomingWebinarCarousel specialization="NEET" />
      <TestSeriesCarousel specialization="NEET" />
      <PostCarousel subject="NEET" />
    </>
  );
};

export default NeetPage;
