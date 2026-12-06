// Mirrors the Prisma ProductUnit enum and the backend validators
// (Backend/src/utils/validators.js). Keep in sync if those change.
export const UNIT_KEYS = ["PIECE", "KG", "GRAM", "LITRE", "DOZEN", "PACKET", "METER"];

export const SHOP_LIMITS = {
  shopNameMin: 2,
  shopNameMax: 60,
  bioMax: 300,
  districtMax: 100,
};

export const PRODUCT_LIMITS = {
  titleMin: 3,
  titleMax: 100,
  descriptionMin: 10,
  descriptionMax: 2000,
  priceMin: 1,
  priceMax: 1000000,
};

// Matches src/middleware/uploadImages.js: extension AND mimetype are checked.
export const IMAGE_RULES = {
  maxImages: 4,
  maxBytes: 2 * 1024 * 1024,
  extensions: ["jpg", "jpeg", "png", "webp"],
  mimeTypes: ["image/jpeg", "image/png", "image/webp"],
  accept: ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
};

export const WHATSAPP_PATTERN = /^[6-9]\d{9}$/;

export const MY_SHOP_PATH = "/my-shop";
export const NEW_PRODUCT_PATH = "/my-shop/products/new";
export const editProductPath = (productId) => `/my-shop/products/${productId}/edit`;

// Counts shown in the shop header, computed from the loaded list so they stay
// right after optimistic hide/show/delete.
export function countProducts(products) {
  const hidden = products.filter((p) => p.status === "HIDDEN").length;
  return { total: products.length, active: products.length - hidden, hidden };
}
