import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { AuthProvider } from '@/components/auth-provider';
import './globals.css';

const schibsted = localFont({
  src: '../public/fonts/SchibstedGrotesk-Variable.ttf',
  weight: '100 900',
  variable: '--font-display',
  display: 'swap',
});

const schibstedBody = localFont({
  src: '../public/fonts/SchibstedGrotesk-Variable.ttf',
  weight: '100 900',
  variable: '--font-body',
  display: 'swap',
});

const ibmPlexMono = localFont({
  src: './fonts/ibm-plex-mono.woff2',
  weight: '400 700',
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Event++',
    template: '%s | Event++',
  },
  description: 'Book seats at offline tech conferences, meetups, and workshops.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${schibsted.variable} ${schibstedBody.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
