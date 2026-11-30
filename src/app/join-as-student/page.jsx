"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import StudentSignup from "@/components/Login-Signup/StudentSignup";
import { getDashboardUrl, isUserLoggedIn, isStudent } from "@/utils/userRole";

const Page = () => {
  const router = useRouter();

  useEffect(() => {
    // Same destination as the login page uses for an already logged-in student
    if (isUserLoggedIn() && isStudent()) {
      router.replace(getDashboardUrl());
    }
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-950">
      <StudentSignup />
    </div>
  );
};

export default Page;