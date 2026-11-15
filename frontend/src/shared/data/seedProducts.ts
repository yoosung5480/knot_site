import type { Color, Product, Category } from "../domain/types.ts";

const samples: [string, Category, Color, number, number, string][] = [
  [
    "붉은 인연, 생쪽매듭",
    "노리개",
    "빨강",
    42000,
    5,
    "소중한 마음을 한 올씩 엮었습니다.",
  ],
  [
    "숲의 결, 매듭 키링",
    "키링",
    "초록",
    24000,
    8,
    "매일의 가방에 작은 숲을 달아보세요.",
  ],
  [
    "고요한 물빛, 가락지 팔찌",
    "팔찌",
    "파랑",
    32000,
    3,
    "손목 위로 이어지는 차분한 빛.",
  ],
  [
    "달빛 아래, 나비매듭",
    "장식",
    "아이보리",
    38000,
    4,
    "공간에 은은한 온기를 더하는 작은 매듭.",
  ],
  [
    "분홍빛 안부, 매듭 키링",
    "키링",
    "분홍",
    22000,
    0,
    "소중한 사람에게 건네는 다정한 안부.",
  ],
  [
    "작은 소망, 전통 노리개",
    "노리개",
    "빨강",
    56000,
    2,
    "오래된 아름다움을 오늘의 곁에.",
  ],
];

export const seedProducts: Product[] = samples.map(
  ([name, category, color, price, stock, summary], index) => ({
    id: `product-${index + 1}`,
    name,
    category,
    color,
    price,
    stock,
    summary,
    image: `images/knot-${index + 1}.svg`,
    material: "매듭실 · 장식 부자재",
    size: "전체 길이 약 18cm (예시)",
    shipping: "결제 후 3~5일 이내 출고",
    care: "물과 강한 마찰을 피하고, 부드러운 천으로 가볍게 닦아주세요.",
    hidden: false,
    blocks: [
      {
        id: `story-${index + 1}`,
        type: "text",
        content:
          "실을 고르고, 매듭을 맺고, 다시 모양을 다듬습니다.\n손끝에서 수없이 오간 시간은 작은 매듭 안에 고스란히 남습니다.",
      },
      {
        id: `photo-${index + 1}`,
        type: "image",
        content: `images/knot-${index + 1}.svg`,
      },
      {
        id: `ending-${index + 1}`,
        type: "text",
        content:
          "가까이 볼수록, 오래 곁에 두고 싶은.\n우리의 오래된 아름다움을 일상 속에서 편안하게 만나보세요.",
      },
    ],
  }),
);
