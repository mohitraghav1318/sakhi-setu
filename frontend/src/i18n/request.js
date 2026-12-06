import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';
import fs from 'fs';
import path from 'path';

// list every message file here as we add new ones —
// each filename becomes the namespace key components use,
// e.g. useTranslations('register') reads from register.json
const namespaces = ['common', 'occupations', 'states', 'register', 'dashboard', 'adminCourses', 'courses', 'community', 'login', 'home', 'myShop', 'units', 'marketplace', 'buyRequests', 'adminMarketplace', 'apiErrors'];

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;

  if (!locale || !routing.locales.includes(locale)) {
    locale = routing.defaultLocale;
  }

  // load and merge all namespace files for this locale into one object
  const messages = {};
  for (const ns of namespaces) {
    const filePath = path.join(process.cwd(), 'src', 'messages', locale, `${ns}.json`);
    try {
      const fileContent = fs.readFileSync(filePath, 'utf8');
      const nsMessages = JSON.parse(fileContent);
      messages[ns] = nsMessages;
    } catch (error) {
      console.error(`request.js: failed to load namespace ${ns} for locale ${locale}:`, error);
      messages[ns] = {};
    }
  }

  return { locale, messages };
});
