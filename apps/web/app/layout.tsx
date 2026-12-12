import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { AuthProvider } from '@/components/auth-provider';
import './globals.css';

const publicSans = localFont({
  src: '../public/fonts/PublicSans-Variable.woff2',
  weight: '100 900',
  variable: '--font-sans-face',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Event++',
    template: '%s | Event++',
  },
  description: 'Book seats at offline tech conferences, workshops, and meetups.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${publicSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
