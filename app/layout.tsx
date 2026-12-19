import type { Metadata } from 'next';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';
import { Plus_Jakarta_Sans } from "next/font/google";
import { cn } from "@/lib/utils";
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta' });

export const metadata: Metadata = {
  title: 'DITSCF | Dar es Salaam Institute of Technology Students Christian Fellowship',
  description:
    'A premium digital home for DIT Students Christian Fellowship: worship, discipleship, outreach, leadership, events, and the future DITSCF management platform.',
  keywords: [
    'DITSCF',
    'DIT Students Christian Fellowship',
    'Dar es Salaam Institute of Technology',
    'Christian fellowship',
    'Campus ministry',
  ],
  openGraph: {
    title: 'DITSCF | Growing Together in Christ',
    description:
      'Faith, fellowship, purpose, worship, outreach, leadership, and digital transformation at DIT.',
    type: 'website',
  },
  icons: {
    icon: [
      { url: '/brand/ditscf-icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: '32x32' },
    ],
    apple: '/apple-icon.png',
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={cn("font-sans", jakarta.variable)}
    >
      <body>
        {children}
        <Toaster />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
