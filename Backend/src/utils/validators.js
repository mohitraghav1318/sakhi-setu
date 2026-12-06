// validators file — updated validateRegisterInput only
import { VALID_OCCUPATIONS } from "../constants/occupations.js"; // adjust path to your structure


export const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const isValidPassword = (password) => {
  
  return typeof password === "string" && password.length >= 8;
};


export const validateRegisterInput = ({
  name,
  email,
  password,
  shgName,
  district,
  state,
  occupation,
}) => {
  const errors = [];

  if (!name || name.trim().length < 2) {
    errors.push("Name must be at least 2 characters long.");
  }
  if (!email || !isValidEmail(email)) {
    errors.push("A valid email is required.");
  }
  if (!password || !isValidPassword(password)) {
    errors.push("Password must be at least 8 characters long.");
  }
  if (!shgName || shgName.trim().length < 2) {
    errors.push("SHG name is required.");
  }
  if (!district || district.trim().length === 0) {
    errors.push("District is required.");
  }
  if (!state || state.trim().length === 0) {
    errors.push("State is required.");
  }
  if (!occupation || !VALID_OCCUPATIONS.includes(occupation)) {
    errors.push("A valid occupation must be selected.");
  }

  return errors;
};

export const validateLoginInput = ({ email, password }) => {
  const errors = [];

  if (!email || !isValidEmail(email)) {
    errors.push("A valid email is required.");
  }
  if (!password) {
    errors.push("Password is required.");
  }

  return errors;
};


// Validates a profile update request.
// Unlike onboarding, ALL fields are optional here — user may update
// just one field (e.g. only "bio") without sending the rest.
// We only check the type/shape of fields that are actually present.
export function validateProfileUpdateInput({ name, shgName, district, state, occupation }) {
  const errors = [];

  if (name !== undefined && (typeof name !== "string" || name.trim().length < 2)) {
    errors.push("Name must be at least 2 characters long.");
  }
  if (shgName !== undefined && (typeof shgName !== "string" || shgName.trim().length < 2)) {
    errors.push("SHG name must be at least 2 characters long.");
  }
  if (district !== undefined && typeof district !== "string") {
    errors.push("District must be text.");
  }
  if (state !== undefined && typeof state !== "string") {
    errors.push("State must be text.");
  }
  if (occupation !== undefined && !VALID_OCCUPATIONS.includes(occupation)) {
    errors.push("Invalid occupation selected.");
  }

  return errors;
}

export const validateForgotPasswordInput = ({ email }) => {
  const errors = [];

  if (!email || !isValidEmail(email)) {
    errors.push("A valid email is required.");
  }

  return errors;
};

export const validateResetPasswordInput = ({ token, newPassword }) => {
  const errors = [];

  if (!token || typeof token !== "string") {
    errors.push("A valid reset token is required.");
  }
  if (!newPassword || !isValidPassword(newPassword)) {
    errors.push("Password must be at least 8 characters long.");
  }

  return errors;
};

// ---------- Marketplace (seller profile + products) ----------
// `partial: true` (PATCH) checks only the fields that are present.

export const PRODUCT_UNITS = ["PIECE", "KG", "GRAM", "LITRE", "DOZEN", "PACKET", "METER"];
export const SELLER_PRODUCT_STATUSES = ["ACTIVE", "HIDDEN"]; // REMOVED only via DELETE

const WHATSAPP_REGEX = /^[6-9]\d{9}$/;

// "+91 98765 43210" / "919876543210" / "09876543210" -> "9876543210".
export function normalizeWhatsappNumber(raw) {
  if (typeof raw !== "string" && typeof raw !== "number") return "";
  let digits = String(raw).replace(/[\s-]/g, "");
  if (digits.startsWith("+91")) digits = digits.slice(3);
  else if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

const isPresent = (value) => value !== undefined;

function checkText(errors, value, { label, min = 0, max, required }) {
  if (!isPresent(value) || value === null || (typeof value === "string" && value.trim() === "")) {
    if (required) errors.push(`${label} is required.`);
    return;
  }
  if (typeof value !== "string") {
    errors.push(`${label} must be text.`);
    return;
  }
  const length = value.trim().length;
  if (length < min || length > max) {
    errors.push(`${label} must be between ${min} and ${max} characters.`);
  }
}

function checkInteger(errors, value, { label, min, max, required }) {
  if (!isPresent(value)) {
    if (required) errors.push(`${label} is required.`);
    return;
  }
  if (!Number.isInteger(value) || value < min || (max !== undefined && value > max)) {
    errors.push(
      max !== undefined
        ? `${label} must be a whole number between ${min} and ${max}.`
        : `${label} must be a whole number of at least ${min}.`
    );
  }
}

function checkBoolean(errors, value, label) {
  if (isPresent(value) && typeof value !== "boolean") {
    errors.push(`${label} must be true or false.`);
  }
}

export function validateSellerProfileInput(body = {}, { partial = false } = {}) {
  const { shopName, bio, whatsappNumber, showPhone, district, state } = body;
  const errors = [];

  checkText(errors, shopName, { label: "Shop name", min: 2, max: 60, required: !partial || isPresent(shopName) });
  if (isPresent(bio) && bio !== null) {
    if (typeof bio !== "string") errors.push("Bio must be text.");
    else if (bio.trim().length > 300) errors.push("Bio must be at most 300 characters.");
  }
  if (!partial || isPresent(whatsappNumber)) {
    if (!WHATSAPP_REGEX.test(normalizeWhatsappNumber(whatsappNumber))) {
      errors.push("Enter a valid 10-digit Indian mobile number for WhatsApp.");
    }
  }
  checkBoolean(errors, showPhone, "Show phone");
  // On create, district/state may be omitted (they default to the user's own).
  if (isPresent(district)) checkText(errors, district, { label: "District", min: 1, max: 100, required: true });
  if (isPresent(state)) checkText(errors, state, { label: "State", min: 1, max: 100, required: true });

  return errors;
}

export function validateProductInput(body = {}, { partial = false } = {}) {
  const { title, description, category, price, unit, minOrderQty, isAvailable, status } = body;
  const errors = [];
  const required = (value) => !partial || isPresent(value);

  checkText(errors, title, { label: "Title", min: 3, max: 100, required: required(title) });
  checkText(errors, description, { label: "Description", min: 10, max: 2000, required: required(description) });
  if (required(category) && !VALID_OCCUPATIONS.includes(category)) {
    errors.push("A valid category must be selected.");
  }
  checkInteger(errors, price, { label: "Price", min: 1, max: 1000000, required: !partial });
  if (required(unit) && !PRODUCT_UNITS.includes(unit)) {
    errors.push("A valid unit must be selected.");
  }
  checkInteger(errors, minOrderQty, { label: "Minimum order quantity", min: 1 });
  checkBoolean(errors, isAvailable, "Available");
  if (isPresent(status) && !SELLER_PRODUCT_STATUSES.includes(status)) {
    errors.push(
      status === "REMOVED"
        ? "To remove a product, delete it instead."
        : "Status must be ACTIVE or HIDDEN."
    );
  }

  return errors;
}

// ---------- Marketplace (public browse + inquiries) ----------

export const MARKETPLACE_SORTS = ["newest", "price_asc", "price_desc"];
export const MARKETPLACE_MAX_LIMIT = 24;
export const INQUIRY_STATUSES = ["NEW", "CONTACTED", "CLOSED"];

const POSITIVE_INT_REGEX = /^\d+$/;

// "3" or 3 -> 3; anything else (0, "1.5", "abc", [..]) -> null.
export function toPositiveInt(value) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).trim();
  if (!POSITIVE_INT_REGEX.test(text)) return null;
  const n = Number(text);
  return Number.isSafeInteger(n) && n >= 1 ? n : null;
}

// Query params arrive as strings; a repeated key (?q=a&q=b) arrives as an array and is rejected.
function checkQueryText(errors, value, label, max) {
  if (value === undefined) return;
  if (typeof value !== "string") errors.push(`${label} must be text.`);
  else if (value.trim().length > max) errors.push(`${label} must be at most ${max} characters.`);
}

export function validateMarketplaceQuery(query = {}) {
  const { q, category, state, district, sort, page, limit } = query;
  const errors = [];

  checkQueryText(errors, q, "Search text", 100);
  checkQueryText(errors, state, "State", 100);
  checkQueryText(errors, district, "District", 100);
  if (category !== undefined && category !== "" && !VALID_OCCUPATIONS.includes(category)) {
    errors.push("A valid category must be selected.");
  }
  if (sort !== undefined && sort !== "" && !MARKETPLACE_SORTS.includes(sort)) {
    errors.push("Sort must be newest, price_asc or price_desc.");
  }
  if (page !== undefined && page !== "" && toPositiveInt(page) === null) {
    errors.push("Page must be a whole number of at least 1.");
  }
  if (limit !== undefined && limit !== "") {
    const n = toPositiveInt(limit);
    if (n === null || n > MARKETPLACE_MAX_LIMIT) {
      errors.push(`Limit must be a whole number between 1 and ${MARKETPLACE_MAX_LIMIT}.`);
    }
  }

  return errors;
}

export function validateInquiryInput(body = {}) {
  const { productId, sellerId, buyerName, buyerPhone, message } = body;
  const errors = [];
  const hasProduct = productId !== undefined && productId !== null && productId !== "";
  const hasSeller = sellerId !== undefined && sellerId !== null && sellerId !== "";

  if (hasProduct === hasSeller) {
    errors.push("Send exactly one of productId or sellerId.");
  } else if (hasProduct && toPositiveInt(productId) === null) {
    errors.push("Invalid product id.");
  } else if (hasSeller && toPositiveInt(sellerId) === null) {
    errors.push("Invalid seller id.");
  }
  checkText(errors, buyerName, { label: "Name", min: 2, max: 60, required: true });
  if (!WHATSAPP_REGEX.test(normalizeWhatsappNumber(buyerPhone))) {
    errors.push("Enter a valid 10-digit Indian mobile number.");
  }
  checkText(errors, message, { label: "Message", min: 5, max: 500, required: true });

  return errors;
}

export function validateInquiryStatus(status) {
  return INQUIRY_STATUSES.includes(status) ? [] : ["Status must be NEW, CONTACTED or CLOSED."];
}
