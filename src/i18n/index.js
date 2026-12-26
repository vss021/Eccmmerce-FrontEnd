import i18n from "i18next";
import { initReactI18next } from "react-i18next";

/** Shared UI strings. Page-specific copy can add keys here as it gets translated. */
const resources = {
  en: {
    translation: {
      search_placeholder: "Search for products, brands and more",
      sign_in: "Sign in",
      sign_up: "Create account",
      sign_out: "Sign out",
      cart: "Cart",
      wishlist: "Wishlist",
      account: "My account",
      orders: "Orders",
      all_categories: "All categories",
      seller_dashboard: "Seller dashboard",
      admin_panel: "Admin panel",
      become_seller: "Sell on ShopSphere",
      add_to_cart: "Add to cart",
      buy_now: "Buy now",
      out_of_stock: "Out of stock",
      free_delivery_over: "Free delivery on orders over {{amount}}",
      newsletter_title: "Get deals in your inbox",
      subscribe: "Subscribe",
      help: "Help",
      language: "Language",
    },
  },
  hi: {
    translation: {
      search_placeholder: "उत्पाद, ब्रांड और बहुत कुछ खोजें",
      sign_in: "साइन इन करें",
      sign_up: "खाता बनाएं",
      sign_out: "साइन आउट",
      cart: "कार्ट",
      wishlist: "विशलिस्ट",
      account: "मेरा खाता",
      orders: "ऑर्डर",
      all_categories: "सभी श्रेणियाँ",
      seller_dashboard: "विक्रेता डैशबोर्ड",
      admin_panel: "एडमिन पैनल",
      become_seller: "ShopSphere पर बेचें",
      add_to_cart: "कार्ट में डालें",
      buy_now: "अभी खरीदें",
      out_of_stock: "स्टॉक में नहीं",
      free_delivery_over: "{{amount}} से ऊपर के ऑर्डर पर मुफ़्त डिलीवरी",
      newsletter_title: "ऑफ़र सीधे अपने इनबॉक्स में पाएं",
      subscribe: "सब्सक्राइब करें",
      help: "सहायता",
      language: "भाषा",
    },
  },
};

let lng = "en";
try {
  lng = localStorage.getItem("ss_lang") || (navigator.language?.startsWith("hi") ? "hi" : "en");
} catch {
  /* storage unavailable */
}

i18n.use(initReactI18next).init({ resources, lng, fallbackLng: "en", interpolation: { escapeValue: false } });
i18n.on("languageChanged", (l) => {
  document.documentElement.lang = l;
  try {
    localStorage.setItem("ss_lang", l);
  } catch {
    /* storage unavailable */
  }
});
document.documentElement.lang = lng;

export default i18n;
