"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import StudentDashboard from "@/components/Profile/StudentProfile";
import { getStudentById } from "@/components/server/student/student.routes";

const StudentDashboardPage = () => {
  const params = useParams();
  const { id } = params; // Get ID from URL parameter

  const [studentData, setStudentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOwnProfile, setIsOwnProfile] = useState(false);

  useEffect(() => {
    const hydrateFromStorage = () => {
      try {
        const raw = localStorage.getItem("faculty-pedia-student-data");
        if (!raw) {
          return false;
        }

        const parsed = JSON.parse(raw);
        if (parsed?._id !== id) {
          return false;
        }

        setIsOwnProfile(true);
        // Don't set loading to false yet - we still need to fetch full data
        return true;
      } catch (err) {
        console.error("Error parsing localStorage data:", err);
        return false;
      }
    };

    const fetchStudentProfile = async (studentId) => {
      try {
        setLoading(true);
        setError(null);

        const profileData = await getStudentById(studentId);
        setStudentData(profileData);
      } catch (err) {
        console.error("Error loading student profile:", err);

        let errorMessage = "Failed to load student profile";
        if (err.response?.status === 404) {
          errorMessage = "Student not found";
        } else if (err.response?.status === 403) {
          errorMessage = "Access denied";
        } else if (err.message) {
          errorMessage = err.message;
        }

        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    if (!id) {
      setError("Invalid profile ID");
      setLoading(false);
      return;
    }

    // Check if it's own profile
    hydrateFromStorage();

    // Always fetch from API to get populated data (courses, educators, etc.)
    fetchStudentProfile(id);
  }, [id]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <StudentDashboard
        studentData={studentData}
        loading={loading}
        error={error}
        isOwnProfile={isOwnProfile}
      />
    </div>
  );
};

export default StudentDashboardPage;
