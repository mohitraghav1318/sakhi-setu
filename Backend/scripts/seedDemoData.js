import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");

import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import prisma from "../src/config/db.js";
import { isCloudinaryConfigured } from "../src/config/cloudinary.js";
import { uploadImage } from "../src/services/upload.service.js";
import {
  DEMO_EMAIL_DOMAIN,
  DEMO_IMAGE_FOLDER,
  deleteDemoData,
  getDemoDataCounts,
} from "../src/services/demoData.service.js";
import { startOfTodayIndia } from "../src/utils/dates.js";
import {
  normalizeWhatsappNumber,
  validateBuyRequestInput,
  validateInquiryInput,
  validateProductInput,
  validateSellerProfileInput,
} from "../src/utils/validators.js";

// Seeds realistic demo data for presenting the project: 6 SHG members (5 with shops), 3 buyers,
// 17 products with real photos (uploaded to Cloudinary folder lms/demo), inquiries, buy requests,
// course enrollments and a few community posts.
// Demo data = every user whose email ends with @demo-lms.in (no schema flag).
//
// Usage (from Backend/):
//   DEMO_PHONE=98xxxxxxxx node scripts/seedDemoData.js           # refuses if demo data exists
//   DEMO_PHONE=98xxxxxxxx node scripts/seedDemoData.js --reset   # delete existing demo data, then seed
// DEMO_PHONE is used for EVERY demo phone / WhatsApp number, so demo calls reach you. It is never printed.
// Delete everything again: admin page /admin/marketplace -> "Delete all demo data" (same service as --reset).

const RESET = process.argv.includes("--reset");
const PASSWORD = "Demo@2026";
const SALT_ROUNDS = 12; // same as src/services/auth.service.js
const IMAGES_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "demo-data", "images");
const DAY_MS = 24 * 60 * 60 * 1000;

const now = new Date();
const daysAgo = (days, hours = 0) => new Date(now.getTime() - days * DAY_MS - hours * 60 * 60 * 1000);
// Buy request neededBy is stored as UTC midnight of an India calendar date (see utils/validators parseNeededBy).
const indiaDateInDays = (days) => new Date(startOfTodayIndia(now).getTime() + days * DAY_MS);

// ---------- Data ----------

const USERS = [
  { key: "sunita", name: "Sunita Devi", role: "SHG_MEMBER", shgName: "Sakhi Mahila Samooh", occupation: "PAPAD_PICKLE_MAKING", district: "Meerut", state: "UTTAR_PRADESH" },
  { key: "lakshmi", name: "Lakshmi Bai", role: "SHG_MEMBER", shgName: "Rangoli Swayam Sahayata Samooh", occupation: "TAILORING_EMBROIDERY", district: "Jaipur", state: "RAJASTHAN" },
  { key: "meena", name: "Meena Bora", role: "SHG_MEMBER", shgName: "Bansbari Mahila Samooh", occupation: "BASKET_MAKING", district: "Jorhat", state: "ASSAM" },
  { key: "kavita", name: "Kavita Patil", role: "SHG_MEMBER", shgName: "Madhumakhi Mahila Gat", occupation: "BEEKEEPING", district: "Satara", state: "MAHARASHTRA" },
  { key: "rekha", name: "Rekha Kumari", role: "SHG_MEMBER", shgName: "Mitti Mahila Samooh", occupation: "POTTERY", district: "Gaya", state: "BIHAR" },
  { key: "geeta", name: "Geeta Yadav", role: "SHG_MEMBER", shgName: "Sakhi Mahila Samooh", occupation: "DAIRY_FARMING", district: "Meerut", state: "UTTAR_PRADESH" },
  { key: "rohit", name: "Rohit Sharma", role: "BUYER", district: "Meerut", state: "UTTAR_PRADESH" },
  { key: "anjali", name: "Anjali Verma", role: "BUYER", district: "New Delhi", state: "DELHI" },
  { key: "imran", name: "Imran Khan", role: "BUYER", district: "Lucknow", state: "UTTAR_PRADESH" },
];

const SHOPS = [
  { owner: "sunita", shopName: "Sakhi Achaar Ghar", showPhone: true, createdDaysAgo: 24,
    bio: "हमारे समूह की 12 महिलाएँ घर पर पारंपरिक तरीके से सरसों के तेल में अचार और पापड़ बनाती हैं। कोई केमिकल नहीं, सिर्फ़ घर का स्वाद।" },
  { owner: "lakshmi", shopName: "Jaipur Kadhai Kala", showPhone: true, createdDaysAgo: 23,
    bio: "जयपुर की 9 बहनें मिलकर हाथ की कढ़ाई वाले कुर्ते, दुपट्टे और कुशन कवर बनाती हैं। हर पीस में राजस्थान की रंगत।" },
  { owner: "meena", shopName: "Bansbari Bamboo Crafts", showPhone: true, createdDaysAgo: 22,
    bio: "असम के जोरहाट से बाँस और जूट का हाथ से बना सामान। हमारी दादी-नानी की कला, अब आपके घर तक।" },
  { owner: "kavita", shopName: "Madhur Shahad", showPhone: true, createdDaysAgo: 22,
    bio: "सतारा के जंगलों के पास हमारे समूह की मधुमक्खी पेटियों से सीधा कच्चा शहद। बिना चीनी, बिना मिलावट।" },
  { owner: "rekha", shopName: "Mitti ke Rang", showPhone: false, createdDaysAgo: 21,
    bio: "गया की मिट्टी से बने कुल्हड़, दीये और मटके। चाक पर हाथ से बनाकर भट्टी में पकाए जाते हैं।" },
];

// key, shop owner, category, unit, price (₹), minOrderQty, createdDaysAgo, images (in scripts/demo-data/images)
const PRODUCTS = [
  { key: "mango", owner: "sunita", title: "आम का अचार (सरसों तेल वाला)", category: "PAPAD_PICKLE_MAKING", unit: "KG", price: 180, minOrderQty: 1, createdDaysAgo: 20,
    images: ["mango-pickle-1.jpg", "mango-pickle-2.jpg"],
    description: "कच्चे देसी आम, सौंफ, मेथी, कलौंजी, हल्दी और लाल मिर्च से बना पारंपरिक आम का अचार।\nसरसों के तेल में धूप में 15 दिन पकाया जाता है। कोई प्रिज़र्वेटिव नहीं।\n1 किलो के काँच के जार में पैक। 12 महीने तक अच्छा रहता है।" },
  { key: "lemon", owner: "sunita", title: "नींबू का खट्टा-मीठा अचार", category: "PAPAD_PICKLE_MAKING", unit: "KG", price: 160, minOrderQty: 1, createdDaysAgo: 18,
    images: ["lemon-pickle-1.jpg", "lemon-pickle-2.jpg"],
    description: "रसीले कागज़ी नींबू, गुड़, काला नमक और भुना जीरा।\nपेट के लिए हल्का, बच्चों को भी पसंद। धूप में पकाया हुआ।\n1 किलो जार; थोक ऑर्डर पर 5 किलो की बाल्टी भी।" },
  { key: "mixed", owner: "sunita", title: "मिक्स अचार (आम, गाजर, मिर्च, लहसुन)", category: "PAPAD_PICKLE_MAKING", unit: "KG", price: 170, minOrderQty: 1, createdDaysAgo: 12,
    images: ["mixed-pickle-1.jpg"],
    description: "आम, गाजर, हरी मिर्च, लहसुन और करौंदे का चटपटा मिक्स अचार।\nसरसों के तेल और घर के पिसे मसालों में बना।\nहोटल और ढाबों के लिए थोक में भी मिलता है।" },
  { key: "papad", owner: "sunita", title: "उड़द दाल पापड़ (हाथ से बेले)", category: "PAPAD_PICKLE_MAKING", unit: "PACKET", price: 60, minOrderQty: 2, createdDaysAgo: 5,
    images: ["urad-papad-1.jpg"],
    description: "शुद्ध उड़द दाल, काली मिर्च और हींग से बने पतले, कुरकुरे पापड़।\nहाथ से बेलकर छत पर धूप में सुखाए जाते हैं।\n1 पैकेट = 250 ग्राम (लगभग 20 पापड़)। भूनें या तलें।" },

  { key: "kurti", owner: "lakshmi", title: "हाथ की कढ़ाई वाली सूती कुर्ती", category: "TAILORING_EMBROIDERY", unit: "PIECE", price: 650, minOrderQty: 1, createdDaysAgo: 19,
    images: ["kurti-1.jpg", "kurti-2.jpg"],
    description: "मुलायम सूती कपड़े पर गले और सामने हाथ की कढ़ाई।\nसाइज़: S, M, L, XL (ऑर्डर के समय बताएँ)। लंबाई लगभग 40 इंच।\nहल्के हाथ से धोएँ, रंग नहीं छोड़ता।" },
  { key: "cushion", owner: "lakshmi", title: "कढ़ाई वाले कुशन कवर — 5 का सेट", category: "TAILORING_EMBROIDERY", unit: "PIECE", price: 899, minOrderQty: 1, createdDaysAgo: 14,
    images: ["cushion-set-1.jpg", "cushion-set-2.jpg"],
    description: "16x16 इंच के 5 कुशन कवर, हर एक पर अलग राजस्थानी डिज़ाइन की कढ़ाई और शीशा वर्क।\nपीछे चेन लगी है। मोटा कॉटन कपड़ा।\nशादी और त्योहार के तोहफ़े के लिए बढ़िया।" },
  { key: "dupatta", owner: "lakshmi", title: "फुलकारी कढ़ाई वाला दुपट्टा", category: "TAILORING_EMBROIDERY", unit: "PIECE", price: 750, minOrderQty: 1, createdDaysAgo: 8,
    images: ["dupatta-1.jpg", "dupatta-2.jpg"],
    description: "चमकीले रेशमी धागे से हाथ की फुलकारी कढ़ाई, बीच-बीच में शीशे का काम।\nसाइज़: 2.25 मीटर x 1 मीटर। एक दुपट्टे में लगभग 4 दिन लगते हैं।\nड्राई क्लीन की सलाह।" },

  { key: "fruitBasket", owner: "meena", title: "बाँस की गोल फल टोकरी", category: "BASKET_MAKING", unit: "PIECE", price: 280, minOrderQty: 1, createdDaysAgo: 17,
    images: ["bamboo-fruit-basket-1.jpg"],
    description: "असम के बाँस की पतली पट्टियों से हाथ से बुनी गोल टोकरी।\nव्यास लगभग 10 इंच, ऊँचाई 6 इंच। फल, सब्ज़ी या रोटी रखने के लिए।\nहल्की, मज़बूत और पूरी तरह प्राकृतिक।" },
  { key: "storageBasket", owner: "meena", title: "ढक्कन वाली बाँस की स्टोरेज टोकरी", category: "BASKET_MAKING", unit: "PIECE", price: 450, minOrderQty: 1, createdDaysAgo: 13, isAvailable: false,
    images: ["bamboo-storage-basket-1.jpg", "bamboo-storage-basket-2.jpg"],
    description: "ढक्कन और हैंडल वाली बड़ी बाँस की टोकरी।\nऊँचाई लगभग 14 इंच। कपड़े, ऊन या पूजा का सामान रखने के लिए।\nअभी नया माल बन रहा है, 2 हफ़्ते में फिर उपलब्ध।" },
  { key: "juteBag", owner: "meena", title: "जूट का शॉपिंग बैग (फूलों वाला)", category: "HANDICRAFTS", unit: "PIECE", price: 120, minOrderQty: 10, createdDaysAgo: 6,
    images: ["jute-bag-1.jpg"],
    description: "मोटी जूट की रस्सी से बुना मज़बूत थैला, रस्सी के हैंडल।\nसाइज़ लगभग 14x12 इंच, 5 किलो तक वज़न उठाता है।\nप्लास्टिक का अच्छा विकल्प। NGO / इवेंट के लिए थोक ऑर्डर लेते हैं।" },

  { key: "honey500", owner: "kavita", title: "जंगली कच्चा शहद — 500 ग्राम", category: "BEEKEEPING", unit: "PIECE", price: 260, minOrderQty: 1, createdDaysAgo: 16,
    images: ["honey-500g-1.jpg"],
    description: "सतारा के जंगल के फूलों का कच्चा, बिना गर्म किया शहद।\nसीधे हमारी मधुमक्खी पेटियों से, सिर्फ़ छानकर भरा गया।\n500 ग्राम काँच का जार। सर्दियों में जमना असली शहद की पहचान है।" },
  { key: "honey1kg", owner: "kavita", title: "शुद्ध शहद — 1 किलो", category: "BEEKEEPING", unit: "KG", price: 480, minOrderQty: 1, createdDaysAgo: 9,
    images: ["honey-1kg-2.jpg", "honey-1kg-1.jpg"],
    description: "बहु-फूल (मल्टीफ़्लोरा) शुद्ध शहद, 1 किलो जार।\nलैब टेस्ट रिपोर्ट माँगने पर भेज सकते हैं।\nगिफ़्ट हैंपर और दुकानों के लिए थोक दाम पर उपलब्ध।" },
  { key: "candles", owner: "kavita", title: "मधुमक्खी मोम की मोमबत्तियाँ (4 का पैक)", category: "BEEKEEPING", unit: "PACKET", price: 220, minOrderQty: 1, createdDaysAgo: 3,
    images: ["beeswax-candle-1.jpg", "beeswax-candle-2.jpg"],
    description: "हमारे छत्तों के शुद्ध मोम से हाथ से लपेटी 4 मोमबत्तियाँ।\nहर मोमबत्ती लगभग 6 घंटे जलती है, हल्की शहद जैसी खुशबू।\nधुआँ बहुत कम, पूजा और तोहफ़े के लिए।" },

  { key: "kulhad", owner: "rekha", title: "मिट्टी के कुल्हड़ — 12 का सेट", category: "POTTERY", unit: "DOZEN", price: 120, minOrderQty: 5, createdDaysAgo: 15,
    images: ["kulhad-1.jpg", "kulhad-2.jpg"],
    description: "चाक पर बने, भट्टी में पके चाय के कुल्हड़ (लगभग 100 ml)।\nचाय में सोंधी मिट्टी की खुशबू, इस्तेमाल के बाद मिट्टी में मिल जाते हैं।\nचाय की दुकान, होटल और शादी के लिए थोक में।" },
  { key: "diya", owner: "rekha", title: "मिट्टी के दीये — 21 का पैक", category: "POTTERY", unit: "PACKET", price: 60, minOrderQty: 2, createdDaysAgo: 10,
    images: ["diya-1.jpg", "diya-2.jpg"],
    description: "हाथ से बने पारंपरिक मिट्टी के दीये, अच्छी तरह पके हुए, तेल नहीं सोखते।\n1 पैकेट = 21 दीये। दिवाली, पूजा और शादी के लिए।\n500 से ज़्यादा पर रंगे हुए दीये भी बनाते हैं।" },
  { key: "matka", owner: "rekha", title: "मिट्टी का मटका (पानी ठंडा रखने वाला)", category: "POTTERY", unit: "PIECE", price: 350, minOrderQty: 1, createdDaysAgo: 4,
    images: ["matka-1.jpg"],
    description: "लगभग 12 लीटर का मटका, ढक्कन के साथ।\nबिना बिजली के पानी को प्राकृतिक रूप से ठंडा रखता है।\nपहली बार इस्तेमाल से पहले एक दिन पानी भरकर रखें।" },
  { key: "handi", owner: "rekha", title: "मिट्टी की हांडी (खाना पकाने वाली)", category: "POTTERY", unit: "PIECE", price: 220, minOrderQty: 1, createdDaysAgo: 2, status: "HIDDEN",
    images: ["handi-1.jpg"],
    description: "दाल, बिरयानी और दही जमाने के लिए मिट्टी की हांडी, लगभग 2 लीटर।\nधीमी आँच पर पकाने से खाने का स्वाद बढ़ता है।\n(नमूना — अभी दुकान में छिपा हुआ है।)" },
];

// product: key from PRODUCTS (or shop: owner key for a shop-level inquiry)
const INQUIRIES = [
  { product: "mango", buyerName: "Rohit Sharma", status: "NEW", hoursAgo: 3,
    message: "नमस्ते दीदी, होटल के लिए हर महीने 20 किलो आम का अचार चाहिए। थोक में क्या दाम लगेगा?" },
  { product: "papad", buyerName: "Pooja Agarwal", status: "NEW", hoursAgo: 20,
    message: "Papad ke 10 packet chahiye, Meerut Cantt mein delivery ho jayegi kya?" },
  { product: "lemon", buyerName: "Suresh Tyagi", status: "CONTACTED", hoursAgo: 72,
    message: "नींबू का अचार 5 किलो चाहिए, शादी के लिए। अगले हफ़्ते तक मिल जाएगा?" },
  { product: "kurti", buyerName: "Neha Joshi", status: "CONTACTED", hoursAgo: 50,
    message: "Kurti M size mein 6 piece chahiye, alag-alag colour mein. Photo bhej sakti hain WhatsApp par?" },
  { product: "juteBag", buyerName: "Anjali Verma", status: "NEW", hoursAgo: 26,
    message: "हमारे NGO के कार्यक्रम के लिए 200 जूट के थैले चाहिए। क्या उन पर हमारा नाम छप सकता है?" },
  { product: "honey1kg", buyerName: "Imran Khan", status: "CLOSED", hoursAgo: 150,
    message: "Gift hampers ke liye 30 kg shahad chahiye tha. Sample mil gaya, dhanyavaad!" },
  { product: "kulhad", buyerName: "Rohit Sharma", status: "NEW", hoursAgo: 8,
    message: "हर हफ़्ते 100 कुल्हड़ चाहिए होटल की चाय के लिए। Meerut तक भेज सकती हैं?" },
  { shop: "rekha", buyerName: "Kamla Prasad", status: "NEW", hoursAgo: 30,
    message: "बेटी की शादी के लिए 500 रंगीन दीये और 200 कुल्हड़ चाहिए, फरवरी में। बात कर सकते हैं?" },
];

const BUY_REQUESTS = [
  { buyer: "rohit", title: "होटल के लिए 50 किलो आम का अचार चाहिए", category: "PAPAD_PICKLE_MAKING", quantity: 50, unit: "KG", neededInDays: 14, createdDaysAgo: 2,
    description: "Meerut में हमारा होटल है। सरसों के तेल वाला घर जैसा आम का अचार चाहिए, 5 किलो की बाल्टियों में। अच्छा लगा तो हर महीने ऑर्डर देंगे।" },
  { buyer: "rohit", title: "100 कुल्हड़ हर हफ्ते", category: "POTTERY", quantity: 100, unit: "PIECE", neededInDays: 10, createdDaysAgo: 4,
    description: "होटल की चाय के लिए हर हफ़्ते 100 मिट्टी के कुल्हड़ (लगभग 100 ml) चाहिए। लंबे समय का काम है, पास के समूह को प्राथमिकता।" },
  { buyer: "anjali", title: "200 जूट/कपड़े के थैले — NGO event", category: "HANDICRAFTS", quantity: 200, unit: "PIECE", neededInDays: 20, createdDaysAgo: 3,
    description: "हमारे NGO के पर्यावरण कार्यक्रम में बाँटने के लिए 200 जूट या कपड़े के थैले चाहिए। साइज़ लगभग 14x12 इंच, मज़बूत हैंडल।" },
  { buyer: "imran", title: "Gift hampers के लिए 30 शहद की बोतलें", category: "BEEKEEPING", quantity: 30, unit: "PIECE", neededInDays: 25, createdDaysAgo: 1,
    description: "Lucknow में हमारी गिफ़्ट शॉप है। नए साल के hampers के लिए 30 शहद की बोतलें (500 ग्राम) चाहिए, बिना ब्रांड लेबल के।" },
  { buyer: "imran", title: "दिवाली के लिए 300 मिट्टी के दीये", category: "POTTERY", quantity: 300, unit: "PIECE", neededInDays: -40, createdDaysAgo: 55, status: "CLOSED",
    description: "दिवाली गिफ़्ट बॉक्स के लिए 300 सादे मिट्टी के दीये चाहिए थे। ऑर्डर पूरा हो गया, धन्यवाद।" },
];

// Courses are looked up by category at seed time; missing courses are skipped.
const ENROLL_CATEGORIES = {
  sunita: ["PAPAD_PICKLE_MAKING", "TEACHING_TUTORING"],
  lakshmi: ["TAILORING_EMBROIDERY", "TEACHING_TUTORING"],
  meena: ["BASKET_MAKING", "HANDICRAFTS"],
  kavita: ["BEEKEEPING", "TEACHING_TUTORING"],
  rekha: ["POTTERY", "TEACHING_TUTORING"],
  geeta: ["DAIRY_FARMING", "TAILORING_EMBROIDERY", "HANDICRAFTS", "TEACHING_TUTORING"],
};

// Posted on the first enrolled course of that category; comments by other enrolled demo users.
const POSTS = [
  { author: "lakshmi", category: "TAILORING_EMBROIDERY", daysAgo: 6,
    content: "इस कोर्स से सीखकर हमने अपनी कुर्तियों की फ़िनिशिंग सुधारी। अब हमारी दुकान पर ऑनलाइन ऑर्डर भी आने लगे हैं! 🙏",
    comments: [{ author: "geeta", content: "बहुत बढ़िया दीदी! मैं भी सिलाई सीख रही हूँ, आपसे बात करनी है।" }] },
  { author: "rekha", category: "POTTERY", daysAgo: 4,
    content: "भट्टी का तापमान ठीक रखने वाला पाठ बहुत काम का था। अब हमारे कुल्हड़ कम टूटते हैं।",
    comments: [] },
  { author: "kavita", category: "TEACHING_TUTORING", daysAgo: 3,
    content: "WhatsApp Business पर कैटलॉग बनाना सीखा। अब ग्राहकों को शहद की फ़ोटो और दाम एक साथ भेज देती हूँ।",
    comments: [
      { author: "sunita", content: "मैंने भी अपने अचार का कैटलॉग बना लिया, धन्यवाद यह बताने के लिए!" },
      { author: "rekha", content: "बहुत अच्छा तरीका है, मैं भी आज़माऊँगी।" },
    ] },
];

const DEMO_HINTS = {
  sunita: "Seller: My Shop with 4 products, inbox with 2 NEW inquiries (badge)",
  lakshmi: "Seller: embroidery shop; enrolled in the tailoring course (course page CTA + products strip)",
  meena: "Seller: bamboo shop; one product OUT OF STOCK; jute bag shows on the Handicrafts course",
  kavita: "Seller: honey shop; inbox has a CLOSED inquiry; community post",
  rekha: "Seller with phone HIDDEN (message-only); 1 HIDDEN product; pottery course link",
  geeta: "Learner (no shop): enrolled courses -> 'start selling' CTA -> open a shop",
  rohit: "Buyer (hotel): 2 open buy requests (pickle, kulhad)",
  anjali: "Buyer (NGO): open request for 200 jute/cloth bags",
  imran: "Buyer (gift shop): 1 open + 1 CLOSED request",
};

// ---------- Seeding ----------

function readDemoPhone() {
  const phone = normalizeWhatsappNumber(process.env.DEMO_PHONE ?? "");
  if (!/^[6-9]\d{9}$/.test(phone)) {
    console.error(
      "DEMO_PHONE is missing or invalid. Set it to a 10-digit Indian mobile number (starting with 6-9), e.g.\n" +
        "  DEMO_PHONE=98XXXXXXXX node scripts/seedDemoData.js"
    );
    process.exit(1);
  }
  return phone;
}

const emailOf = (key) => `${key}${DEMO_EMAIL_DOMAIN}`;

// Every row must pass the same validators as the real forms, checked before anything is written.
function validateDemoData(phone) {
  const problems = [];
  const check = (label, errors) => errors.forEach((e) => problems.push(`${label}: ${e}`));
  for (const s of SHOPS) check(`shop ${s.shopName}`, validateSellerProfileInput({ ...s, whatsappNumber: phone }));
  for (const p of PRODUCTS) check(`product ${p.key}`, validateProductInput(p));
  for (const i of INQUIRIES) {
    const target = i.product ? { productId: 1 } : { sellerId: 1 };
    check(`inquiry ${i.buyerName}`, validateInquiryInput({ ...target, ...i, buyerPhone: phone }));
  }
  for (const r of BUY_REQUESTS) {
    // The CLOSED request is an old one, so its past needed-by date is expected.
    const neededBy = r.status === "CLOSED" ? undefined : indiaDateInDays(r.neededInDays).toISOString().slice(0, 10);
    check(`buy request ${r.title}`, validateBuyRequestInput({ ...r, neededBy }, { now }));
  }
  if (problems.length > 0) throw new Error(`Demo data does not pass validation:\n  ${problems.join("\n  ")}`);
}

async function seed(phone) {
  const users = {};
  for (const [i, u] of USERS.entries()) {
    const created = await prisma.user.create({
      data: {
        name: u.name,
        email: emailOf(u.key),
        password: await bcrypt.hash(PASSWORD, SALT_ROUNDS),
        role: u.role,
        phone,
        shgName: u.shgName ?? null,
        occupation: u.occupation ?? null,
        district: u.district,
        state: u.state,
        createdAt: daysAgo(30 - i),
      },
      select: { id: true },
    });
    users[u.key] = { ...u, id: created.id };
  }
  console.log(`Users: ${USERS.length}`);

  const shops = {};
  for (const s of SHOPS) {
    const owner = users[s.owner];
    const shop = await prisma.sellerProfile.create({
      data: {
        userId: owner.id,
        shopName: s.shopName,
        bio: s.bio,
        whatsappNumber: phone,
        showPhone: s.showPhone,
        district: owner.district,
        state: owner.state,
        createdAt: daysAgo(s.createdDaysAgo),
      },
      select: { id: true },
    });
    shops[s.owner] = shop.id;
  }
  console.log(`Shops: ${SHOPS.length}`);

  const products = {};
  let imageCount = 0;
  for (const p of PRODUCTS) {
    const created = await prisma.product.create({
      data: {
        sellerId: shops[p.owner],
        title: p.title,
        description: p.description,
        category: p.category,
        price: p.price,
        unit: p.unit,
        minOrderQty: p.minOrderQty,
        isAvailable: p.isAvailable ?? true,
        status: p.status ?? "ACTIVE",
        createdAt: daysAgo(p.createdDaysAgo, 2),
      },
      select: { id: true },
    });
    products[p.key] = created.id;
    for (const [order, file] of p.images.entries()) {
      const buffer = await readFile(path.join(IMAGES_DIR, file));
      const { url, publicId } = await uploadImage(buffer, { folder: DEMO_IMAGE_FOLDER });
      // Recorded right after upload, so a failed run can be cleaned up by deleteDemoData().
      await prisma.productImage.create({ data: { productId: created.id, url, publicId, order } });
      imageCount += 1;
    }
    const flags = [p.status === "HIDDEN" && "HIDDEN", p.isAvailable === false && "out of stock"].filter(Boolean);
    console.log(`  product #${created.id} ${p.title} (${p.images.length} img)${flags.length ? ` [${flags.join(", ")}]` : ""}`);
  }
  console.log(`Products: ${PRODUCTS.length}, images: ${imageCount} (Cloudinary folder ${DEMO_IMAGE_FOLDER})`);

  for (const inq of INQUIRIES) {
    const owner = inq.product ? PRODUCTS.find((p) => p.key === inq.product).owner : inq.shop;
    await prisma.inquiry.create({
      data: {
        sellerId: shops[owner],
        productId: inq.product ? products[inq.product] : null,
        buyerName: inq.buyerName,
        buyerPhone: phone,
        message: inq.message,
        status: inq.status,
        createdAt: daysAgo(0, inq.hoursAgo),
      },
    });
  }
  console.log(`Inquiries: ${INQUIRIES.length}`);

  for (const r of BUY_REQUESTS) {
    const buyer = users[r.buyer];
    const createdAt = daysAgo(r.createdDaysAgo, 5);
    await prisma.buyRequest.create({
      data: {
        buyerId: buyer.id,
        title: r.title,
        description: r.description,
        category: r.category,
        quantity: r.quantity,
        unit: r.unit,
        district: buyer.district,
        state: buyer.state,
        neededBy: indiaDateInDays(r.neededInDays),
        status: r.status ?? "OPEN",
        createdAt,
        updatedAt: r.status === "CLOSED" ? daysAgo(r.createdDaysAgo - 15) : createdAt,
      },
    });
  }
  console.log(`Buy requests: ${BUY_REQUESTS.length}`);

  const courses = await prisma.course.findMany({ orderBy: { id: "asc" }, select: { id: true, title: true, category: true } });
  const enrolled = {}; // userKey -> [course]
  let enrollmentCount = 0;
  for (const [key, categories] of Object.entries(ENROLL_CATEGORIES)) {
    const picks = courses.filter((c) => categories.includes(c.category));
    enrolled[key] = picks;
    for (const [i, c] of picks.entries()) {
      await prisma.enrollment.create({ data: { userId: users[key].id, courseId: c.id, enrolledAt: daysAgo(26 - i * 3) } });
      enrollmentCount += 1;
    }
    console.log(`  ${users[key].name}: ${picks.map((c) => `#${c.id} ${c.title}`).join(" | ") || "(no matching course)"}`);
  }
  console.log(`Enrollments: ${enrollmentCount}`);

  let postCount = 0;
  let commentCount = 0;
  for (const p of POSTS) {
    const course = enrolled[p.author].find((c) => c.category === p.category);
    if (!course) continue;
    const post = await prisma.post.create({
      data: { courseId: course.id, authorId: users[p.author].id, content: p.content, createdAt: daysAgo(p.daysAgo) },
      select: { id: true },
    });
    postCount += 1;
    for (const [i, c] of p.comments.entries()) {
      if (!enrolled[c.author].some((e) => e.id === course.id)) continue;
      await prisma.comment.create({
        data: { postId: post.id, authorId: users[c.author].id, content: c.content, createdAt: daysAgo(p.daysAgo - 1, -i) },
      });
      commentCount += 1;
    }
  }
  console.log(`Community posts: ${postCount}, comments: ${commentCount}`);
}

function printCredentials() {
  console.log("\nDemo logins (password for all: " + PASSWORD + ")");
  const rows = USERS.map((u) => [emailOf(u.key), PASSWORD, u.role, DEMO_HINTS[u.key]]);
  const widths = [0, 1, 2].map((i) => Math.max(...rows.map((r) => r[i].length), ["Email", "Password", "Role"][i].length));
  const line = (r) => r.map((cell, i) => (i < 3 ? cell.padEnd(widths[i]) : cell)).join(" | ");
  console.log(line(["Email", "Password", "Role", "What to demo"]));
  console.log(widths.map((w) => "-".repeat(w)).join("-|-") + "-|-" + "-".repeat(20));
  rows.forEach((r) => console.log(line(r)));
}

async function main() {
  const phone = readDemoPhone();
  if (!isCloudinaryConfigured()) {
    console.error("Cloudinary is not configured (CLOUDINARY_* in Backend/.env); demo product photos cannot be uploaded.");
    process.exitCode = 1;
    return;
  }

  validateDemoData(phone);

  const existing = await getDemoDataCounts();
  if (existing.users > 0) {
    if (!RESET) {
      console.error("Demo data already exists. Delete it from the admin page or run with --reset.");
      process.exitCode = 1;
      return;
    }
    const deleted = await deleteDemoData();
    console.log("--reset: deleted existing demo data:", JSON.stringify(deleted));
  }

  console.log("Seeding demo data (all phone/WhatsApp numbers = DEMO_PHONE, not printed)...");
  try {
    await seed(phone);
  } catch (err) {
    console.error("Seeding failed:", err?.message || err);
    console.error("Rolling back: removing the partial demo data...");
    const removed = await deleteDemoData();
    console.error("Rolled back:", JSON.stringify(removed));
    process.exitCode = 1;
    return;
  }

  console.log("\nDemo data counts:", JSON.stringify(await getDemoDataCounts()));
  printCredentials();
}

try {
  await main();
} catch (err) {
  console.error("seedDemoData failed:", err?.message || err);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
