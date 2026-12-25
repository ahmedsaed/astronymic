import type { Metadata } from 'next';
import '@fontsource-variable/dm-sans';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Astronymic — Constellation Writing Studio',
  description: 'Write words as constellations, or read them back one glyph at a time.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
