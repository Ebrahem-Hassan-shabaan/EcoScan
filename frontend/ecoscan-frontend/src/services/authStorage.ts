import { Platform } from 'react-native';


const TOKEN_KEY = 'ecoscan_auth_token';
const USER_KEY = 'ecoscan_user_data';

export const AuthStorage = {

    saveToken: async (token: string): Promise<void> => {
    if (Platform.OS === 'web') {
      localStorage.setItem(TOKEN_KEY, token);
      return;
    }

        try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem(TOKEN_KEY, token);
    } catch {
      console.warn('[AuthStorage] Could not save token, expo-secure-store not installed yet.');
    }
  },


    getToken: async (): Promise<string | null> => {
    if (Platform.OS === 'web') {
      return localStorage.getItem(TOKEN_KEY);
    }
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      return await AsyncStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },


    removeToken: async (): Promise<void> => {
    if (Platform.OS === 'web') {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      return;
    }
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.removeItem(TOKEN_KEY);
      await AsyncStorage.removeItem(USER_KEY);
    } catch {
      console.warn('[AuthStorage] Could not remove token.');
    }
  },


    saveUser: async (user: object): Promise<void> => {
    const str = JSON.stringify(user);
    if (Platform.OS === 'web') {
      localStorage.setItem(USER_KEY, str);
      return;
    }
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem(USER_KEY, str);
    } catch {}
  },


    getUser: async (): Promise<any | null> => {
    if (Platform.OS === 'web') {
      const str = localStorage.getItem(USER_KEY);
      return str ? JSON.parse(str) : null;
    }
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const str = await AsyncStorage.getItem(USER_KEY);
      return str ? JSON.parse(str) : null;
    } catch {
      return null;
    }
  },
};
