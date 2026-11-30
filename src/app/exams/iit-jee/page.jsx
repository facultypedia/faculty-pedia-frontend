import Banner from "@/components/Common/Banner";
import CourseCarousel from "@/components/Courses/CourseCarousal";
import EducatorsCarousel from "@/components/Educator/EducatorsCarousel";
import PostCarousel from "@/components/Posts/PostsCarousal";
import UpcomingWebinarCarousel from "@/components/Webinars/UpcomingWebinarCarousel";
import TestSeriesCarousel from "@/components/Exams/IIT-JEE/TestSeriesCarousel";

export const metadata = { title: "IIT JEE" };

const page = () => {
  return (
    <>
      <Banner
        url="/images/Banner/Iit-jee.png"
        title="IIT JEE"
        subtitle="Unlock your potential with expert IIT JEE preparation, curated study material, and personalized guidance from top educators."
        btnTitle={" Join as Educator"}
        btnUrl={"/join-as-educator"}
      />
      <EducatorsCarousel specialization="IIT-JEE" />
      <CourseCarousel
        title="One to All Live Courses"
        viewMoreLink="/courses"
        specialization="IIT-JEE"
        courseType="one-to-all"
        bgColor="bg-gray-50 dark:bg-gray-800"
      />
      <CourseCarousel
        title="One to One Live Courses"
        viewMoreLink="/courses"
        specialization="IIT-JEE"
        courseType="one-to-one"
        bgColor="bg-white dark:bg-gray-900"
      />
     
      <UpcomingWebinarCarousel specialization="IIT-JEE" />
      <TestSeriesCarousel specialization="IIT-JEE" />
      <PostCarousel subject="IIT-JEE" />
    </>
  );
};

export default page;
