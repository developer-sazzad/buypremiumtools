import { Outfit } from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/contexts/AppContext';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-outfit',
});

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001'),
  title: {
    default: 'BuyPremiumTools — Digital Products, AI Subscriptions & Software Licenses',
    template: '%s | BuyPremiumTools',
  },
  description:
    'Shop authentic Gemini Pro, Claude Pro, WordPress themes, plugins, website templates, and verified software license keys with fast delivery and full warranty.',
  openGraph: {
    type: 'website',
    siteName: 'BuyPremiumTools',
    title: 'BuyPremiumTools — Trusted Digital Products Marketplace',
    description:
      'Genuine AI subscriptions, WordPress assets, templates, and software licenses with instant & fast delivery.',
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={outfit.variable}>
      <body className="min-h-screen font-sans bg-[#F5F7FA] dark:bg-[#0a0a0a] text-slate-900 dark:text-white/90 transition-colors duration-300">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
