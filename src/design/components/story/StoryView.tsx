import { useId } from "react";
import type { DescriptionBlock } from "../../../behavior/contracts";
import { assetUrl } from "../../lib/format";
import styles from "./Story.module.css";

interface Props {
  pages: DescriptionBlock[][];
  activePage: number;
  onPageChange(index: number): void;
  title: string;
}

/** 평문과 사진만 표시합니다. 판매자 입력을 HTML로 실행하지 않습니다. */
export function StoryView({ pages, activePage, onPageChange, title }: Props) {
  const pageId = useId();
  const count = Math.max(1, pages.length);
  const index = Number.isInteger(activePage)
    ? Math.min(Math.max(0, activePage), count - 1)
    : 0;
  const blocks = pages[index] ?? [];
  const hasContent = blocks.some((block) => block.content.trim());

  return (
    <div className={styles.story}>
      {count > 1 && (
        <nav
          className={styles.pagination}
          aria-label={`${title} 이야기 페이지`}
        >
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onPageChange(index - 1)}
            aria-controls={pageId}
          >
            ← 이전 장
          </button>
          <span aria-live="polite">
            {index + 1} / {count}장
          </span>
          <button
            type="button"
            disabled={index === count - 1}
            onClick={() => onPageChange(index + 1)}
            aria-controls={pageId}
          >
            다음 장 →
          </button>
        </nav>
      )}
      <div
        className={styles.page}
        id={pageId}
        aria-label={`${title} 이야기 ${index + 1}장`}
      >
        {!hasContent && (
          <p className={styles.empty}>이야기를 준비하고 있습니다.</p>
        )}
        {blocks.map((block, position) => {
          if (!block.content.trim() || block.type === "page-break") return null;
          const className = `${styles.block} ${block.width === "half" ? styles.half : styles.full} ${styles[block.align ?? "left"]}`;
          return block.type === "text" ? (
            <p key={block.id} className={className}>
              {block.content}
            </p>
          ) : (
            <figure key={block.id} className={className}>
              <img
                src={assetUrl(block.content)}
                alt={`${title} 이야기 사진 ${position + 1}`}
                loading="lazy"
              />
            </figure>
          );
        })}
      </div>
    </div>
  );
}
