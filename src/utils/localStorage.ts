import { NativeModules } from 'react-native';
const { CallSocketManagerBridge } = NativeModules;
import AsyncStorage from '@react-native-async-storage/async-storage';
const MEMOS_STORAGE_KEY = '@memos';


async function setupCallSocket() {
  const token = await AsyncStorage.getItem('@token');
  if (token) {
    CallSocketManagerBridge.connectWithToken(token);
  }
}

export const connectNativeSocketWithToken = async () => {
    try {
      const token = await AsyncStorage.getItem('@token');
      if (token) {
        NativeModules.CallSocketManagerBridge.connectWithToken(token);
      } else {
        console.warn('No token found in AsyncStorage');
      }
    } catch (error) {
      console.error('Error connecting native socket:', error);
    }
  };

export const ensureNativeSocketConnection = async () => {
    try {
      const token = await AsyncStorage.getItem('@token');
      if (token) {
        console.log('🔌 [localStorage] Ensuring native socket connection...');
        NativeModules.CallSocketManagerBridge.ensureConnectionWithToken(token);
      } else {
        console.warn('No token found in AsyncStorage for socket connection');
      }
    } catch (error) {
      console.error('Error ensuring native socket connection:', error);
    }
  };

export const checkNativeSocketConnection = async (): Promise<boolean> => {
    try {
      return await NativeModules.CallSocketManagerBridge.isSocketConnected();
    } catch (error) {
      console.error('Error checking native socket connection:', error);
      return false;
    }
  };

export interface LocalMemo {
    id: string;
    title: string;
    content: Array<{
        type: 'text' | 'image';
        content: string;
    }>;
    createdAt: string;
    bookmark: boolean;
}
export const getLocalMemos = async (): Promise<LocalMemo[]> => {
    try {
        const memos = await AsyncStorage.getItem(MEMOS_STORAGE_KEY);
        return memos ? JSON.parse(memos) : [];
    } catch (error) {
        console.error('Error getting memos from localStorage:', error);
        return [];
    }
};

export const saveLocalMemo = async (memo: Omit<LocalMemo, 'id' | 'createdAt'>): Promise<LocalMemo> => {
    try {
        const memos = await getLocalMemos();
        const newMemo: LocalMemo = {
            ...memo,
            id: Date.now().toString(), // Generate a unique ID
            createdAt: new Date().toISOString(),
        };
        memos.push(newMemo);
        await AsyncStorage.setItem(MEMOS_STORAGE_KEY, JSON.stringify(memos));
        return newMemo;
    } catch (error) {
        console.error('Error saving memo to localStorage:', error);
        throw error;
    }
};

export const updateLocalMemo = async (memoId: string, updates: Partial<LocalMemo>): Promise<LocalMemo> => {
    try {
        const memos = await getLocalMemos();
        const index = memos.findIndex(memo => memo.id === memoId);
        if (index === -1) {
            throw new Error('Memo not found');
        }
        memos[index] = { ...memos[index], ...updates };
        await AsyncStorage.setItem(MEMOS_STORAGE_KEY, JSON.stringify(memos));
        return memos[index];
    } catch (error) {
        console.error('Error updating memo in localStorage:', error);
        throw error;
    }
};

export const getLocalMemo = async (memoId: string): Promise<LocalMemo | null> => {
    try {
        const memos = await getLocalMemos();
        return memos.find(memo => memo.id === memoId) || null;
    } catch (error) {
        console.error('Error getting memo from localStorage:', error);
        return null;
    }
};

export const deleteLocalMemo = async (memoId: string): Promise<void> => {
    try {
        const memos = await getLocalMemos();
        const filteredMemos = memos.filter(memo => memo.id !== memoId);
        await AsyncStorage.setItem(MEMOS_STORAGE_KEY, JSON.stringify(filteredMemos));
    } catch (error) {
        console.error('Error deleting memo from localStorage:', error);
        throw error;
    }
};

export const toggleLocalMemoBookmark = async (memoId: string): Promise<LocalMemo> => {
    try {
        const memos = await getLocalMemos();
        const index = memos.findIndex(memo => memo.id === memoId);
        if (index === -1) {
            throw new Error('Memo not found');
        }
        memos[index].bookmark = !memos[index].bookmark;
        await AsyncStorage.setItem(MEMOS_STORAGE_KEY, JSON.stringify(memos));
        return memos[index];
    } catch (error) {
        console.error('Error toggling memo bookmark in localStorage:', error);
        throw error;
    }
}; 