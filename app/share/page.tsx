import type { Metadata } from 'next';
import { Workbench } from '../../components/workbench';
import { shareCard, shareSearch } from '../../lib/social-preview';
import { siteName } from '../../lib/site';

type SharePageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: SharePageProps): Promise<Metadata> {
  const { url, image } = shareCard(shareSearch(await searchParams));
  const title = 'A shared constellation · Astronymic';
  const description = 'Open this star chart in the Astronymic constellation writing studio.';
  return {
    title,
    description,
    robots: { index: false, follow: true },
    openGraph: { type: 'website', locale: 'en_US', siteName, title, description, url, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [{ url: image.url, alt: image.alt }] },
  };
}

export default async function SharePage({ searchParams }: SharePageProps) {
  return <Workbench initialSearch={shareSearch(await searchParams)} />;
}
