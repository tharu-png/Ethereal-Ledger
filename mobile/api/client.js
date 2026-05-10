import axios from 'axios';
import Constants from 'expo-constants';

// Try multiple possible backend URLs
const POSSIBLE_URLS = [
  'http://172.20.10.7:3000',  // Your computer's IP from app.json
  'http://192.168.1.100:3000',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  Constants.expoConfig?.extra?.apiUrl,
].filter(Boolean);

const API_URL = POSSIBLE_URLS[0] || 'http://172.20.10.7:3000';
console.log('Using API URL:', API_URL);

const client = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

client.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.code === 'ECONNABORTED') {
      console.error('API Timeout - Is backend running?');
    } else if (error.message?.includes('Network Error')) {
      console.error('Network Error - Check IP address and WiFi');
    } else {
      console.error('API Error:', error.message);
    }
    throw error;
  }
);

export default client;
