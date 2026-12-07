// Static content for the home page (docs/design/landing-v1.md).
// Text lives in src/messages/{hi,en}/home.json; this file holds only non-text config.

export const HERO_PROOF_PHOTOS = [
  "/images/home/mango-pickle.jpg",
  "/images/home/honey.jpg",
  "/images/home/bamboo-basket.jpg",
  "/images/home/kulhad.jpg",
];

// "How to use" tabs. Keys match home.how.tabs / home.how.panels in the messages.
export const HOW_TABS = [
  { key: "learn", photo: "/images/home/kulhad-making.jpg", href: "/courses" },
  { key: "sell", photo: "/images/home/mango-pickle.jpg", href: "/my-shop" },
  { key: "buy", photo: "/images/home/dupatta-stall.jpg", href: "/marketplace" },
];
export const HOW_STEPS = ["s1", "s2", "s3"];

export const CTA_PHOTOS = [
  "/images/home/cushion-covers.jpg",
  "/images/home/kulhad.jpg",
  "/images/home/fruit-basket.jpg",
  "/images/home/lemon-pickle.jpg",
];

export const HOME_LIMITS = { courses: 4, products: 8, requests: 4 };

// Set this to the real support address to show the "write to us" button in the footer.
export const SUPPORT_EMAIL = "";
