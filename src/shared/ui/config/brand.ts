interface BrandConfig {
  name: string;
  subtitle: string;
  description: string;
}

declare global {
  interface Window {
    SHOP_BRAND: Readonly<BrandConfig>;
  }
}

// index.html이 앱보다 먼저 public/brand.js를 불러옵니다.
export const BRAND = window.SHOP_BRAND;
