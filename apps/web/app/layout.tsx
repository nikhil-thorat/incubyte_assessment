import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const bricolage = localFont({
  src: './fonts/bricolage-grotesque.woff2',
  weight: '200 800',
  variable: '--font-display',
});

const plexSans = localFont({
  src: [
    { path: './fonts/ibm-plex-sans-regular.woff2', weight: '400', style: 'normal' },
    { path: './fonts/ibm-plex-sans-semibold.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-body',
});

const plexMono = localFont({
  src: './fonts/ibm-plex-mono.woff2',
  variable: '--font-data',
});

export const metadata: Metadata = {
  title: {
    default: 'Events',
    template: '%s | Events',
  },
  description: 'Find events you love and the people who love them too.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${bricolage.variable} ${plexSans.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
