"use client";

import Hero from "./components/Hero/Hero";
import HowToUse from "./components/HowToUse/HowToUse";
import PopularCourses from "./components/PopularCourses/PopularCourses";
import MarketShowcase from "./components/MarketShowcase/MarketShowcase";
import BuyerRequests from "./components/BuyerRequests/BuyerRequests";
import HomeCta from "./components/HomeCta/HomeCta";
import styles from "./Home.module.scss";

// Landing page — docs/design/landing-v1.md (locked 6 Dec 2026).
export default function Home() {
  return (
    <main className={styles.home}>
      <Hero />
      <HowToUse />
      <PopularCourses />
      <MarketShowcase />
      <BuyerRequests />
      <HomeCta />
    </main>
  );
}
