import { Platform } from "react-native";
import Constants from "expo-constants";
import { emitCoinsChanged } from "./coinEvents";

// Dynamically determine the backend URL based on the platform and host configuration
const getBaseUrl = () => {
  // 1. Web browser environment
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.location) {
      // Use the exact same hostname/IP that loaded the page (e.g. localhost, 127.0.0.1, or local IP)
      return `http://${window.location.hostname}:4000/api`;
    }
    return "http://127.0.0.1:4000/api";
  }

  // 2. Native Mobile environment (iOS/Android)
  const hostUri = Constants.expoConfig?.hostUri; // e.g., "192.168.43.223:8081"
  const hostIp = hostUri ? hostUri.split(":")[0] : null;

  if (hostIp) {
    return `http://${hostIp}:4000/api`;
  }

  // Fallbacks if Expo Host URI is not resolved
  const LOCAL_HOST_IP = "192.168.43.223";
  return Platform.select({
    android: `http://10.0.2.2:4000/api`,
    ios: `http://${LOCAL_HOST_IP}:4000/api`,
    default: `http://${LOCAL_HOST_IP}:4000/api`,
  });
};

const BASE_URL = getBaseUrl();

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

export interface PlantedTree {
  id: number;
  user_id: number;
  tree_type: string;
  growth_coins: number;
  growth_stage: "sapling" | "young" | "mature";
  coordinate_lat: string;
  coordinate_lng: string;
  charity_partner: string;
  certificate_id: string;
  planted_at: string;
  days_until_next_stage?: number;
}

export interface FarmStateResult {
  user_id: number;
  tier: string;
  saplings: number;
  trees_planted: number;
  eco_coins: number;
  total_carbon_scanned: number;
  streak: number;
  challenges_joined: number;
  trees: PlantedTree[];
  upgrades: string[];
}

export interface PlantTreeResult {
  trees_planted: number;
  coordinates: { lat: string; lng: string };
  certificate_id: string;
  charity: string;
  trees_still_growing: number;
}

export interface LeaderboardResult {
  leaderboard: Array<{
    rank: number;
    user_id: number;
    name: string;
    eco_coins: number;
    streak: number;
    scans_this_week: number;
  }>;
}

export interface ChallengeInfo {
  challenge_id: number;
  name: string;
  description: string;
  target: number;
  reward_coins: number;
  challenge_key: string;
}

export interface ChallengeProgressInfo {
  challenge_id: number;
  challenge_name: string;
  description: string;
  progress: number;
  target: number;
  percent_complete: number;
  completed: boolean;
  reward_coins: number;
}

export interface ChallengeProgressResult {
  challenge_name: string;
  progress: number;
  target: number;
  percent_complete: number;
  completed: boolean;
  reward_coins: number;
  badge: string | null;
}

export interface SquadMember {
  id: number;
  name: string;
  eco_coins: number;
  streak: number;
}

export interface SquadDetails {
  id: number;
  name: string;
  invite_code: string;
  members: SquadMember[];
}

export interface MySquadResult {
  squads: SquadDetails[];
}

export interface ReceiptScanResult {
  mode: string;
  success: boolean;
  receipt: {
    merchant_name: string;
    receipt_date: string;
    items: Array<{
      item_name: string;
      quantity: number | string;
      price: number;
      carbon_kg: number;
      category: string;
      tier: 'A' | 'B' | 'C';
      alternative: {
        name: string;
        carbon_kg: number;
        co2_savings: number;
        sponsored: boolean;
        affiliate_link: string;
      } | null;
    }>;
  };
}

export interface SquadResult {
  success: boolean;
  squad: SquadDetails;
}

export interface AddSquadMemberResult {
  success: boolean;
  added_user: { id: number; name: string };
}

export const EcoScanAPI = {

  getUserStats: async (userId: number = 1): Promise<{ user: UserStats }> => {
    const res = await fetch(`${BASE_URL}/user/streak?userId=${userId}`);
    if (!res.ok) throw new Error("Failed to fetch user stats");
    return res.json();
  },

  scanProductImage: async (base64Image: string, userId: number = 1): Promise<ProductScanResult> => {
    const res = await fetch(`${BASE_URL}/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_base_64: base64Image, use_vision: true }),
    });
    if (!res.ok) throw new Error("Product scan failed");
    const scanData = await res.json();
    return scanData;
  },

  getCoachRecommendations: async (userId: number = 1): Promise<CoachAdviceResult> => {
    const res = await fetch(`${BASE_URL}/coach/recommendations?userId=${userId}`);
    if (!res.ok) throw new Error("Failed to fetch coach recommendations");
    return res.json();
  },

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
    const donationResult = await res.json();
    emitCoinsChanged();
    return donationResult;
  },

  getFarmState: async (userId: number = 1): Promise<FarmStateResult> => {
    const res = await fetch(`${BASE_URL}/farm/state?userId=${userId}`);
    if (!res.ok) throw new Error("Failed to fetch farm state");
    return res.json();
  },

  plantTree: async (userId: number = 1, growth_stage: string = "sapling", cost: number = 30): Promise<any> => {
    const res = await fetch(`${BASE_URL}/farm/plant`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, treeType: growth_stage, growth_stage, cost }),
    });
    if (!res.ok) throw new Error("Planting tree failed");
    const plantResult = await res.json();
    emitCoinsChanged();
    return plantResult;
  },

  updateEcoCoins: async (userId: number, amount: number, operation: "award" | "deduct"): Promise<{ eco_coins: number }> => {
    const res = await fetch(`${BASE_URL}/user/eco-coins`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, amount, operation }),
    });
    if (!res.ok) throw new Error("Coin operation failed");
    const coinsResult = await res.json();
    if (amount !== 0) emitCoinsChanged();
    return coinsResult;
  },

  upgradeTree: async (userId: number, treeId: number, cost: number): Promise<{ success: boolean; tree: any; eco_coins: number }> => {
    const res = await fetch(`${BASE_URL}/farm/upgrade-tree`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, treeId, cost }),
    });
    if (!res.ok) throw new Error("Tree upgrade failed");
    const upgradeResult = await res.json();
    emitCoinsChanged();
    return upgradeResult;
  },

  getLeaderboard: async (): Promise<LeaderboardResult> => {
    const res = await fetch(`${BASE_URL}/squads/leaderboard`);
    if (!res.ok) throw new Error("Failed to fetch leaderboard");
    return res.json();
  },

  getChallengeProgress: async (userId: number = 1): Promise<ChallengeProgressInfo> => {
    const res = await fetch(`${BASE_URL}/challenge/progress?userId=${userId}`);
    if (!res.ok) throw new Error("Failed to fetch challenge progress");
    return res.json();
  },

  getCurrentChallenge: async (): Promise<ChallengeInfo> => {
    const res = await fetch(`${BASE_URL}/challenge/current`);
    if (!res.ok) throw new Error("Failed to fetch current challenge");
    return res.json();
  },

  updateChallengeProgress: async (userId: number = 1, itemsCompleted: number): Promise<ChallengeProgressResult> => {
    const res = await fetch(`${BASE_URL}/challenge/progress`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, itemsCompleted }),
    });
    if (!res.ok) throw new Error("Failed to update challenge progress");
    return res.json();
  },

  getMySquad: async (userId: number = 1): Promise<MySquadResult> => {
    const res = await fetch(`${BASE_URL}/squads/my-squad?userId=${userId}`);
    if (!res.ok) throw new Error("Failed to fetch user squads");
    return res.json();
  },

  createSquad: async (userId: number = 1, name: string): Promise<SquadResult> => {
    const res = await fetch(`${BASE_URL}/squads/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, name }),
    });
    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.error || "Failed to create squad");
    }
    return res.json();
  },

  joinSquad: async (userId: number = 1, inviteCode: string): Promise<SquadResult> => {
    const res = await fetch(`${BASE_URL}/squads/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, inviteCode }),
    });
    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.error || "Failed to join squad");
    }
    return res.json();
  },

  leaveSquad: async (userId: number = 1, squadId: number): Promise<{ success: boolean }> => {
    const res = await fetch(`${BASE_URL}/squads/leave`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, squadId }),
    });
    if (!res.ok) throw new Error("Failed to leave squad");
    return res.json();
  },

  addSquadMember: async (squadId: number, username: string): Promise<AddSquadMemberResult> => {
    const res = await fetch(`${BASE_URL}/squads/add-member`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ squadId, username }),
    });
    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.error || "Failed to add squad member");
    }
    return res.json();
  },

  scanReceiptImage: async (base64Image: string, userId: number = 1): Promise<ReceiptScanResult> => {
    const res = await fetch(`${BASE_URL}/scan/receipt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_base_64: base64Image }),
    });
    if (!res.ok) throw new Error("Receipt scan failed");
    const scanData = await res.json();

    if (scanData.success && scanData.receipt && Array.isArray(scanData.receipt.items)) {
      for (const item of scanData.receipt.items) {
        try {
          await fetch(`${BASE_URL}/user/scan-success`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId, carbon_kg: item.carbon_kg }),
          });
        } catch (e) {
          console.error("Failed to log receipt item scan success:", e);
        }
      }
      emitCoinsChanged();
    }
    return scanData;
  },
  // ─── AUTH FUNCTIONS ───────────────────────────────────────────────────────

  signup: async (name: string, email: string, password: string): Promise<{ token: string; user: any }> => {
    const res = await fetch(`${BASE_URL}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Signup failed');
    return data;
  },

  login: async (email: string, password: string): Promise<{ token: string; user: any }> => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    return data;
  },

  validateSession: async (token: string): Promise<{ user: any }> => {
    const res = await fetch(`${BASE_URL}/auth/session`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) throw new Error('Session expired');
    return data;
  },

  forgotPassword: async (email: string): Promise<{ message: string }> => {
    const res = await fetch(`${BASE_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    return res.json();
  },

  // ─── SOCIAL FUNCTIONS ─────────────────────────────────────────────────────

  searchUsers: async (query: string, userId: number): Promise<{ users: Friend[] }> => {
    const res = await fetch(`${BASE_URL}/social/search?query=${encodeURIComponent(query)}&userId=${userId}`);
    if (!res.ok) throw new Error('Search failed');
    return res.json();
  },

  getFriends: async (userId: number): Promise<{ friends: Friend[]; count: number }> => {
    const res = await fetch(`${BASE_URL}/social/friends?userId=${userId}`);
    if (!res.ok) throw new Error('Failed to fetch friends');
    return res.json();
  },

  sendFriendRequest: async (userId: number, targetEcoId: string): Promise<{ success: boolean; message: string }> => {
    const res = await fetch(`${BASE_URL}/social/friend-request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, targetEcoId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to send request');
    return data;
  },

  respondFriendRequest: async (userId: number, notificationId: number, action: 'accept' | 'reject'): Promise<{ success: boolean }> => {
    const res = await fetch(`${BASE_URL}/social/friend-respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, notificationId, action }),
    });
    if (!res.ok) throw new Error('Failed to respond to request');
    return res.json();
  },

  getNotifications: async (userId: number): Promise<{ notifications: EcoNotification[]; unread_count: number }> => {
    const res = await fetch(`${BASE_URL}/social/notifications?userId=${userId}`);
    if (!res.ok) throw new Error('Failed to fetch notifications');
    return res.json();
  },

  markNotificationRead: async (userId: number, notificationId: number): Promise<{ success: boolean }> => {
    const res = await fetch(`${BASE_URL}/social/mark-read`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, notificationId }),
    });
    return res.json();
  },

  sendSquadInvite: async (userId: number, friendId: number, squadId: number): Promise<{ success: boolean; message: string }> => {
    const res = await fetch(`${BASE_URL}/social/squad-invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, friendId, squadId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to send squad invite');
    return data;
  },

  respondSquadInvite: async (userId: number, notificationId: number, action: 'accept' | 'reject'): Promise<{ success: boolean }> => {
    const res = await fetch(`${BASE_URL}/social/squad-respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, notificationId, action }),
    });
    if (!res.ok) throw new Error('Failed to respond to squad invite');
    return res.json();
  },

  // ─── ADVICE & QUIZ FUNCTIONS ─────────────────────────────────────────────

  getJourneyProgress: async (userId: number): Promise<JourneyProgressResult> => {
    const res = await fetch(`${BASE_URL}/journey/progress?userId=${userId}`);
    if (!res.ok) throw new Error('Failed to fetch journey progress');
    return res.json();
  },

  getJourneyLesson: async (userId: number, day: number): Promise<JourneyLesson> => {
    const res = await fetch(`${BASE_URL}/journey/lesson/${day}?userId=${userId}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch journey lesson');
    return data;
  },

  submitJourneyAnswer: async (userId: number, day: number, selectedIndex: number): Promise<JourneySubmitResult> => {
    const res = await fetch(`${BASE_URL}/journey/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, day, selectedIndex }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to submit journey answer');
    return data;
  },

  // ─── CHAT FUNCTIONS ───────────────────────────────────────────────────────

  getConversations: async (userId: number): Promise<{ conversations: Conversation[] }> => {
    const res = await fetch(`${BASE_URL}/chat/conversations?userId=${userId}`);
    if (!res.ok) throw new Error('Failed to fetch conversations');
    return res.json();
  },

  getOrCreateDirectConversation: async (userId: number, otherUserId: number): Promise<{ conversation: Conversation }> => {
    const res = await fetch(`${BASE_URL}/chat/conversations/direct`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, otherUserId }),
    });
    if (!res.ok) throw new Error('Failed to get/create conversation');
    return res.json();
  },

  getMessages: async (conversationId: number, userId: number, before?: string, limit?: number): Promise<{ messages: ChatMessage[] }> => {
    let url = `${BASE_URL}/chat/conversations/${conversationId}/messages?userId=${userId}`;
    if (before) url += `&before=${encodeURIComponent(before)}`;
    if (limit) url += `&limit=${limit}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch messages');
    return res.json();
  },

  sendMessage: async (conversationId: number, userId: number, content: string, replyTo?: number): Promise<{ message: ChatMessage }> => {
    const res = await fetch(`${BASE_URL}/chat/conversations/${conversationId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, content, replyTo }),
    });
    if (!res.ok) throw new Error('Failed to send message');
    return res.json();
  },

  toggleReaction: async (messageId: number, userId: number, emoji: string): Promise<{ success: boolean; reactions: Record<string, string> }> => {
    const res = await fetch(`${BASE_URL}/chat/messages/${messageId}/reaction`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, emoji }),
    });
    if (!res.ok) throw new Error('Failed to toggle reaction');
    return res.json();
  },

  deleteMessage: async (messageId: number, userId: number): Promise<{ success: boolean }> => {
    const res = await fetch(`${BASE_URL}/chat/messages/${messageId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    if (!res.ok) throw new Error('Failed to delete message');
    return res.json();
  },

  getOrCreateSquadConversation: async (squadId: number, userId: number): Promise<{ conversation: Conversation }> => {
    const res = await fetch(`${BASE_URL}/chat/conversations/squad/${squadId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    if (!res.ok) throw new Error('Failed to get/create squad conversation');
    return res.json();
  },

};

// ─── Chat Interfaces ────────────────────────────────────────────────────────
export interface ChatParticipant {
  id: number;
  name: string;
}

export interface Conversation {
  id: number;
  type: 'direct' | 'squad';
  name: string | null;
  squad_id: number | null;
  created_at: string;
  last_sender_name: string | null;
  last_message: string | null;
  last_message_at: string | null;
  unread_count: number;
  participants: ChatParticipant[];
  squad_name: string | null;
}

// ─── Advice & Quiz Interfaces ───────────────────────────────────────────────
export type JourneyDayStatus = 'completed' | 'available' | 'waiting' | 'locked';

export interface JourneyDay {
  day: number;
  status: JourneyDayStatus;
  correct?: boolean;
  unlocks_at?: string;
}

export interface JourneyProgressResult {
  lessons_completed: number;
  insight_chain: number;
  best_insight_chain: number;
  days: JourneyDay[];
  can_open_today: boolean;
}

export interface JourneyLesson {
  day: number;
  title: string;
  content: string;
  category: string;
  coin_reward: number;
  question: string;
  options: string[];
}

export interface JourneySubmitResult {
  correct: boolean;
  explanation: string;
  encouragement: string;
  coins_awarded: number;
  insight_chain: number;
  next_day_unlocks_at: string | null;
  correct_index: number;
  correct_answer: string;
}

export interface ChatMessage {
  id: number;
  conversation_id: number;
  sender_id: number;
  sender_name: string;
  content: string;
  reply_to: number | null;
  reply_to_message?: { id: number; content: string; sender_name: string } | null;
  reactions: Record<string, string>;
  created_at: string;
}

// ─── Social Interfaces ──────────────────────────────────────────────────────
export interface Friend {
  id: number;
  eco_id: string;
  name: string;
  eco_coins: number;
  streak: number;
  friendship_status?: string | null;
}

export interface EcoNotification {
  id: number;
  user_id: number;
  sender_id: number;
  sender_name: string;
  type: 'friend_request' | 'friend_accepted' | 'squad_invite' | 'squad_accepted';
  status: 'unread' | 'read';
  related_id?: number;
  message: string;
  created_at: string;
}

