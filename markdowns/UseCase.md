# 외부 시스템과 상호작용 필요없는 케이스
- 필터링, 선택, 웹페이지 내에서 이동



# 유저 유즈케이스
1. 찜하기
2. 장바구니 등록
   1. 수량및 옵션등록
3. 구매하기
   1. 고객주문 내용 등록
   2. 주문상품에 대한 결제요청

```
찜 클릭 → toggleFavorite(productId)
 → favorites 배열 토글 → commit
 → 카드·상세의 찜 표시, 헤더 찜 개수 갱신
```

```
담기 클릭 → addToCart(productId, quantity)
 → 기존 수량 합산·재고 검사 → commit
 → 장바구니 목록과 헤더 수량 갱신
```

```
장바구니 수량 변경 → setCartQuantity(productId, quantity)
 → 수량 교체 또는 0이면 삭제 → commit
```

```
상세의 바로 구매
 → /#/checkout?product=상품ID&quantity=수량
 → URL로 주문할 항목 구성
```

```
장바구니의 주문
 → /#/checkout
 → 공통 상태의 cart로 주문할 항목 구성
```


# 생산자
1. 캐러셀 변경 및 내용 업로드
2. 작품 업로드
   

```
SellerView에서 이름·가격·재고·설명 입력
 → useSeller.updateField / updateBlock
 → 임시 form 상태 변경
 → 저장 버튼
 → 내용 없는 설명 블록 제거
 → shopApi.saveProduct(form, savedId)
 → 검증 후 상품 생성 또는 교체
 → commit → useShop 구독 화면 갱신
```