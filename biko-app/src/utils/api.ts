import axios, { InternalAxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Standard base URL. iOS Simulator connects to localhost, Android Simulator connects to 10.0.2.2.
export const BASE_URL = Platform.OS === 'android' 
  ? 'http://10.0.2.2:5001/api' 
  : 'http://localhost:5001/api';

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to automatically add Authorization token
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      const token = await AsyncStorage.getItem('biko_token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error fetching token from AsyncStorage:', error);
    }
    return config;
  },
  (error: any) => {
    return Promise.reject(error);
  }
);

// Helper methods
export const setAuthToken = async (token: string | null) => {
  try {
    if (token) {
      await AsyncStorage.setItem('biko_token', token);
    } else {
      await AsyncStorage.removeItem('biko_token');
    }
  } catch (error) {
    console.error('Error saving/removing token in AsyncStorage:', error);
  }
};

export const getAuthToken = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem('biko_token');
  } catch (error) {
    console.error('Error retrieving token from AsyncStorage:', error);
    return null;
  }
};
