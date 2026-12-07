import { useTranslations } from "next-intl";
import { PHOTO_CREDITS } from "./data/credits.data";
import styles from "./Credits.module.scss";

// /credits — attribution for the Wikimedia Commons photos (CC BY / CC BY-SA need it).
export default function Credits() {
  const t = useTranslations("home.credits");

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t("title")}</h1>
      <p className={styles.lead}>{t("lead")}</p>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">{t("photo")}</th>
              <th scope="col">{t("author")}</th>
              <th scope="col">{t("license")}</th>
            </tr>
          </thead>
          <tbody>
            {PHOTO_CREDITS.map((c) => (
              <tr key={c.file}>
                <td>
                  <a href={c.source} target="_blank" rel="noopener noreferrer">
                    {c.title}
                  </a>
                </td>
                <td>{c.author}</td>
                <td>
                  {c.licenseUrl ? (
                    <a href={c.licenseUrl} target="_blank" rel="noopener noreferrer">
                      {c.license}
                    </a>
                  ) : (
                    c.license
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
