import Image from "next/image";
import { Check } from "lucide-react";
import styles from "./AuthSplit.module.scss";

// Two-column auth page shell (docs/design/login-v1.md): form column on cream + indigo panel.
// `side` = { title, perks: string[], photo: { src, alt }, card?: { item, shop } }.
// The global Navbar/Footer come from the locale layout.
export default function AuthSplit({ children, side, wide = false }) {
  return (
    <div className={styles.page}>
      <section className={styles.formSide}>
        <div className={`${styles.formColumn} ${wide ? styles.formColumnWide : ""}`}>{children}</div>
      </section>

      <aside className={styles.side}>
        <div className={styles.sideColumn}>
          <div className={styles.photoWrap}>
            <Image src={side.photo.src} alt={side.photo.alt} fill sizes="(max-width: 859px) 1px, 480px" className={styles.photo} />
            {side.card && (
              <div className={styles.floatCard}>
                <Image src="/images/home/mango-pickle.jpg" alt="" width={56} height={56} className={styles.floatThumb} />
                <div className={styles.floatText}>
                  <span className={styles.floatItem}>{side.card.item}</span>
                  <span className={styles.floatShop}>{side.card.shop}</span>
                </div>
                <span className={styles.chip}>WhatsApp</span>
              </div>
            )}
          </div>

          <h2 className={styles.sideTitle}>{side.title}</h2>
          <ul className={styles.perks}>
            {side.perks.map((perk) => (
              <li key={perk} className={styles.perk}>
                <span className={styles.perkIcon} aria-hidden="true">
                  <Check size={16} strokeWidth={3} />
                </span>
                {perk}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
