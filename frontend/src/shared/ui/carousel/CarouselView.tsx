import type { useCarousel } from "./useCarousel";
import styles from "./Carousel.module.css";

export interface Slide {
  eyebrow: string;
  title: string;
  description: string;
  caption: string;
  linkText: string;
}
interface Props {
  slide: Slide;
  count: number;
  model: ReturnType<typeof useCarousel>;
}

export function CarouselView({ slide, count, model }: Props) {
  function scrollToWorks() {
    document.getElementById("works")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  }
  return (
    <section
      className={styles.hero}
      aria-label="공방의 전시 소개"
      onMouseEnter={() => model.onHover(true)}
      onMouseLeave={() => model.onHover(false)}
      onFocusCapture={() => model.onFocus(true)}
      onBlurCapture={() => model.onFocus(false)}
    >
      <div className={styles.copy}>
        <p className={styles.eyebrow}>{slide.eyebrow}</p>
        <h1>{slide.title}</h1>
        <p className={styles.description}>{slide.description}</p>
        <button type="button" onClick={scrollToWorks} className={styles.link}>
          {slide.linkText}
          <span aria-hidden="true">↓</span>
        </button>
        <div className={styles.controls} aria-label="전시 소개 넘기기">
          <span
            className={styles.progress}
            aria-label={`전시 소개 ${model.index + 1} / ${count}`}
          >
            {String(model.index + 1).padStart(2, "0")}{" "}
            <span aria-hidden="true">/</span> {String(count).padStart(2, "0")}
          </span>
          <button
            type="button"
            onClick={model.previous}
            aria-label="이전 전시 소개"
          >
            ←
          </button>
          <button
            type="button"
            onClick={model.next}
            aria-label="다음 전시 소개"
          >
            →
          </button>
          <button
            type="button"
            onClick={model.togglePause}
            aria-label={model.paused ? "자동 재생" : "자동 재생 정지"}
          >
            {model.paused ? "재생" : "멈춤"}
          </button>
        </div>
      </div>
      <div className={styles.aside}>
        <div className={styles.motif} aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        <p className={styles.caption}>{slide.caption}</p>
      </div>
    </section>
  );
}
