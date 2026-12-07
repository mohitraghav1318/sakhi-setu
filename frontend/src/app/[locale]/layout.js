import { NextIntlClientProvider } from 'next-intl';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { Mukta, Baloo_2 } from 'next/font/google';
import '../globals.scss';

import Navbar from '@/components/Navbar/Navbar';
import Footer from '@/components/Footer/Footer';
import { AuthProvider } from '@/context/AuthContext';
import getRequestConfig from '@/i18n/request.js';

// Body/UI text: Mukta. Headings, logo and big numbers: Baloo 2 (landing design v1,
// docs/design/landing-v1.md). Both carry Devanagari + Latin.
const mukta = Mukta({
  subsets: ['latin', 'devanagari'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-body',
});

const baloo = Baloo_2({
  subsets: ['latin', 'devanagari'],
  weight: ['600', '700'],
  variable: '--font-display',
});

export default async function LocaleLayout({ children, params }) {
  const { locale } = await params;

  if (!routing.locales.includes(locale)) {
    notFound();
  }

  // Call the request config function directly to get the messages for the locale
  const { messages } = await getRequestConfig({
    requestLocale: Promise.resolve(locale)
  });

  return (
    <html lang={locale} className={`${mukta.variable} ${baloo.variable}`}>
      <body>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <AuthProvider>
            <Navbar />
            {children}
            <Footer />
          </AuthProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}