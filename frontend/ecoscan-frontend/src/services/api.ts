import { Platform } from "react-native";

// استبدلي هذا الـ IP بـ IP جهازك المحلي عند تشغيل التطبيق على الهاتف الحقيقي
// في المحاكي الخاص بأندرويد نقوم باستخدام 10.0.2.2 كعنوان افتراضي للجهاز المضيف
const LOCAL_HOST_IP = "192.168.1.142"; // الـ IP بتاعك الحالي صح وممتاز

const BASE_URL = Platform.select({
  android: `http://10.0.2.2:4000/api`, // للمحاكي الافتراضي لأندرويد
  ios: `http://${LOCAL_HOST_IP}:4000/api`, // تم التعديل هنا ليفهم الـ IP الحقيقي
  default: `http://${LOCAL_HOST_IP}:4000/api`,
});

export interface UserStats {
  id: number;
  name: string;
  streak: number;
  last_scan_date: string;
  eco_coins: number;
}

export interface ProductScanResult {
  product: {
    id: number | null;
    name: string;
    carbon_kg: number;
    category: string;
  };
  carbon_kg: number;
  tier: 'A' | 'B' | 'C';
  eco_twin_advice: {
    advice: string;
    alternatives: Array<{
      name: string;
      carbon_kg: number;
      category: string;
      co2_savings: number;
      impact_equivalent: string;
      sponsored: boolean;
      affiliate_link: string;
    }>;
  };
}

export interface CoachAdviceResult {
  user_id: number;
  name: string;
  streak: number;
  eco_coins: number;
  coach_advice: {
    summary: string;
    weekly_tip: string;
    savings_achievement: string;
  };
}

export interface DonationResult {
  success: boolean;
  certificate: {
    certificate_id: string;
    recipient: string;
    donation_amount: string;
    platform_fee: string;
    trees_planted: number;
    charity_partner: string;
    coordinates: { lat: string; lng: string };
    satellite_map_url: string;
    issue_date: string;
    impact_statement: string;
  };
  remaining_eco_coins: number;
}

export const EcoScanAPI = {
  // 1. الحصول على حالة المستخدم الحالية (Streak & Coins)
  getUserStats: async (userId: number = 1): Promise<{ user: UserStats }> => {
    const res = await fetch(`${BASE_URL}/user/streak?userId=${userId}`);
    if (!res.ok) throw new Error("Failed to fetch user stats");
    return res.json();
  },

  // 2. إرسال صورة للمسح البيئي واستخراج النتائج
  scanProductImage: async (base64Image: string, userId: number = 1): Promise<ProductScanResult> => {
    // نقوم بإرسال الصورة كـ base64 إلى الـ Backend
    const res = await fetch(`${BASE_URL}/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_base64: base64Image, use_vision: true }),
    });
    if (!res.ok) throw new Error("Product scan failed");
    const scanData = await res.json();

    // بعد نجاح المسح، نقوم بتحديث نقاط المستخدم وسجله في قاعدة البيانات
    await fetch(`${BASE_URL}/user/scan-success`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, carbon_kg: scanData.carbon_kg }),
    });

    return scanData;
  },

  // 3. الحصول على نصائح وتوصيات جواز الكربون (Carbon Passport)
  getCoachRecommendations: async (userId: number = 1): Promise<CoachAdviceResult> => {
    const res = await fetch(`${BASE_URL}/coach/recommendations?userId=${userId}`);
    if (!res.ok) throw new Error("Failed to fetch coach recommendations");
    return res.json();
  },

  // 4. إجراء تبرع بالـ Eco Coins لزراعة شجرة حقيقية
  donateEcoCoins: async (userId: number = 1, amountEgp: number = 25): Promise<DonationResult> => {
    const res = await fetch(`${BASE_URL}/redemption/donate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, donation_egp: amountEgp }),
    });
    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.error || "Donation failed");
    }
    return res.json();
  }
};
