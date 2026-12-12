import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const dmSans = localFont({
  src: [
    { path: './fonts/dm-sans-regular.woff2', weight: '400', style: 'normal' },
    { path: './fonts/dm-sans-semibold.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-body',
});

const fraunces = localFont({
  src: [
    { path: './fonts/fraunces-medium.woff2', weight: '500', style: 'normal' },
    { path: './fonts/fraunces-medium-italic.woff2', weight: '500', style: 'italic' },
  ],
  variable: '--font-display',
});

export const metadata: Metadata = {
  title: {
    default: 'Events — make a night of it',
    template: '%s — Events',
  },
  description: 'Find your next favorite experience and make room for a good time.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${dmSans.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
