import Link from "next/link";
import Image from "next/image";

export const TestSeriesCard = ({ testSeries }) => {
  // Format validity date
  const validityDate = testSeries.validity
    ? new Date(testSeries.validity).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "N/A";

  const testsCount = (() => {
    if (Array.isArray(testSeries.tests) && testSeries.tests.length > 0) {
      return testSeries.tests.length;
    }
    if (
      Array.isArray(testSeries.liveTests) &&
      testSeries.liveTests.length > 0
    ) {
      return testSeries.liveTests.length;
    }
    if (typeof testSeries.numberOfTests === "number")
      return testSeries.numberOfTests;
    if (typeof testSeries.noOfTests === "number") return testSeries.noOfTests;
    return 0;
  })();

  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-3xl bg-white dark:bg-gray-900 p-5 shadow-[0_8px_24px_rgba(0,0,0,0.06)] transition-transform duration-300 ease-out hover:scale-[1.01] hover:shadow-[0_18px_40px_rgba(0,0,0,0.12)]">
      <div className="relative mb-4 aspect-video w-full overflow-hidden rounded-xl bg-white dark:bg-gray-900">
        <Image
          src={testSeries.image || "/images/placeholders/card-16x9.svg"}
          alt={testSeries.title || "Test Series"}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.015]"
        />
        <div className="absolute left-3 top-3">
          <span className="inline-flex items-center rounded-md bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
            {testSeries.specialization?.[0] || "General"}
          </span>
        </div>
      </div>

      <div className="flex flex-col grow">
        <h3 className="mb-2 line-clamp-2 text-lg font-bold text-gray-900 dark:text-gray-100">
          {testSeries.title}
        </h3>
        <h4 className="mb-3 text-base font-semibold text-blue-600">
          {testSeries.educatorId?.fullName || testSeries.educatorName || "Educator"}
        </h4>

        <div className="mb-4 space-y-2 text-sm text-gray-600 dark:text-gray-400">
          <div>
            <span className="font-semibold text-gray-700 dark:text-gray-300">Subject: </span>
            <span className="text-gray-800 dark:text-gray-200">
              {Array.isArray(testSeries.subject)
                ? testSeries.subject.join(", ")
                : testSeries.subject}
            </span>
          </div>
          <div>
            <span className="font-semibold text-gray-700 dark:text-gray-300">Number of Tests: </span>
            <span className="text-gray-800 dark:text-gray-200">{testsCount}</span>
          </div>
          <div>
            <span className="font-semibold text-gray-700 dark:text-gray-300">Valid Until: </span>
            <span className="text-gray-800 dark:text-gray-200">{validityDate}</span>
          </div>
        </div>

        <div className="mt-auto">
          <div className="mb-4 text-2xl font-bold text-blue-700">
            ₹{testSeries.price?.toLocaleString("en-IN") || 0}
          </div>
          <Link
            href={`/test-series/${testSeries.slug || testSeries._id || testSeries.id}`}
            className="block w-full rounded-full bg-blue-600 py-2.5 text-center text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-blue-700 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
};
