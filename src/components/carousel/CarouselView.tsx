import { Link } from "react-router";
import { assetUrl } from "../../lib/format";
import type { useCarousel } from "./useCarousel";
import styles from "./Carousel.module.css";

export interface Slide {
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  link: string;
  linkText: string;
}

interface Props {
  slide: Slide;
  count: number;
  model: ReturnType<typeof useCarousel>;
}

export function CarouselView({ slide, count, model }: Props) {
  return (
    <section
      className={styles.hero}
      aria-label="추천 작품과 공방 소식"
      onMouseEnter={() => model.onHover(true)}
      onMouseLeave={() => model.onHover(false)}
      onFocusCapture={() => model.onFocus(true)}
      onBlurCapture={() => model.onFocus(false)}
    >
      <div className={styles.copy}>
        <p className={styles.eyebrow}>{slide.eyebrow}</p>
        <h1>{slide.title}</h1>
        <p className={styles.description}>{slide.description}</p>
        <Link to={slide.link} className={styles.link}>
          {slide.linkText} ↗
        </Link>
      </div>
      <img src={assetUrl(slide.image)} alt="" className={styles.image} />
      <div className={styles.controls}>
        <span>
          {String(model.index + 1).padStart(2, "0")} /{" "}
          {String(count).padStart(2, "0")}
        </span>
        <button type="button" onClick={model.previous} aria-label="이전 배너">
          ←
        </button>
        <button type="button" onClick={model.next} aria-label="다음 배너">
          →
        </button>
        <button
          type="button"
          onClick={model.togglePause}
          aria-label={model.paused ? "자동 재생" : "자동 재생 정지"}
        >
          {model.paused ? "▶" : "Ⅱ"}
        </button>
      </div>
    </section>
  );
}
