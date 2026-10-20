import type { Metadata } from 'next';
import { Agu_Display, Alata, Archivo, Nunito_Sans } from 'next/font/google';

import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { site } from '@/data/site';

import './globals.css';

/* Headings and the desktop site title. */
const aguDisplay = Agu_Display({
  subsets: ['latin', 'latin-ext'],
  weight: '400',
  display: 'swap',
  variable: '--font-agu-display',
  // next/font has no metric overrides for this face.
  adjustFontFallback: false,
  fallback: ['Georgia', 'serif'],
});

/* Body copy and navigation. */
const alata = Alata({
  subsets: ['latin', 'latin-ext'],
  weight: '400',
  display: 'swap',
  variable: '--font-alata',
});

/* Stand-in for Adobe's roc-grotesk, which the Squarespace theme used on buttons. */
const archivo = Archivo({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-archivo',
});

/* The mobile header renders the site title in Nunito Sans Black. */
const nunitoSans = Nunito_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['900'],
  display: 'swap',
  variable: '--font-nunito-sans',
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: site.name,
    template: `%s — ${site.name}`,
  },
  description: site.description,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: site.name,
    title: site.name,
    description: site.description,
    url: '/',
    images: [{ url: '/images/site/frique-fotography-logo.jpg', width: 1079, height: 998, alt: site.name }],
  },
  twitter: {
    card: 'summary_large_image',
    title: site.name,
    description: site.description,
    images: ['/images/site/frique-fotography-logo.jpg'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${aguDisplay.variable} ${alata.variable} ${archivo.variable} ${nunitoSans.variable}`}
    >
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
