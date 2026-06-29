import { Platform } from 'react-native';

const DISMISSED_KEY = 'ecoscan_promo_dismissed';
const POSITION_X_KEY = 'ecoscan_promo_position_x';
const POSITION_Y_KEY = 'ecoscan_promo_position_y';
const REDEEMED_KEY = 'ecoscan_promo_redeemed';
const BALANCE_KEY = 'ecoscan_promo_balance';

async function getStorage() {
  if (Platform.OS === 'web') return null;
  try {
    return require('@react-native-async-storage/async-storage').default;
  } catch {
    return null;
  }
}

export const PromoStorage = {
  isDismissed: async (): Promise<boolean> => {
    const store = await getStorage();
    if (!store) return localStorage.getItem(DISMISSED_KEY) === 'true';
    try {
      const val = await store.getItem(DISMISSED_KEY);
      return val === 'true';
    } catch { return false; }
  },

  setDismissed: async (val: boolean): Promise<void> => {
    const store = await getStorage();
    if (!store) { localStorage.setItem(DISMISSED_KEY, val ? 'true' : 'false'); return; }
    try {
      await store.setItem(DISMISSED_KEY, val ? 'true' : 'false');
    } catch { console.warn('[PromoStorage] Could not save dismissed state.'); }
  },

  getPosition: async (): Promise<{ x: number; y: number } | null> => {
    const store = await getStorage();
    if (!store) {
      const x = localStorage.getItem(POSITION_X_KEY);
      const y = localStorage.getItem(POSITION_Y_KEY);
      if (x !== null && y !== null) return { x: parseFloat(x), y: parseFloat(y) };
      return null;
    }
    try {
      const [x, y] = await Promise.all([
        store.getItem(POSITION_X_KEY),
        store.getItem(POSITION_Y_KEY),
      ]);
      if (x !== null && y !== null) return { x: parseFloat(x), y: parseFloat(y) };
      return null;
    } catch { return null; }
  },

  setPosition: async (x: number, y: number): Promise<void> => {
    const store = await getStorage();
    if (!store) { localStorage.setItem(POSITION_X_KEY, String(x)); localStorage.setItem(POSITION_Y_KEY, String(y)); return; }
    try {
      await Promise.all([
        store.setItem(POSITION_X_KEY, String(x)),
        store.setItem(POSITION_Y_KEY, String(y)),
      ]);
    } catch { console.warn('[PromoStorage] Could not save position.'); }
  },

  getRedeemedOffers: async (): Promise<string[]> => {
    const store = await getStorage();
    if (!store) {
      const raw = localStorage.getItem(REDEEMED_KEY);
      return raw ? JSON.parse(raw) : [];
    }
    try {
      const raw = await store.getItem(REDEEMED_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  },

  addRedeemedOffer: async (id: string): Promise<void> => {
    const list = await PromoStorage.getRedeemedOffers();
    if (list.includes(id)) return;
    list.push(id);
    const store = await getStorage();
    if (!store) { localStorage.setItem(REDEEMED_KEY, JSON.stringify(list)); return; }
    try {
      await store.setItem(REDEEMED_KEY, JSON.stringify(list));
    } catch { console.warn('[PromoStorage] Could not save redeemed offers.'); }
  },

  getSavedBalance: async (): Promise<number | null> => {
    const store = await getStorage();
    if (!store) {
      const raw = localStorage.getItem(BALANCE_KEY);
      return raw ? parseInt(raw, 10) : null;
    }
    try {
      const raw = await store.getItem(BALANCE_KEY);
      return raw ? parseInt(raw, 10) : null;
    } catch { return null; }
  },

  saveBalance: async (coins: number): Promise<void> => {
    const store = await getStorage();
    if (!store) { localStorage.setItem(BALANCE_KEY, String(coins)); return; }
    try {
      await store.setItem(BALANCE_KEY, String(coins));
    } catch { console.warn('[PromoStorage] Could not save balance.'); }
  },
};
