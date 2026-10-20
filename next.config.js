/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Photographs are stored locally in public/images — no remote hosts required.
    formats: ['image/webp'],
    deviceSizes: [390, 640, 750, 828, 1080, 1200, 1440, 1920, 2048, 2560],
    imageSizes: [128, 200, 256, 320, 384, 470, 590, 710],
  },
  async redirects() {
    // The Squarespace site served the gallery from /galleryalt. Keep those URLs working.
    const albumRedirects = [
      ['italy2026', 'italy-2026'],
      ['microscopy', 'microscopy'],
      ['catalinaisland2025', 'catalina-island-2025'],
      ['cityscapes', 'cityscapes'],
      ['honoluluscuba2025', 'honolulu-scuba-2025'],
      ['macrophotography', 'macrophotography'],
      ['draftgallery-5ys9w', 'ambiance'],
      ['concerts', 'concerts'],
      ['landscapes', 'landscapes'],
      ['people', 'people'],
      ['animals', 'animals'],
      ['plants', 'plants'],
    ].map(([from, to]) => ({
      source: `/galleryalt/${from}`,
      destination: `/gallery/${to}`,
      permanent: true,
    }));

    return [
      { source: '/galleryalt', destination: '/gallery', permanent: true },
      { source: '/home', destination: '/', permanent: true },
      ...albumRedirects,
    ];
  },
};

module.exports = nextConfig;
