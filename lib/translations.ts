export type Language = 'tr' | 'en';

export const translations = {
  tr: {
    meta: {
      title: "Ege Kaya",
      description: "Ege Kaya AI Asistanı",
    },
    popup: {
      title: "Merhaba!",
      p1: "Web sitem şu an erken erişim / deneme (beta) aşamasındadır.",
      p2: "Bu nedenle bazı alanlarda hata veya eksikliklerle karşılaşmanız mümkündür.",
      p3: "Gördüğünüz hata ve sorunları benimle paylaşırsanız, geliştirme sürecine büyük katkı sağlamış olursunuz.",
      p4: "Anlayışınız ve desteğiniz için teşekkür ederim.",
      button: "Anladım",
    },
    welcome: {
      title: "Merhaba, ben Ege Kaya'nın kişisel yapay zeka asistanıyım!",
      subtitle: "Size nasıl yardımcı olabilirim?",
    },
    suggestions: [
      "Teknik becerilerin neler?",
      "Staj ve projelerinden bahseder misin?",
      "Siber güvenlikle ilgili neler yapıyorsun?",
    ],
    input: {
      label: "Mesajınız",
      placeholder: "Ege Kaya hakkında bir soru sor...",
      disclaimer: "Yapay zeka hata yapabilir.",
      contact: "İletişim",
      contactUrl: "https://egekaya.net/tr/iletisim",
      copyright: "© 2026 Ege Kaya – egekaya.net. Tüm hakları saklıdır.",
      submitLabel: "Mesajı gönder",
    },
    chat: {
      genericError: "Yapay zeka yanit veremedi.",
      invalidRequest: "Gecerli bir mesaj gonderin.",
      requestTooLarge: "Istek govdesi cok buyuk.",
      rateLimited: "Cok fazla istek gonderdiniz. Lutfen daha sonra tekrar deneyin.",
      promptTooLong: "Mesaj cok uzun. Lutfen kisaltip tekrar deneyin.",
    },
  },
  en: {
    meta: {
      title: "Ege Kaya",
      description: "Ege Kaya AI Assistant",
    },
    popup: {
      title: "Hello!",
      p1: "My website is currently in early access / beta phase.",
      p2: "Therefore, you may encounter errors or missing features in some areas.",
      p3: "If you share the errors and issues you see with me, you will make a great contribution to the development process.",
      p4: "Thank you for your understanding and support.",
      button: "Understood",
    },
    welcome: {
      title: "Hello, I am Ege Kaya's personal AI assistant!",
      subtitle: "How can I help you?",
    },
    suggestions: [
      "What are your technical skills?",
      "Can you tell me about your internships and projects?",
      "What do you do regarding cyber security?",
    ],
    input: {
      label: "Your message",
      placeholder: "Ask a question about Ege Kaya...",
      disclaimer: "AI can make mistakes.",
      contact: "Contact",
      contactUrl: "https://egekaya.net/en/contact",
      copyright: "© 2026 Ege Kaya – egekaya.net. All rights reserved.",
      submitLabel: "Send message",
    },
    chat: {
      genericError: "The AI could not respond.",
      invalidRequest: "Send a valid message.",
      requestTooLarge: "The request body is too large.",
      rateLimited: "Too many requests. Please try again later.",
      promptTooLong: "Your message is too long. Please shorten it and try again.",
    },
  },
};
