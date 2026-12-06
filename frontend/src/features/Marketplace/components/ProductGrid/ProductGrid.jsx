import ProductCard from "../ProductCard/ProductCard";
import styles from "./ProductGrid.module.scss";

// 2 columns on phones, 3–4 on wider screens. Items carry their own `seller`
// (marketplace list) or share one `seller` (shop page, more-from-shop).
export default function ProductGrid({ products, seller, skeletonCount = 0 }) {
  return (
    <ul className={styles.grid}>
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} seller={product.seller || seller} />
        </li>
      ))}
      {Array.from({ length: skeletonCount }, (_, i) => (
        <li key={`skeleton-${i}`} aria-hidden="true">
          <div className={styles.skeleton}>
            <div className={styles.skeletonMedia} />
            <div className={styles.skeletonLine} />
            <div className={`${styles.skeletonLine} ${styles.skeletonShort}`} />
          </div>
        </li>
      ))}
    </ul>
  );
}
