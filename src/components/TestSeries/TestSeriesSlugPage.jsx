import React from 'react';
import TestSeriesDetails from '@/components/TestSeries/TestSeriesDetails';
import { getTestSeriesBySlug, getTestSeriesById } from '@/components/server/test-series.route';
import Banner from '@/components/Common/Banner';

// Shared server body for the exam test-series [slug] routes (IIT-JEE, NEET).
export default async function TestSeriesSlugPage({ slug, label }) {
  let testSeriesData = null;
  let error = null;

  try {
    const isObjectId = /^[a-f\d]{24}$/i.test(slug);
    const raw = isObjectId
      ? await getTestSeriesById(slug)
      : await getTestSeriesBySlug(slug);
    testSeriesData = raw?.testSeries || raw?.data || raw;
  } catch (err) {
    console.error(`Error fetching ${label} test series:`, err);
    error = err.message || 'Failed to load test series';
  }

  if (error || !testSeriesData) {
    return (
      <div>
        <Banner
          url="/images/placeholders/card-16x9.svg"
          title="Test Series Not Found"
          subtitle="The test series you're looking for could not be found."
        />
      </div>
    );
  }

  return <TestSeriesDetails testSeriesData={testSeriesData} />;
}
