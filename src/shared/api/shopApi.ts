import { createShopApi } from "./createShopApi";
import { createBrowserStorage } from "./storage";
import { seedProducts } from "../data/seedProducts";

export const shopApi = createShopApi({
  storage: createBrowserStorage(seedProducts),
  seed: seedProducts,
  onTrace: import.meta.env.DEV
    ? (trace) => console.debug("[Mock API JSON]", trace)
    : undefined,
});
