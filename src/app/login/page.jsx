"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Login from "@/components/Login-Signup/Login";
import {
  getDashboardUrl,
  getSafeRedirectPath,
  isUserLoggedIn,
  getUserRole,
} from "@/utils/userRole";
import { setSession } from "@/utils/auth";

// The page the user was trying to open (set by middleware as ?redirect=), if safe.
const getRedirectParam = () =>
  getSafeRedirectPath(
    new URLSearchParams(window.location.search).get("redirect"),
    null
  );

const GenericLoginPage = () => {
  const router = useRouter();
  useEffect(() => {
    if (isUserLoggedIn()) {
      // Don't auto-redirect an educator who ended up on the student login page
      if (getUserRole() === "educator") {
        return;
      }

      const redirectTarget = getRedirectParam();
      if (redirectTarget) {
        // Middleware only sends a logged-in student here when the fp_session
        // cookie is missing. Plant it again so the page doesn't bounce back here;
        // if that fails, go to the default page instead of looping.
        setSession("student").then((ok) =>
          router.replace(ok ? redirectTarget : getDashboardUrl())
        );
        return;
      }

      const dashboardUrl = getDashboardUrl();
      if (dashboardUrl.startsWith("http")) {
        window.location.href = dashboardUrl;
      } else {
        router.replace(dashboardUrl);
      }
    }
  }, [router]);

  const handleLoginSuccess = async (userData, userType) => {
    // Handle successful login based on user type
    if (userType === "student") {
      router.replace(getRedirectParam() || "/");
    } else if (userType === "educator") {
      router.replace(`/profile/educator/${userData.slug || userData._id}`);
    }
  };

  return (
    <Login
      title="Welcome Back"
      forgotPasswordLink="/forgot-password"
      signupLink="/join-as-student"
      onLoginSuccess={handleLoginSuccess}
      restrictToRole="student"
    />
  );
};

export default GenericLoginPage;
