import styles from '@/app/(app)/statistics/styles.module.css';

interface StatisticCardTypes {
  title: string;
  body: number | string;
  imgSrc: string;
}

function StatisticCard({ title, body, imgSrc }: StatisticCardTypes) {
  return (
    <section className={`panel ${styles.card}`}>
      <div className={styles.cardText}>
        <h2>{title}</h2>
        <p title={String(body)}>{body || 'None yet'}</p>
      </div>
      {imgSrc && <img src={imgSrc} loading="lazy" alt="" />}
    </section>
  );
}

export { StatisticCard };
