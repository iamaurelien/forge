import { ForgeApp } from '@/components/ForgeApp';
import { getPublicConfig } from '@/lib/config';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const config = getPublicConfig();
  return <ForgeApp config={config} />;
}
