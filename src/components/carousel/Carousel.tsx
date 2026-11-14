import { BRAND } from "../../config/brand";
import { CarouselView } from "./CarouselView";
import type { Slide } from "./CarouselView";
import { useCarousel } from "./useCarousel";

const slides: Slide[] = [
  {
    eyebrow: "마음을 전하는 작은 매듭",
    title: "손끝에 담은 마음,\n당신의 일상에.",
    description: BRAND.subtitle,
    image: "images/knot-1.svg",
    link: "/products/product-1",
    linkText: "이달의 작품 만나기",
  },
  {
    eyebrow: "공방에서 전하는 소식",
    title: "천천히 엮고,\n정성껏 보내드립니다.",
    description: "제작·배송 안내와 공방 소식을 확인해 주세요.",
    image: "images/knot-4.svg",
    link: "/?notice=1",
    linkText: "배송 안내 보기",
  },
  {
    eyebrow: "자연에서 고른 색",
    title: "당신의 하루에\n작은 숲 하나.",
    description: "오래 곁에 두고 싶은, 편안한 자연의 빛.",
    image: "images/knot-2.svg",
    link: "/products/product-2",
    linkText: "작품 자세히 보기",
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
