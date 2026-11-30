import { FaUser, FaUsers } from "react-icons/fa";
import { COURSE_TYPE_LABELS, normalizeCourseType } from "@/lib/course-type";

type CourseTypeBadgeProps = {
  courseType: unknown;
  className?: string;
};

// Purple = personal (1-1), emerald = group (1-All): both already used in the
// course card's icon palette.
const STYLES = {
  "one-to-one": {
    className:
      "bg-purple-50 text-purple-700 ring-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:ring-purple-800",
    Icon: FaUser,
  },
  "one-to-all": {
    className:
      "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:ring-emerald-800",
    Icon: FaUsers,
  },
} as const;

/** Course-type pill derived from the stored courseType; renders nothing for unknown types. */
const CourseTypeBadge = ({ courseType, className = "" }: CourseTypeBadgeProps) => {
  const type = normalizeCourseType(courseType);
  if (!type) return null;

  const { className: tone, Icon } = STYLES[type];

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${tone} ${className}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      {COURSE_TYPE_LABELS[type]}
    </span>
  );
};

export default CourseTypeBadge;
