import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import CourseCard from "@/components/Courses/CourseCard";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  default: ({ fill: _fill, ...props }: any) => <img {...props} />,
}));

const baseCourse = {
  _id: "c1",
  slug: "complete-organic",
  title: "Complete Organic Chemistry",
  specialization: ["IIT-JEE", "NEET"],
  subject: ["chemistry"],
  startDate: "2026-12-15T00:00:00.000Z",
  classesPerWeek: 3,
  classDuration: 60,
  fees: 4999,
};

describe("CourseCard course type", () => {
  it("shows the 1-1 badge and hides the start date for one-to-one courses", () => {
    render(<CourseCard course={{ ...baseCourse, courseType: "one-to-one" }} />);
    expect(screen.getByText("1-1 Live Course")).toBeInTheDocument();
    expect(screen.queryByText("Starts:")).not.toBeInTheDocument();
    expect(screen.queryByText("Max Students:")).not.toBeInTheDocument();
    expect(screen.getByText("Classes/Week:")).toBeInTheDocument();
  });

  it("treats the legacy OTO value as one-to-one", () => {
    render(<CourseCard course={{ ...baseCourse, courseType: "OTO" }} />);
    expect(screen.getByText("1-1 Live Course")).toBeInTheDocument();
    expect(screen.queryByText("Starts:")).not.toBeInTheDocument();
  });

  it("keeps the start date and shows the 1-All badge for one-to-all courses", () => {
    render(<CourseCard course={{ ...baseCourse, courseType: "one-to-all", maxStudents: 50 }} />);
    expect(screen.getByText("1-All Live Course")).toBeInTheDocument();
    expect(screen.getByText("Starts:")).toBeInTheDocument();
    expect(screen.getByText("Dec 15, 2026")).toBeInTheDocument();
    expect(screen.getByText("Max Students:")).toBeInTheDocument();
  });

  it("keeps exam badges on the thumbnail, separate from the type badge", () => {
    render(<CourseCard course={{ ...baseCourse, courseType: "one-to-all" }} />);
    const typeBadge = screen.getByText("1-All Live Course");
    const examBadge = screen.getAllByText("IIT-JEE")[0];
    expect(examBadge.closest(".aspect-video")).not.toBeNull();
    expect(typeBadge.closest(".aspect-video")).toBeNull();
  });

  it("renders no type badge for unknown course types", () => {
    render(<CourseCard course={{ ...baseCourse, courseType: undefined }} />);
    expect(screen.queryByText(/Live Course$/)).not.toBeInTheDocument();
  });
});
