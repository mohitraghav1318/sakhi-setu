// Maps the exact English messages the backend returns (marketplace, my-shop,
// buy-request, register and login flows) to keys of the `apiErrors` namespace.
// The list was collected from Backend/src (ApiError messages, rate-limit and
// upload messages, and every message the hand-written validators produce).
// Anything not in the map is shown unchanged.
export const API_ERROR_KEYS = {
  "Validation failed": "validationFailed",
  "Something went wrong. Please try again.": "generic",
  "Failed to fetch": "network",
  "Route not found": "routeNotFound",
  "Not authenticated. Please log in.": "notAuthenticated",
  "Session expired or invalid. Please log in again.": "sessionExpired",
  "User no longer exists.": "userGone",
  "You do not have permission to perform this action.": "forbidden",
  "Invalid email or password.": "invalidLogin",
  "An account with this email already exists.": "emailTaken",
  "Too many attempts. Please try again in 15 minutes.": "tooManyAuth",
  "Too many inquiries. Please try again in an hour.": "tooManyInquiries",
  "Too many buy requests. Please try again in an hour.": "tooManyBuyRequests",
  "Too many image uploads. Please try again in 15 minutes.": "tooManyImageUploads",
  "Unsupported image type. Upload JPG, PNG or WEBP images.": "imageType",
  "Invalid image.": "imageInvalid",
  "Image is too large. Maximum size is 2 MB per image.": "imageTooLarge",
  "Too many images. You can upload at most 4 images.": "imageTooMany",
  "Too many images, or wrong field name. Upload at most 4 images in \"images\".": "imageWrongField",
  "Image upload failed. Please try again.": "imageUploadFailed",
  "Image upload is not configured.": "imageUploadOff",
  "Select at least one image to upload.": "imageNoneSelected",
  "Image not found.": "imageNotFound",
  "Product not found.": "productNotFound",
  "Shop not found.": "shopNotFound",
  "Seller not found.": "sellerNotFound",
  "Inquiry not found.": "inquiryNotFound",
  "Request not found.": "requestNotFound",
  "You already have a shop.": "shopExists",
  "You have not set up your shop yet.": "shopMissing",
  "Your shop is suspended. You can view your shop but cannot add or change products right now.": "shopSuspended",
  "Nothing to update.": "nothingToUpdate",
  "You already have 20 open requests. Close one before posting or reopening another.": "openCap",
  "Invalid product id.": "invalidProductId",
  "Invalid shop id.": "invalidShopId",
  "Invalid seller id.": "invalidSellerId",
  "Invalid image id.": "invalidImageId",
  "Invalid inquiry id.": "invalidInquiryId",
  "Invalid request id.": "invalidRequestId",
  "Invalid occupation selected.": "invalidOccupation",
  "A valid category must be selected.": "categoryRequired",
  "A valid email is required.": "emailRequired",
  "A valid occupation must be selected.": "occupationRequired",
  "A valid unit must be selected.": "unitRequired",
  "Available must be true or false.": "availableBoolean",
  "Bio must be at most 300 characters.": "bioMax",
  "Bio must be text.": "bioText",
  "Description is required.": "descriptionRequired",
  "Description must be between 10 and 1000 characters.": "descriptionLength1000",
  "Description must be between 10 and 2000 characters.": "descriptionLength2000",
  "Description must be text.": "descriptionText",
  "District is required.": "districtRequired",
  "District must be between 1 and 100 characters.": "districtLength",
  "District must be text.": "districtText",
  "Enter a valid 10-digit Indian mobile number for WhatsApp.": "whatsappInvalid",
  "Enter a valid 10-digit Indian mobile number.": "phoneInvalid",
  "Limit must be a whole number between 1 and 24.": "limit24",
  "Limit must be a whole number between 1 and 50.": "limit50",
  "Message is required.": "messageRequired",
  "Message must be between 5 and 500 characters.": "messageLength",
  "Message must be text.": "messageText",
  "Minimum order quantity must be a whole number of at least 1.": "minOrderQty",
  "Name is required.": "nameRequired",
  "Name must be at least 2 characters long.": "nameMin",
  "Name must be between 2 and 60 characters.": "nameLength",
  "Name must be text.": "nameText",
  "Needed-by date cannot be in the past.": "neededByPast",
  "Needed-by date must be a valid date (YYYY-MM-DD).": "neededByInvalid",
  "Needed-by date must be within one year.": "neededByYear",
  "Page must be a whole number of at least 1.": "pageMin",
  "Password is required.": "passwordRequired",
  "Password must be at least 8 characters long.": "passwordMin",
  "Phone number is required.": "phoneRequired",
  "Price is required.": "priceRequired",
  "Price must be a whole number between 1 and 1000000.": "priceRange",
  "Quantity is required.": "quantityRequired",
  "Quantity must be a whole number between 1 and 1000000.": "quantityRange",
  "Role must be SHG_MEMBER or BUYER.": "roleInvalid",
  "SHG name is required.": "shgNameRequired",
  "SHG name must be at least 2 characters long.": "shgNameMin",
  "Send exactly one of productId or sellerId.": "inquiryTarget",
  "Shop name is required.": "shopNameRequired",
  "Shop name must be between 2 and 60 characters.": "shopNameLength",
  "Shop name must be text.": "shopNameText",
  "Show phone must be true or false.": "showPhoneBoolean",
  "Sort must be newest, price_asc or price_desc.": "sortInvalid",
  "State is required.": "stateRequired",
  "State must be between 1 and 100 characters.": "stateLength",
  "State must be text.": "stateText",
  "Status must be ACTIVE or HIDDEN.": "statusActiveHidden",
  "Status must be ACTIVE or SUSPENDED.": "statusActiveSuspended",
  "Status must be ACTIVE, HIDDEN or REMOVED.": "statusActiveHiddenRemoved",
  "Status must be NEW, CONTACTED or CLOSED.": "statusInquiry",
  "Status must be OPEN or CLOSED.": "statusOpenClosed",
  "Title is required.": "titleRequired",
  "Title must be between 3 and 100 characters.": "titleLength3",
  "Title must be between 5 and 100 characters.": "titleLength5",
  "Title must be text.": "titleText",
  "To remove a product, delete it instead.": "removeByDelete",
  "Too many AI requests. Please wait a second and try again.": "aiBurst",
  "Too many AI requests. Please wait a few minutes and try again.": "aiWindowLimit",
  // AI client (Backend services/ai/aiClient.js) and the AI Listing Assistant.
  "AI returned an unusable draft. Please try again.": "aiDraftUnusable",
  "Product note is required.": "aiNoteRequired",
  "Product note must be between 5 and 500 characters.": "aiNoteLength",
  "Product note must be text.": "aiNoteText",
  "Language must be hi or en.": "languageInvalid",
  "Photo input is not supported yet.": "aiPhotoUnsupported",
  "AI assisted must be true or false.": "aiAssistedBoolean",
  "AI assistant is currently disabled.": "aiDisabled",
  "AI assistant is not configured. Ask the administrator to set GEMINI_API_KEY.": "aiNotConfigured",
  "AI request timed out. Please try again.": "aiTimeout",
  "AI is busy right now (rate limited). Please try again shortly.": "aiBusy",
  "AI model is overloaded right now. Please try again in a moment.": "aiOverloaded",
  "AI model is unavailable. Ask the administrator to check AI_MODEL.": "aiModelUnavailable",
  "AI service rejected the request (invalid API key or permissions).": "aiRejectedKey",
  "AI rejected the request as invalid. Please try different inputs.": "aiRejectedInput",
  "Could not reach the AI service. Please check connection and try again.": "aiUnreachable",
  "AI service failed. Please try again.": "aiFailed",
};

// AI rolling-window limit (Backend services/ai/usage.js): the 429 body has
// `retryAfterSec`, shown as whole minutes (rounded up, at least 1).
const AI_WINDOW_LIMIT_MESSAGE = "Too many AI requests. Please wait a few minutes and try again.";

function aiWindowLimitText(error, t) {
  const seconds = Number(error.retryAfterSec);
  const has = (key) => (typeof t?.has === "function" ? t.has(key) : true);
  if (!Number.isFinite(seconds) || seconds <= 0 || typeof t !== "function" || !has("aiWindowLimitMinutes")) {
    return null;
  }
  return t("aiWindowLimitMinutes", { minutes: Math.max(1, Math.ceil(seconds / 60)) });
}

// Messages with numbers in them.
const API_ERROR_PATTERNS = [
  {
    regex: /^A product can have at most (\d+) images\. This product has (\d+), so you can add (\d+) more\.$/,
    key: "imageLimit",
    params: (m) => ({ max: m[1], has: m[2], remaining: m[3] }),
  },
];

// `t` is useTranslations("apiErrors"). Returns the translated text, or the
// original message when it is unknown (or the key is missing in this locale).
export function translateApiMessage(message, t) {
  if (typeof message !== "string" || !message || typeof t !== "function") return message;
  const has = (key) => (typeof t.has === "function" ? t.has(key) : true);

  const key = Object.prototype.hasOwnProperty.call(API_ERROR_KEYS, message) ? API_ERROR_KEYS[message] : null;
  if (key && has(key)) return t(key);

  for (const pattern of API_ERROR_PATTERNS) {
    const match = pattern.regex.exec(message);
    if (match && has(pattern.key)) return t(pattern.key, pattern.params(match));
  }
  return message;
}

// Translates an Error from lib/api.js (its `message` and every item of `errors`)
// into a plain { status, message, errors } object. Strings and empty values pass through, so callers can hand in anything they show.
export function translateApiError(error, t) {
  if (!error || typeof error !== "object") return error;
  const aiWindowText = error.message === AI_WINDOW_LIMIT_MESSAGE ? aiWindowLimitText(error, t) : null;
  return {
    status: error.status,
    message: aiWindowText || translateApiMessage(error.message, t),
    errors: Array.isArray(error.errors) ? error.errors.map((item) => translateApiMessage(item, t)) : [],
  };
}

// Text for a single line: the validation list joined, or the message.
export function apiErrorText(error, t) {
  const translated = translateApiError(error, t);
  if (!translated || typeof translated !== "object") return translated || "";
  return translated.errors.length > 0 ? translated.errors.join(" ") : translated.message;
}
