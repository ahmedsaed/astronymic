const defaultOrigin = 'https://astronymic-kappa.vercel.app';
const configured = new URL(process.env.SITE_URL || defaultOrigin);
if (configured.protocol !== 'https:' || configured.username || configured.password || configured.pathname !== '/' || configured.search || configured.hash) {
  throw new Error('SITE_URL must be an HTTPS origin without a path, credentials, query or fragment.');
}

export const siteUrl = new URL('/', configured);
export const siteName = 'Astronymic';
export const siteTitle = 'Astronymic Translator — Write in the Stars';
export const siteDescription = 'Turn names and words into constellation drawings with the Astronymic alphabet. Read glyphs back, share your star chart, or download it as an SVG.';
export const socialImage = {
  url: '/social-card.png',
  type: 'image/png',
  width: 1200,
  height: 630,
  alt: 'Astronymic: Write in the stars. A constellation drawn in ivory and gold on a night sky.',
};
