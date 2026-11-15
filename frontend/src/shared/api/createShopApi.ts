import { CATEGORIES, COLORS } from "../domain/types.ts";
import { isDescriptionBlock } from "../domain/validation.ts";
import type {
  CartLine,
  DeliveryInfo,
  Order,
  OrderLine,
  PaymentOutcome,
  Product,
  ProductInput,
  ShopState,
} from "../domain/types.ts";
import type { ShopStorage } from "./storage.ts";

/** 주문 API에 전달하는 값. 가격은 받지 않고 상품 데이터에서 확정합니다. */
interface OrderInput {
  items: CartLine[];
  delivery: DeliveryInfo;
  source: "cart" | "direct";
}

/** 개발 로그로 받는 한 건의 성공 요청·응답. HTTP 주소가 아닙니다. */
interface ApiTrace {
  operation: string;
  request: unknown;
  response: unknown;
}

/** API 객체의 생성 설정. storage는 저장소 객체이고 seed는 초기 상품입니다. */
interface ApiOptions {
  storage: ShopStorage;
  seed: Product[];
  onTrace?: (trace: ApiTrace) => void;
}

export const SHIPPING_FEE = 3000;

/**
 * 이 파일의 역할과 읽는 순서
 *
 * - ShopApi는 상품·재고·찜·장바구니·주문의 규칙을 가진 클래스입니다.
 * - 공개 메서드가 프런트에서 쓰는 API입니다. private 메서드는 내부 보조 기능입니다.
 * - 업무 규칙을 바꿀 때는 해당 공개 메서드를 읽으면 됩니다.
 * - 저장 위치는 storage.ts, 데이터 모양은 domain/types.ts, 입력·이동은 controllers의 책임입니다.
 * - 생성 함수 createShopApi()는 호환용이며 함수 묶음을 만들지 않고 ShopApi 인스턴스를 반환합니다.
 *
 * 주석의 JSON 표기 규칙
 *
 * - 인자가 여러 개면 이름을 붙인 JSON 객체로 설명합니다. 실제 호출은 메서드 시그니처를 따릅니다.
 * - Promise를 반환하는 API의 output JSON은 await 후 받는 성공 결과입니다.
 * - JSON 예시는 메서드별 독립 예시입니다. 실제 결과는 현재 상품·찜·장바구니·주문 상태에 따라 달라집니다.
 * - 함수·인스턴스·undefined는 JSON 값이 아니므로 각 주석에서 설명용 표기임을 명시합니다.
 * - 저장 실패는 성공 결과를 반환하지 않습니다. 공개 비동기 API의 오류는 Promise rejection입니다.
 * - 공개 메서드의 이름·인자·반환값은 기존 화면과의 계약이므로 임의로 바꾸지 않습니다.
 */
export class ShopApi {
  /** 실제 읽기·쓰기를 맡는 저장소 객체. 저장 위치 변경은 storage.ts에서 합니다. */
  private readonly storage: ShopStorage;
  /** 저장 자료가 없는 경우에 사용할 초기 상품 원본. */
  private readonly seed: Product[];
  /** 선택적으로 설정한 성공 요청·응답 기록 함수. */
  private readonly onTrace: ApiOptions["onTrace"];
  /** 화면과 업무 메서드가 공유하는 현재 ShopState. */
  private state: ShopState;
  /** 저장소에서 마지막으로 확인한 상태. */
  private lastLoaded: ShopState | null;
  /** 마지막으로 확인한 저장소 안내 문구. */
  private storageNotice: string;
  /** 변경 알림을 기다리는 소비자들의 함수 목록. */
  private readonly listeners = new Set<() => void>();
  /** 외부 저장소 구독을 끝낼 때 호출할 함수. 구독하지 않았으면 undefined. */
  private stopStorage: (() => void) | undefined;

  /**
   * ## input
   *
   * - storage: 저장소 객체. load/save는 필수, subscribe/getNotice는 선택 기능입니다.
   * - storage.load(): 저장한 ShopState 또는 null을 반환합니다.
   * - storage.save(next, previous?): 다음 상태를 저장하거나 저장 실패 예외를 던집니다.
   * - storage.subscribe(listener): 외부 변경 알림을 등록하고 해제 함수를 반환합니다.
   * - storage.getNotice(): 저장소 안내 문자열을 반환합니다.
   * - seed: 저장된 상태가 없을 때 사용할 Product 배열입니다. []도 가능합니다.
   * - onTrace: 선택적 성공 로그 콜백. { operation, request, response }를 받습니다.
   * - 함수는 JSON에 담을 수 없어 아래 [Function]은 설명용 표기입니다.
   *
   * ```json
   * {
   *   "storage": {
   *     "load": "[Function]",
   *     "save": "[Function]",
   *     "subscribe": "[Function: optional]",
   *     "getNotice": "[Function: optional]"
   *   },
   *   "seed": [],
   *   "onTrace": "[Function: optional]"
   * }
   * ```
   *
   * ## output
   *
   * - new ShopApi(options)의 결과는 ShopApi 객체입니다. 아래는 메서드 목록을 설명한 JSON이며 실제 데이터 응답은 아닙니다.
   * - type: 클래스 이름. publicMethods: 외부에서 호출할 공개 메서드 이름 목록입니다.
   *
   * ```json
   * {
   *   "type": "ShopApi",
   *   "publicMethods": [
   *     "getSnapshot",
   *     "getStorageNotice",
   *     "subscribe",
   *     "listProducts",
   *     "saveProduct",
   *     "toggleFavorite",
   *     "addToCart",
   *     "setCartQuantity",
   *     "createOrder",
   *     "payOrder"
   *   ]
   * }
   * ```
   *
   * ## 기능
   *
   * 상품·주문 규칙과 상태를 공유하는 독립적인 API 객체를 만듭니다. 분리해서 호출한 공개 메서드도 같은 객체의 상태를 사용한다는 기존 계약을 유지합니다.
   */
  constructor({ storage, seed, onTrace }: ApiOptions) {
    this.storage = storage;
    this.seed = seed;
    this.onTrace = onTrace;
    this.lastLoaded = storage.load();
    this.state = this.lastLoaded ?? this.initialState();
    this.storageNotice = storage.getNotice?.() ?? "";

    // 프런트가 메서드만 꺼내 호출해도 사용할 수 있도록 공개 API를 고정합니다.
    this.getSnapshot = this.getSnapshot.bind(this);
    this.getStorageNotice = this.getStorageNotice.bind(this);
    this.subscribe = this.subscribe.bind(this);
    this.listProducts = this.listProducts.bind(this);
    this.saveProduct = this.saveProduct.bind(this);
    this.toggleFavorite = this.toggleFavorite.bind(this);
    this.addToCart = this.addToCart.bind(this);
    this.setCartQuantity = this.setCartQuantity.bind(this);
    this.createOrder = this.createOrder.bind(this);
    this.payOrder = this.payOrder.bind(this);
    this.synchronize = this.synchronize.bind(this);
  }

  /**
   * ## input
   *
   * - 인자 없음. 아래 {}는 입력이 없다는 설명용 표기입니다.
   *
   * ```json
   * {}
   * ```
   *
   * ## output
   *
   * - products: 숨긴 상품까지 포함한 전체 Product 배열입니다.
   * - favorites: 찜한 상품 ID 문자열 배열입니다.
   * - cart: { productId, quantity } 배열입니다.
   * - orders: 주문 배열입니다. 주문의 상세 필드는 createOrder 주석을 참고합니다.
   * - 현재 내부 상태의 참조입니다. 직접 수정하지 말고 변경 API를 사용합니다.
   * - 상태가 바뀌지 않았을 때는 같은 참조를 반환합니다.
   *
   * ```json
   * {
   *   "products": [],
   *   "favorites": [],
   *   "cart": [],
   *   "orders": []
   * }
   * ```
   *
   * ## 기능
   *
   * 화면과 컨트롤러에 현재 상점 상태를 제공합니다.
   */
  getSnapshot(): ShopState {
    return this.state;
  }

  /**
   * ## input
   *
   * - 인자 없음.
   *
   * ```json
   * {}
   * ```
   *
   * ## output
   *
   * - 저장소의 안내 문자열입니다. 안내가 없으면 빈 문자열입니다.
   *
   * ```json
   * ""
   * ```
   *
   * ## 기능
   *
   * 저장 불가·자료 복구 등 사용자에게 보여줄 저장소 안내를 제공합니다.
   */
  getStorageNotice(): string {
    return this.storage.getNotice?.() ?? "";
  }

  /**
   * ## input
   *
   * - listener: 상태 변경 시 호출할 함수. 인자는 없고 반환값은 사용하지 않습니다.
   * - 실제 호출: subscribe(listener). 아래 함수 문자열은 설명용 표기입니다.
   *
   * ```json
   * {
   *   "listener": "[Function]"
   * }
   * ```
   *
   * ## output
   *
   * - 실제 반환값은 구독 해제 함수입니다. 아래 문자열은 JSON 응답이 아닌 설명용 표기입니다.
   * - 반환한 함수를 호출하면 이 listener의 구독이 해제됩니다.
   *
   * ```json
   * {
   *   "unsubscribe": "[Function]"
   * }
   * ```
   *
   * ## 기능
   *
   * React와 다른 소비자가 상점 상태의 변경을 구독할 수 있게 합니다. 해제 함수 반환은 기존 React 연결에 필요한 공개 계약입니다.
   */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    if (!this.stopStorage && this.storage.subscribe) {
      this.stopStorage = this.storage.subscribe(this.synchronize);
      this.synchronize();
    }
    return this.unsubscribe.bind(this, listener);
  }

  /**
   * ## input
   *
   * - 인자 없음.
   *
   * ```json
   * {}
   * ```
   *
   * ## output
   *
   * - 숨김 상태가 아닌 Product 배열입니다. 품절 상품도 포함합니다.
   * - 각 상품의 필드는 saveProduct 출력 설명과 같습니다.
   *
   * ```json
   * [
   *   {
   *     "id": "product-1",
   *     "name": "붉은 인연, 생쪽매듭",
   *     "category": "노리개",
   *     "color": "빨강",
   *     "price": 42000,
   *     "stock": 5,
   *     "summary": "손으로 만든 매듭 작품",
   *     "image": "images/knot-1.svg",
   *     "material": "매듭실",
   *     "size": "약 18cm",
   *     "shipping": "결제 후 3~5일 이내 출고",
   *     "care": "물과 강한 마찰을 피해주세요.",
   *     "hidden": false,
   *     "blocks": [
   *       {
   *         "id": "story-1",
   *         "type": "text",
   *         "content": "작품에 담긴 이야기",
   *         "align": "left",
   *         "width": "full"
   *       }
   *     ]
   *   }
   * ]
   * ```
   *
   * ## 기능
   *
   * 공개 전시 가능한 상품 목록을 제공합니다.
   */
  async listProducts(): Promise<Product[]> {
    const payload = this.prepareInput({});
    const products = this.state.products.filter((item) => !item.hidden);
    return this.completeResponse("products.list", payload, products);
  }

  /**
   * ## input
   *
   * - 실제 호출: saveProduct(input, id?). 아래 JSON은 두 인자를 이름으로 묶은 예시입니다.
   * - input: 아래 필드를 모두 가진 ProductInput입니다. 부분 수정 API가 아닙니다.
   * - id: 수정할 상품 ID. 새로 등록할 때는 인자를 생략합니다.
   * - name: 작품 이름. 예: "붉은 인연, 생쪽매듭". 공백 이름은 허용하지 않습니다.
   * - category / color: 허용 카테고리·색상. 예: "노리개" / "빨강".
   * - price: 원 단위 판매가. 1~100,000,000 정수. 예: 42000.
   * - stock: 남은 수량. 0~100,000 정수. 예: 5.
   * - summary: 짧은 소개, image: 대표 이미지 주소 또는 data URL.
   * - material / size: 재료·크기 설명. shipping / care: 배송·관리 안내.
   * - hidden: true이면 공개·구매 대상에서 제외. 예: false.
   * - blocks: 이야기 배열. 각 원소의 id는 중복 없는 문자열입니다.
   * - blocks[].type: "text" / "image" / "page-break".
   * - blocks[].content: 평문·이미지 주소. 페이지 구분은 빈 문자열도 가능합니다.
   * - blocks[].align / width: 선택적 정렬(left/center/right)·폭(full/half).
   *
   * ```json
   * {
   *   "input": {
   *     "name": "붉은 인연, 생쪽매듭",
   *     "category": "노리개",
   *     "color": "빨강",
   *     "price": 42000,
   *     "stock": 5,
   *     "summary": "손으로 만든 매듭 작품",
   *     "image": "images/knot-1.svg",
   *     "material": "매듭실",
   *     "size": "약 18cm",
   *     "shipping": "결제 후 3~5일 이내 출고",
   *     "care": "물과 강한 마찰을 피해주세요.",
   *     "hidden": false,
   *     "blocks": [
   *       {
   *         "id": "story-1",
   *         "type": "text",
   *         "content": "작품에 담긴 이야기",
   *         "align": "left",
   *         "width": "full"
   *       }
   *     ]
   *   },
   *   "id": "product-1"
   * }
   * ```
   *
   * ## output
   *
   * - 저장된 Product 객체입니다. Promise 완료 후 받습니다.
   * - id: 유지된 기존 ID 또는 새로 발급한 UUID입니다.
   * - name: 앞뒤 공백을 제거한 이름입니다. 나머지는 input의 같은 필드입니다.
   * - name: 작품 이름. 예: "붉은 인연, 생쪽매듭". 공백 이름은 허용하지 않습니다.
   * - category / color: 허용 카테고리·색상. 예: "노리개" / "빨강".
   * - price: 원 단위 판매가. 1~100,000,000 정수. 예: 42000.
   * - stock: 남은 수량. 0~100,000 정수. 예: 5.
   * - summary: 짧은 소개, image: 대표 이미지 주소 또는 data URL.
   * - material / size: 재료·크기 설명. shipping / care: 배송·관리 안내.
   * - hidden: true이면 공개·구매 대상에서 제외. 예: false.
   * - blocks: 이야기 배열. 각 원소의 id는 중복 없는 문자열입니다.
   * - blocks[].type: "text" / "image" / "page-break".
   * - blocks[].content: 평문·이미지 주소. 페이지 구분은 빈 문자열도 가능합니다.
   * - blocks[].align / width: 선택적 정렬(left/center/right)·폭(full/half).
   *
   * ```json
   * {
   *   "id": "product-1",
   *   "name": "붉은 인연, 생쪽매듭",
   *   "category": "노리개",
   *   "color": "빨강",
   *   "price": 42000,
   *   "stock": 5,
   *   "summary": "손으로 만든 매듭 작품",
   *   "image": "images/knot-1.svg",
   *   "material": "매듭실",
   *   "size": "약 18cm",
   *   "shipping": "결제 후 3~5일 이내 출고",
   *   "care": "물과 강한 마찰을 피해주세요.",
   *   "hidden": false,
   *   "blocks": [
   *     {
   *       "id": "story-1",
   *       "type": "text",
   *       "content": "작품에 담긴 이야기",
   *       "align": "left",
   *       "width": "full"
   *     }
   *   ]
   * }
   * ```
   *
   * ## 기능
   *
   * 상품을 새로 등록하거나 기존 상품을 수정합니다. 잘못된 값과 없는 상품 수정을 거부하고, 숨긴 상품은 찜에서 제외합니다.
   */
  async saveProduct(input: ProductInput, id?: string): Promise<Product> {
    const payload = this.prepareInput({ input, id: id ?? null });
    const productInput = payload.input;
    const productId = payload.id;
    validateProduct(productInput);
    if (
      productId &&
      !this.state.products.some((item) => item.id === productId)
    ) {
      throw new Error("수정할 작품을 찾을 수 없습니다.");
    }
    const product: Product = {
      ...productInput,
      name: productInput.name.trim(),
      id: productId ?? crypto.randomUUID(),
    };
    const products = productId
      ? this.state.products.map((item) =>
          item.id === productId ? product : item,
        )
      : [product, ...this.state.products];
    const favorites = product.hidden
      ? this.state.favorites.filter((favoriteId) => favoriteId !== product.id)
      : this.state.favorites;
    this.commit({ ...this.state, products, favorites });
    return this.completeResponse("products.save", payload, product);
  }

  /**
   * ## input
   *
   * - productId: 공개 상품의 ID 문자열. 실제 호출: toggleFavorite(productId).
   *
   * ```json
   * {
   *   "productId": "product-1"
   * }
   * ```
   *
   * ## output
   *
   * - 변경 후 찜한 상품 ID의 전체 배열입니다. 이미 찜한 ID였다면 제외됩니다.
   *
   * ```json
   * [
   *   "product-1"
   * ]
   * ```
   *
   * ## 기능
   *
   * 상품을 찜에 추가하거나 찜을 해제합니다. 없는 상품·숨긴 상품은 거부합니다.
   */
  async toggleFavorite(productId: string): Promise<string[]> {
    const payload = this.prepareInput({ productId });
    this.findAvailableProduct(payload.productId);
    const favorites = this.state.favorites.includes(payload.productId)
      ? this.state.favorites.filter((id) => id !== payload.productId)
      : [...this.state.favorites, payload.productId];
    this.commit({ ...this.state, favorites });
    return this.completeResponse("favorites.toggle", payload, favorites);
  }

  /**
   * ## input
   *
   * - productId: 담을 공개 상품의 ID.
   * - quantity: 추가할 수량. 1 이상의 안전한 정수이며 생략하면 1입니다.
   * - 실제 호출: addToCart(productId, quantity?).
   *
   * ```json
   * {
   *   "productId": "product-1",
   *   "quantity": 2
   * }
   * ```
   *
   * ## output
   *
   * - 장바구니 전체 배열입니다. productId는 상품 ID, quantity는 합산된 최종 수량입니다.
   *
   * ```json
   * [
   *   {
   *     "productId": "product-1",
   *     "quantity": 2
   *   }
   * ]
   * ```
   *
   * ## 기능
   *
   * 장바구니에 상품을 담습니다. 같은 상품은 수량을 합치고 재고 초과를 거부합니다.
   */
  async addToCart(productId: string, quantity = 1): Promise<CartLine[]> {
    const payload = this.prepareInput({ productId, quantity });
    assertQuantity(payload.quantity);
    const product = this.findAvailableProduct(payload.productId);
    const current = this.state.cart.find(
      (item) => item.productId === payload.productId,
    );
    const nextQuantity = (current?.quantity ?? 0) + payload.quantity;
    if (nextQuantity > product.stock) {
      throw new Error("장바구니 수량이 남은 재고를 초과합니다.");
    }
    const cart = current
      ? this.state.cart.map((item) =>
          item.productId === payload.productId
            ? { ...item, quantity: nextQuantity }
            : item,
        )
      : [
          ...this.state.cart,
          { productId: payload.productId, quantity: payload.quantity },
        ];
    this.commit({ ...this.state, cart });
    return this.completeResponse("cart.add", payload, cart);
  }

  /**
   * ## input
   *
   * - productId: 장바구니에서 변경할 상품 ID.
   * - quantity: 추가량이 아니라 최종 수량입니다. 0은 삭제, 양수는 재고 이내 정수입니다.
   * - 실제 호출: setCartQuantity(productId, quantity).
   *
   * ```json
   * {
   *   "productId": "product-1",
   *   "quantity": 0
   * }
   * ```
   *
   * ## output
   *
   * - 변경 후 장바구니 전체 배열입니다. 아래는 유일한 상품을 삭제한 예시입니다.
   * - 남은 원소가 있으면 각각 productId와 quantity를 가집니다.
   *
   * ```json
   * []
   * ```
   *
   * ## 기능
   *
   * 장바구니 수량을 바꾸거나 상품을 삭제합니다. 없는 행을 새로 만들지는 않으며, 숨긴 상품도 수량 0으로 삭제할 수 있습니다.
   */
  async setCartQuantity(
    productId: string,
    quantity: number,
  ): Promise<CartLine[]> {
    const payload = this.prepareInput({ productId, quantity });
    if (payload.quantity !== 0) {
      assertQuantity(payload.quantity);
      const product = this.findAvailableProduct(payload.productId);
      if (payload.quantity > product.stock)
        throw new Error("남은 재고를 초과했습니다.");
    }
    const cart =
      payload.quantity === 0
        ? this.state.cart.filter((item) => item.productId !== payload.productId)
        : this.state.cart.map((item) =>
            item.productId === payload.productId
              ? { ...item, quantity: payload.quantity }
              : item,
          );
    this.commit({ ...this.state, cart });
    return this.completeResponse("cart.quantity", payload, cart);
  }

  /**
   * ## input
   *
   * - items: 주문할 { productId, quantity } 배열입니다. 같은 ID는 수량을 합칩니다.
   * - delivery.recipient: 받는 분. phone: 연락처. address: 주소. 모두 공백이 아닌 값이 필요합니다.
   * - source: "cart"는 장바구니 주문, "direct"는 바로 구매입니다.
   * - 가격·상품명·합계는 입력받지 않습니다. API가 현재 상품을 기준으로 확정합니다.
   *
   * ```json
   * {
   *   "items": [
   *     {
   *       "productId": "product-1",
   *       "quantity": 2
   *     }
   *   ],
   *   "delivery": {
   *     "recipient": "홍길동",
   *     "phone": "010-0000-0000",
   *     "address": "테스트용 예시 주소"
   *   },
   *   "source": "cart"
   * }
   * ```
   *
   * ## output
   *
   * - id: 주문 식별 문자열. 실제 신규 주문에서는 UUID를 발급합니다.
   * - items: 주문 품목 배열. productId는 상품 ID, quantity는 합산 수량입니다.
   * - items[].name / unitPrice: 주문 생성 시점의 상품명·원 단위 단가입니다.
   * - delivery.recipient / phone / address: 받는 분·연락처·주소입니다.
   * - subtotal: 상품 합계. shippingFee: 배송비 3000. total: 두 금액의 합계.
   * - status: pending / paid / failed / cancelled 중 하나입니다.
   * - source: cart(장바구니 주문) 또는 direct(바로 구매)입니다.
   * - createdAt: ISO 형식의 주문 생성 시각입니다.
   *
   * ```json
   * {
   *   "id": "e1bb4200-0000-4000-8000-000000000001",
   *   "items": [
   *     {
   *       "productId": "product-1",
   *       "quantity": 2,
   *       "name": "붉은 인연, 생쪽매듭",
   *       "unitPrice": 42000
   *     }
   *   ],
   *   "delivery": {
   *     "recipient": "홍길동",
   *     "phone": "010-0000-0000",
   *     "address": "테스트용 예시 주소"
   *   },
   *   "subtotal": 84000,
   *   "shippingFee": 3000,
   *   "total": 87000,
   *   "status": "pending",
   *   "source": "cart",
   *   "createdAt": "2026-11-15T00:00:00.000Z"
   * }
   * ```
   *
   * ## 기능
   *
   * 배송 필수값·상품·수량·재고를 확인해 결제 대기 주문을 만듭니다. 주문 시점 가격을 보존하며 이 단계에서는 재고를 예약·차감하지 않습니다.
   */
  async createOrder(input: OrderInput): Promise<Order> {
    const payload = this.prepareInput(input);
    const { recipient, address, phone } = payload.delivery;
    if (!recipient.trim() || !address.trim() || !phone.trim()) {
      throw new Error("받는 분, 연락처, 주소를 모두 입력해 주세요.");
    }
    const items = this.checkedLines(payload.items);
    const subtotal = items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );
    const order: Order = {
      id: crypto.randomUUID(),
      items,
      delivery: payload.delivery,
      subtotal,
      shippingFee: SHIPPING_FEE,
      total: subtotal + SHIPPING_FEE,
      status: "pending",
      source: payload.source,
      createdAt: new Date().toISOString(),
    };
    this.commit({ ...this.state, orders: [order, ...this.state.orders] });
    return this.completeResponse("orders.create", payload, order);
  }

  /**
   * ## input
   *
   * - orderId: 기존 주문의 ID 문자열.
   * - outcome: "success" / "failure" / "cancel" 중 하나입니다.
   * - 실제 호출: payOrder(orderId, outcome).
   *
   * ```json
   * {
   *   "orderId": "e1bb4200-0000-4000-8000-000000000001",
   *   "outcome": "success"
   * }
   * ```
   *
   * ## output
   *
   * - id: 주문 식별 문자열. 실제 신규 주문에서는 UUID를 발급합니다.
   * - items: 주문 품목 배열. productId는 상품 ID, quantity는 합산 수량입니다.
   * - items[].name / unitPrice: 주문 생성 시점의 상품명·원 단위 단가입니다.
   * - delivery.recipient / phone / address: 받는 분·연락처·주소입니다.
   * - subtotal: 상품 합계. shippingFee: 배송비 3000. total: 두 금액의 합계.
   * - status: pending / paid / failed / cancelled 중 하나입니다.
   * - source: cart(장바구니 주문) 또는 direct(바로 구매)입니다.
   * - createdAt: ISO 형식의 주문 생성 시각입니다.
   * - success는 paid, failure는 failed, cancel은 cancelled로 기록합니다.
   * - 이미 pending이 아닌 주문은 기존 결과를 그대로 반환합니다.
   *
   * ```json
   * {
   *   "id": "e1bb4200-0000-4000-8000-000000000001",
   *   "items": [
   *     {
   *       "productId": "product-1",
   *       "quantity": 2,
   *       "name": "붉은 인연, 생쪽매듭",
   *       "unitPrice": 42000
   *     }
   *   ],
   *   "delivery": {
   *     "recipient": "홍길동",
   *     "phone": "010-0000-0000",
   *     "address": "테스트용 예시 주소"
   *   },
   *   "subtotal": 84000,
   *   "shippingFee": 3000,
   *   "total": 87000,
   *   "status": "paid",
   *   "source": "cart",
   *   "createdAt": "2026-11-15T00:00:00.000Z"
   * }
   * ```
   *
   * ## 기능
   *
   * 모의결제 결과를 주문에 반영합니다. 성공은 재고와 장바구니 주문 수량을 한 번만 차감하며, 실패·취소는 유지합니다. 실제 청구·결제사 승인은 수행하지 않습니다.
   */
  async payOrder(orderId: string, outcome: PaymentOutcome): Promise<Order> {
    const payload = this.prepareInput({ orderId, outcome });
    const order = this.state.orders.find((item) => item.id === payload.orderId);
    if (!order) throw new Error("주문을 찾을 수 없습니다.");
    if (order.status !== "pending") {
      return this.completeResponse("payments.simulate", payload, order);
    }
    const status =
      payload.outcome === "success"
        ? "paid"
        : payload.outcome === "failure"
          ? "failed"
          : "cancelled";
    const nextOrder: Order = { ...order, status };
    let products = this.state.products;
    let cart = this.state.cart;
    if (status === "paid") {
      this.checkedLines(order.items);
      products = this.state.products.map((product) => {
        const purchased = order.items.find(
          (item) => item.productId === product.id,
        );
        return purchased
          ? { ...product, stock: product.stock - purchased.quantity }
          : product;
      });
      if (order.source === "cart") {
        cart = this.state.cart
          .map((line) => {
            const purchased = order.items.find(
              (item) => item.productId === line.productId,
            );
            return {
              ...line,
              quantity: Math.max(0, line.quantity - (purchased?.quantity ?? 0)),
            };
          })
          .filter((line) => line.quantity > 0);
      }
    }
    this.commit({
      ...this.state,
      products,
      cart,
      orders: this.state.orders.map((item) =>
        item.id === order.id ? nextOrder : item,
      ),
    });
    return this.completeResponse("payments.simulate", payload, nextOrder);
  }

  // 아래는 내부 보조 메서드입니다. 프런트에서 직접 호출하는 공개 API가 아닙니다.

  /**
   * ## input
   *
   * - 인자 없음. 생성 설정의 seed를 사용합니다. 아래 예시는 seed가 빈 배열인 경우입니다.
   *
   * ```json
   * {}
   * ```
   *
   * ## output
   *
   * - products: 숨긴 상품까지 포함한 전체 Product 배열입니다.
   * - favorites: 찜한 상품 ID 문자열 배열입니다.
   * - cart: { productId, quantity } 배열입니다.
   * - orders: 주문 배열입니다. 주문의 상세 필드는 createOrder 주석을 참고합니다.
   *
   * ```json
   * {
   *   "products": [],
   *   "favorites": [],
   *   "cart": [],
   *   "orders": []
   * }
   * ```
   *
   * ## 기능
   *
   * 저장된 자료가 없을 때 사용할 초기 상점 상태를 제공합니다.
   */
  private initialState(): ShopState {
    return {
      products: cloneJson(this.seed),
      favorites: [],
      cart: [],
      orders: [],
    };
  }

  /**
   * ## input
   *
   * - 인자 없음. 연결된 storage의 현재 상태·안내를 대상으로 합니다.
   *
   * ```json
   * {}
   * ```
   *
   * ## output
   *
   * - 반환값은 undefined입니다. JSON으로 표현할 수 없어 아래 null은 설명용 표기입니다. 실제로 null을 반환하지 않습니다.
   * - 실패하면 예외를 던집니다.
   *
   * ```json
   * null
   * ```
   *
   * ## 기능
   *
   * 다른 탭 등에서 확정된 최신 상태와 저장 안내를 구독자에게 제공합니다. 변경이 없으면 기존 스냅샷을 유지합니다.
   */
  private synchronize(): void {
    const loaded = this.storage.load();
    const notice = this.storage.getNotice?.() ?? "";
    if (loaded === this.lastLoaded && notice === this.storageNotice) return;
    this.lastLoaded = loaded;
    this.storageNotice = notice;
    this.state = loaded ? { ...loaded } : this.initialState();
    this.listeners.forEach((notify) => notify());
  }

  /**
   * ## input
   *
   * - listener: subscribe()에 전달했던 동일한 함수. 아래 함수 문자열은 설명용 표기입니다.
   *
   * ```json
   * {
   *   "listener": "[Function]"
   * }
   * ```
   *
   * ## output
   *
   * - 반환값은 undefined입니다. JSON으로 표현할 수 없어 아래 null은 설명용 표기입니다. 실제로 null을 반환하지 않습니다.
   * - 실패하면 예외를 던집니다.
   *
   * ```json
   * null
   * ```
   *
   * ## 기능
   *
   * 해당 소비자의 상태 구독을 종료합니다. 소비자가 더 없으면 외부 저장소 구독도 종료합니다.
   */
  private unsubscribe(listener: () => void): void {
    this.listeners.delete(listener);
    if (this.listeners.size === 0) {
      const stopStorage = this.stopStorage;
      stopStorage?.();
      this.stopStorage = undefined;
    }
  }

  /**
   * ## input
   *
   * - next: 공개할 다음 ShopState 객체입니다.
   * - products: 숨긴 상품까지 포함한 전체 Product 배열입니다.
   * - favorites: 찜한 상품 ID 문자열 배열입니다.
   * - cart: { productId, quantity } 배열입니다.
   * - orders: 주문 배열입니다. 주문의 상세 필드는 createOrder 주석을 참고합니다.
   *
   * ```json
   * {
   *   "products": [],
   *   "favorites": [],
   *   "cart": [],
   *   "orders": []
   * }
   * ```
   *
   * ## output
   *
   * - 반환값은 undefined입니다. JSON으로 표현할 수 없어 아래 null은 설명용 표기입니다. 실제로 null을 반환하지 않습니다.
   * - 실패하면 예외를 던집니다.
   *
   * ```json
   * null
   * ```
   *
   * ## 기능
   *
   * 저장에 성공한 상태만 공개하고 구독자에게 변경을 알립니다. 저장 실패한 변경은 현재 상태로 공개하지 않습니다.
   */
  private commit(next: ShopState): void {
    this.storage.save(next, this.state);
    this.lastLoaded = next;
    this.storageNotice = this.storage.getNotice?.() ?? "";
    this.state = next;
    this.listeners.forEach((notify) => notify());
  }

  /**
   * ## input
   *
   * - input: 각 공개 API의 입력값입니다. 필드 정의는 해당 API 주석을 따릅니다.
   * - 아래는 상품 ID와 수량을 받는 API의 입력 예시입니다.
   *
   * ```json
   * {
   *   "productId": "product-1",
   *   "quantity": 2
   * }
   * ```
   *
   * ## output
   *
   * - input과 같은 형식의 독립적인 JSON 복사본입니다. 함수·업무 핸들러를 반환하지 않습니다.
   *
   * ```json
   * {
   *   "productId": "product-1",
   *   "quantity": 2
   * }
   * ```
   *
   * ## 기능
   *
   * API가 사용할 입력과 최신 저장 상태를 준비합니다. 업무 로직은 받지 않으며 JSON 입력 경계를 유지합니다.
   */
  private prepareInput<Input>(input: Input): Input {
    if (this.storage.subscribe) this.synchronize();
    return cloneJson(input);
  }

  /**
   * ## input
   *
   * - 실제 호출: completeResponse(operation, input, result).
   * - operation: 개발 로그의 작업명 문자열. 예: "cart.add". HTTP URL이 아닙니다.
   * - input: 요청에서 사용한 입력값. 예: productId와 quantity.
   * - result: 해당 업무 메서드가 만든 결과. 예: 변경한 장바구니 배열.
   *
   * ```json
   * {
   *   "operation": "cart.add",
   *   "input": {
   *     "productId": "product-1",
   *     "quantity": 2
   *   },
   *   "result": [
   *     {
   *       "productId": "product-1",
   *       "quantity": 2
   *     }
   *   ]
   * }
   * ```
   *
   * ## output
   *
   * - result와 같은 형식의 독립적인 JSON 복사본입니다. 필드 정의는 해당 공개 API를 따릅니다.
   * - onTrace를 설정한 경우 { operation, request: input, response: 결과 }를 전달합니다.
   *
   * ```json
   * [
   *   {
   *     "productId": "product-1",
   *     "quantity": 2
   *   }
   * ]
   * ```
   *
   * ## 기능
   *
   * 완료된 API 결과를 외부에 제공하고 선택적 성공 로그를 남깁니다. 응답 복사와 추적만 담당하며 업무 로직을 콜백으로 받지 않습니다.
   */
  private completeResponse<Input, Output>(
    operation: string,
    input: Input,
    result: Output,
  ): Output {
    const response = cloneJson(result);
    const onTrace = this.onTrace;
    onTrace?.({ operation, request: input, response });
    return response;
  }

  /**
   * ## input
   *
   * - productId: 공개·구매 가능한 상품의 ID. 실제 인자는 문자열 하나입니다.
   *
   * ```json
   * {
   *   "productId": "product-1"
   * }
   * ```
   *
   * ## output
   *
   * - 현재 상태에 있는 Product 객체입니다. 내부 참조이므로 이 보조 메서드의 결과를 직접 수정하지 않습니다.
   * - 필드는 saveProduct 출력과 같습니다.
   *
   * ```json
   * {
   *   "id": "product-1",
   *   "name": "붉은 인연, 생쪽매듭",
   *   "category": "노리개",
   *   "color": "빨강",
   *   "price": 42000,
   *   "stock": 5,
   *   "summary": "손으로 만든 매듭 작품",
   *   "image": "images/knot-1.svg",
   *   "material": "매듭실",
   *   "size": "약 18cm",
   *   "shipping": "결제 후 3~5일 이내 출고",
   *   "care": "물과 강한 마찰을 피해주세요.",
   *   "hidden": false,
   *   "blocks": [
   *     {
   *       "id": "story-1",
   *       "type": "text",
   *       "content": "작품에 담긴 이야기",
   *       "align": "left",
   *       "width": "full"
   *     }
   *   ]
   * }
   * ```
   *
   * ## 기능
   *
   * 구매·찜에 사용할 공개 상품을 찾습니다. 존재하지 않거나 숨긴 상품은 거부합니다.
   */
  private findAvailableProduct(productId: string): Product {
    const product = this.state.products.find((item) => item.id === productId);
    if (!product || product.hidden)
      throw new Error("현재 구매할 수 없는 작품입니다.");
    return product;
  }

  /**
   * ## input
   *
   * - items: { productId, quantity } 배열입니다. 각 quantity는 1 이상의 안전한 정수입니다.
   *
   * ```json
   * [
   *   {
   *     "productId": "product-1",
   *     "quantity": 2
   *   }
   * ]
   * ```
   *
   * ## output
   *
   * - OrderLine 배열입니다. productId·quantity는 상품 ID·합산 수량입니다.
   * - name·unitPrice는 현재 상품명·원 단위 가격입니다.
   *
   * ```json
   * [
   *   {
   *     "productId": "product-1",
   *     "quantity": 2,
   *     "name": "붉은 인연, 생쪽매듭",
   *     "unitPrice": 42000
   *   }
   * ]
   * ```
   *
   * ## 기능
   *
   * 주문 가능한 품목과 수량을 확정합니다. 빈 주문·잘못된 수량·구매 불가 상품·재고 초과를 거부합니다.
   */
  private checkedLines(items: CartLine[]): OrderLine[] {
    if (!items.length) throw new Error("주문할 작품을 선택해 주세요.");
    const quantities = new Map<string, number>();
    items.forEach(({ productId, quantity }) => {
      assertQuantity(quantity);
      quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
    });
    return [...quantities].map(([productId, quantity]) => {
      const product = this.findAvailableProduct(productId);
      if (product.stock < quantity)
        throw new Error(`${product.name}: 남은 재고를 확인해 주세요.`);
      return {
        productId,
        quantity,
        name: product.name,
        unitPrice: product.price,
      };
    });
  }
}

/**
 * ## input
 *
 * - options.storage / seed / onTrace: ShopApi 생성자의 설정과 같습니다.
 * - 아래 [Function]은 함수 인자를 설명한 표기이며 실제 JSON 요청이 아닙니다.
 *
 * ```json
 * {
 *   "storage": {
 *     "load": "[Function]",
 *     "save": "[Function]",
 *     "subscribe": "[Function: optional]",
 *     "getNotice": "[Function: optional]"
 *   },
 *   "seed": [],
 *   "onTrace": "[Function: optional]"
 * }
 * ```
 *
 * ## output
 *
 * - 새 ShopApi 인스턴스입니다. 아래는 공개 메서드를 설명한 JSON이며 실제 데이터 응답은 아닙니다.
 *
 * ```json
 * {
 *   "type": "ShopApi",
 *   "publicMethods": [
 *     "getSnapshot",
 *     "getStorageNotice",
 *     "subscribe",
 *     "listProducts",
 *     "saveProduct",
 *     "toggleFavorite",
 *     "addToCart",
 *     "setCartQuantity",
 *     "createOrder",
 *     "payOrder"
 *   ]
 * }
 * ```
 *
 * ## 기능
 *
 * 기존 createShopApi(options) 호출을 유지하면서 API 객체를 만듭니다. 다른 파일을 수정하지 않기 위한 생성 진입점이며 내부에 업무 함수 묶음을 정의하지 않습니다.
 */
export function createShopApi(options: ApiOptions): ShopApi {
  return new ShopApi(options);
}

/**
 * ## input
 *
 * - value: JSON으로 표현할 값. 필드의 의미는 이 함수가 해석하지 않습니다.
 *
 * ```json
 * {
 *   "productId": "product-1",
 *   "quantity": 2
 * }
 * ```
 *
 * ## output
 *
 * - 입력과 같은 JSON 값이며 객체·배열은 별도 복사본입니다.
 *
 * ```json
 * {
 *   "productId": "product-1",
 *   "quantity": 2
 * }
 * ```
 *
 * ## 기능
 *
 * API 요청·응답의 JSON 데이터 경계를 제공합니다.
 */
function cloneJson<Value>(value: Value): Value {
  return JSON.parse(JSON.stringify(value)) as Value;
}

/**
 * ## input
 *
 * - quantity: 1 이상의 안전한 정수. 실제 인자는 숫자 하나입니다. 아래 JSON은 인자 이름을 붙인 설명입니다.
 *
 * ```json
 * {
 *   "quantity": 2
 * }
 * ```
 *
 * ## output
 *
 * - 반환값은 undefined입니다. JSON으로 표현할 수 없어 아래 null은 설명용 표기입니다. 실제로 null을 반환하지 않습니다.
 * - 실패하면 예외를 던집니다.
 *
 * ```json
 * null
 * ```
 *
 * ## 기능
 *
 * 추가·주문 수량으로 사용할 수 있는 숫자인지 보장합니다. 0·음수·소수·안전 범위 밖 숫자는 거부합니다.
 */
function assertQuantity(quantity: number): void {
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    throw new Error("수량은 1 이상의 정수여야 합니다.");
  }
}

/**
 * ## input
 *
 * - input: ProductInput 객체입니다. 아래 JSON 자체를 하나의 인자로 전달합니다.
 * - name: 작품 이름. 예: "붉은 인연, 생쪽매듭". 공백 이름은 허용하지 않습니다.
 * - category / color: 허용 카테고리·색상. 예: "노리개" / "빨강".
 * - price: 원 단위 판매가. 1~100,000,000 정수. 예: 42000.
 * - stock: 남은 수량. 0~100,000 정수. 예: 5.
 * - summary: 짧은 소개, image: 대표 이미지 주소 또는 data URL.
 * - material / size: 재료·크기 설명. shipping / care: 배송·관리 안내.
 * - hidden: true이면 공개·구매 대상에서 제외. 예: false.
 * - blocks: 이야기 배열. 각 원소의 id는 중복 없는 문자열입니다.
 * - blocks[].type: "text" / "image" / "page-break".
 * - blocks[].content: 평문·이미지 주소. 페이지 구분은 빈 문자열도 가능합니다.
 * - blocks[].align / width: 선택적 정렬(left/center/right)·폭(full/half).
 *
 * ```json
 * {
 *   "name": "붉은 인연, 생쪽매듭",
 *   "category": "노리개",
 *   "color": "빨강",
 *   "price": 42000,
 *   "stock": 5,
 *   "summary": "손으로 만든 매듭 작품",
 *   "image": "images/knot-1.svg",
 *   "material": "매듭실",
 *   "size": "약 18cm",
 *   "shipping": "결제 후 3~5일 이내 출고",
 *   "care": "물과 강한 마찰을 피해주세요.",
 *   "hidden": false,
 *   "blocks": [
 *     {
 *       "id": "story-1",
 *       "type": "text",
 *       "content": "작품에 담긴 이야기",
 *       "align": "left",
 *       "width": "full"
 *     }
 *   ]
 * }
 * ```
 *
 * ## output
 *
 * - 반환값은 undefined입니다. JSON으로 표현할 수 없어 아래 null은 설명용 표기입니다. 실제로 null을 반환하지 않습니다.
 * - 실패하면 예외를 던집니다.
 *
 * ```json
 * null
 * ```
 *
 * ## 기능
 *
 * 저장할 상품의 필수값·가격·재고·분류·이야기 블록이 현재 상품 계약에 맞는지 확인합니다.
 */
function validateProduct(input: ProductInput): void {
  if (!input.name.trim()) throw new Error("작품 이름을 입력해 주세요.");
  if (!input.image) throw new Error("대표 이미지를 추가해 주세요.");
  if (
    !Number.isSafeInteger(input.price) ||
    input.price < 1 ||
    input.price > 100_000_000
  ) {
    throw new Error("가격은 1원 이상 1억원 이하의 정수로 입력해 주세요.");
  }
  if (
    !Number.isSafeInteger(input.stock) ||
    input.stock < 0 ||
    input.stock > 100_000
  ) {
    throw new Error("재고는 0~100,000 사이의 정수로 입력해 주세요.");
  }
  if (!CATEGORIES.includes(input.category) || !COLORS.includes(input.color)) {
    throw new Error("카테고리와 색상을 확인해 주세요.");
  }
  if (
    !Array.isArray(input.blocks) ||
    !input.blocks.every(isDescriptionBlock) ||
    new Set(input.blocks.map((block) => block.id)).size !== input.blocks.length
  ) {
    throw new Error("작품 이야기의 글·사진·배치 정보를 확인해 주세요.");
  }
}
