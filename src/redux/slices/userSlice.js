import AsyncStorage from '@react-native-async-storage/async-storage';
import {createAsyncThunk, createSlice} from '@reduxjs/toolkit';
import { NativeModules } from 'react-native';

const { NativeStorageBridge } = NativeModules;

const initialState = {
  user: null,
  token: null,
};

// Helper to get expiration date (1 days from now)
const getExpirationDate = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString();
};

// Validate token data structure
const isValidTokenData = (data) => {
  return data && 
         typeof data === 'object' && 
         typeof data.token === 'string' && 
         typeof data.expiresAt === 'string' &&
         !isNaN(new Date(data.expiresAt).getTime());
};

export const storeToken = async token => {
  try {
    if (!token || typeof token !== 'string') {
      console.error('Invalid token provided to storeToken');
      return;
    }

    const tokenData = {
      token,
      expiresAt: getExpirationDate(),
    };
    
    const jsonString = JSON.stringify(tokenData);
    await AsyncStorage.setItem('token', jsonString);
  } catch (err) {
    console.error('Error storing token:', err);
    // Clear any potentially corrupted data
    await AsyncStorage.removeItem('token');
  }
};

// Retrieve and validate the token from local storage
export const getToken = async () => {
  try {
    const tokenData = await AsyncStorage.getItem('token');
    if (!tokenData) {
      return null;
    }

    let parsedData;
    try {
      parsedData = JSON.parse(tokenData);
    } catch (parseError) {
      console.error('Error parsing token data:', parseError);
      // Clear corrupted data
      await AsyncStorage.removeItem('token');
      return null;
    }

    if (!isValidTokenData(parsedData)) {
      console.error('Invalid token data structure');
      await AsyncStorage.removeItem('token');
      return null;
    }

    const { token, expiresAt } = parsedData;
    const now = new Date();
    const expirationDate = new Date(expiresAt);
    
    if (now < expirationDate) {
      return token;
    } else {
      // Token expired, remove it
      await removeToken();
      return null;
    }
  } catch (err) {
    console.error('Error getting token:', err);
    // Clear any potentially corrupted data
    await AsyncStorage.removeItem('token');
    return null;
  }
};

// Check if user has a valid session
export const hasValidSession = async () => {
  const token = await getToken();
  return token !== null;
};

// Remove the token from local storage
export const removeToken = async () => {
  try {
    await AsyncStorage.removeItem('token');
  } catch (err) {
    console.error('Error removing token:', err);
  }
};

export const UserSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUser: (state, action) => {
      state.user = action.payload;
      
      // Store user ID in UserDefaults for iOS native code access
      if (action.payload && action.payload._id) {
        try {
          NativeStorageBridge.saveToUserDefaults('current_user_id', action.payload._id);
        } catch (error) {
          console.error('Error storing user ID in UserDefaults:', error);
        }
      }
    },
  },
});

export const {setUser} = UserSlice.actions;

export default UserSlice.reducer;
