import TestSeriesSlugPage from '@/components/TestSeries/TestSeriesSlugPage';

export default async function Page({ params }) {
  const { slug } = await params;
  return <TestSeriesSlugPage slug={slug} label="IIT-JEE" />;
}
