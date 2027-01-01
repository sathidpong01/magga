import { SkeletonLine } from "@/app/components/ui/PageSkeletons";
import styles from "./page.module.css";

export default function Loading() {
  return (
    <div className={styles.root} data-skeleton="mcp-drafts">
      <header className={styles.header}>
        <h1>
          <SkeletonLine width={280} height={56} />
        </h1>
        <SkeletonLine width={88} height={46} />
      </header>
      <nav className={styles.tabs} aria-label="กำลังโหลดตัวกรองสถานะ">
        {[72, 110, 110, 100, 88].map((w, i) => (
          <SkeletonLine key={i} width={w} height={48} />
        ))}
      </nav>
      <div className={styles.workspace}>
        <aside className={styles.list}>
          <h2>
            <SkeletonLine width={180} height={26} />
          </h2>
          <div className="flex flex-col gap-2.5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className={styles.item}>
                <div className="flex flex-col gap-2">
                  <SkeletonLine width={100} height={20} />
                  <SkeletonLine height={24} />
                  <SkeletonLine width="70%" height={20} />
                </div>
              </div>
            ))}
          </div>
        </aside>
        <section className={styles.detail}>
          <div className="flex min-h-[560px] flex-col gap-4">
            <SkeletonLine width="70%" height={36} />
            <SkeletonLine width="45%" height={22} />
            <SkeletonLine height={120} />
            <SkeletonLine height={120} />
            <SkeletonLine height={80} />
          </div>
        </section>
      </div>
    </div>
  );
}
