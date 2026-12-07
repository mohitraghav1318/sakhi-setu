export const metadata = {
  title: "सखी सेतु · Sakhi Setu",
  description:
    "Free Hindi video courses and a marketplace for Self Help Group women.",
  // PWA (manifest is src/app/manifest.js).
  appleWebApp: {
    capable: true,
    title: "Sakhi Setu",
    statusBarStyle: "default",
  },
  // Exporting `icons` turns off Next's automatic <link> for app/icon.svg,
  // so the favicon is listed here explicitly (the file still serves /icon.svg).
  icons: {
    icon: { url: "/icon.svg", type: "image/svg+xml" },
    apple: "/icons/icon-192.png",
  },
};

// Next 14+: themeColor belongs in `viewport`, not `metadata` (deprecated there).
export const viewport = {
  themeColor: "#24446b",
};

export default function RootLayout({ children }) {
  return children;
}
