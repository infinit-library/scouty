import { NativeModules } from 'react-native';
const { CallSocketManagerBridge } = NativeModules;
import AsyncStorage from '@react-native-async-storage/async-storage';

async function setupCallSocket() {
  const token = await AsyncStorage.getItem('@token');
  if (token) {
    CallSocketManagerBridge.connectWithToken(token);
  }
}

// Call this on app start or after login
setupCallSocket();