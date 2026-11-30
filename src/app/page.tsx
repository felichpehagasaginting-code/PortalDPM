import { HomeExperience } from '@/components/home/HomeExperience';
import { getHomeSummaryData } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const data = await getHomeSummaryData();
  return <HomeExperience data={data} />;
}
