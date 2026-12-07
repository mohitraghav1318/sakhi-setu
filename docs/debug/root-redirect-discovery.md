# Root redirect discovery

Audit scope: source inspection only. No application code was changed.

## 1. Locale middleware entry

Neither `frontend/middleware.js` nor `frontend/src/middleware.js` exists. The project instead has the Next.js proxy entry at `frontend/proxy.js`.

### `frontend/proxy.js`

```js
import createMiddleware from 'next-intl/middleware';

import { routing } from './src/i18n/routing';

export default createMiddleware(routing);

export const config = {
  matcher: '/((?!api|trpc|_next|_vercel|.*\\..*).*)',
};
```

## 2. Locale routing configuration

### `frontend/src/i18n/routing.js`

```js
import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  // the two languages the site supports
  locales: ['hi', 'en'],
  // Hindi is the default — matches your "always default to Hindi" decision
  defaultLocale: 'hi',
});
```

## 3. Root layout

`frontend/src/app/layout.js` exists.

### `frontend/src/app/layout.js`

```js
export const metadata = {
  title: "Rural Women Helper",
  description:
    "Learn skills, connect with your community, find help — all in one place.",
};

export default function RootLayout({ children }) {
  return children;
}
```

## 4. Locale layout

### `frontend/src/app/[locale]/layout.js`

```js
import { NextIntlClientProvider } from 'next-intl';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { Mukta } from 'next/font/google';
import '../globals.scss';

import Navbar from '@/components/Navbar/Navbar';
import { AuthProvider } from '@/context/AuthContext';
import getRequestConfig from '@/i18n/request.js';

// Mukta-only per the font decision — Rozha One dropped since its
// Devanagari support was unconfirmed and it fought the simple-theme goal.
// Devanagari subset added so Hindi text renders correctly.
// Both --font-body and --font-display point at Mukta, in case existing
// SCSS still references --font-display anywhere — headings differentiate
// via weight/size instead of a second typeface.
const mukta = Mukta({
  subsets: ['latin', 'devanagari'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-body',
});

export default async function LocaleLayout({ children, params }) {
  console.log(`LocaleLayout: top of function, params:`, params);
  const { locale } = await params;

  if (!routing.locales.includes(locale)) {
    notFound();
  }

  // Call the request config function directly to get the messages for the locale
  const { messages } = await getRequestConfig({
    requestLocale: Promise.resolve(locale)
  });

  console.log(`LocaleLayout: locale=${locale}, messages=`);
  console.log(messages);

  return (
    <html lang={locale} className={mukta.variable}>
      <body style={{ '--font-display': 'var(--font-body)' }}>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <AuthProvider>
            <Navbar />
            {children}
          </AuthProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
```

## 5. Root page

`frontend/src/app/page.js` does **not** exist.

## 6. Next.js configuration referencing next-intl or matching

### `frontend/next.config.mjs`

```js
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.js');

/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  reactCompiler: true,
};

export default withNextIntl(nextConfig);
```

The middleware matcher is not in `next.config.mjs`; it is defined in `frontend/proxy.js` above.
