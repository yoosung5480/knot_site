import { CarouselView } from "./CarouselView";
import type { Slide } from "./CarouselView";
import { useCarousel } from "./useCarousel";

const slides: Slide[] = [
  {
    eyebrow: "정담은청 · 전통 매듭 공방",
    title: "한 올의 시간,\n오래 머무는 마음.",
    description:
      "실을 고르고, 천천히 엮고.\n손끝에서 피어난 작은 세계를 감상해 보세요.",
    caption: "실과 실 사이에, 마음을 잇습니다.",
    linkText: "작품 감상하기",
  },
  {
    eyebrow: "일상에 놓는, 작은 아름다움",
    title: "서두르지 않고,\n가까이 들여다보기.",
    description:
      "모양과 빛깔 너머, 작품에 담긴 이야기.\n마음에 닿는 매듭을 천천히 찾아보세요.",
    caption: "오래 곁에 두고 싶은, 손으로 만든 것들.",
    linkText: "이야기 만나기",
  },
];

export function Carousel() {
  const model = useCarousel(slides.length);
  return (
    <CarouselView
      model={model}
      slide={slides[model.index]}
      count={slides.length}
    />
  );
}
