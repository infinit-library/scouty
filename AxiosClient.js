import axios from 'axios';
import {HOSTNAME} from './config';
import {getToken} from './src/redux/slices/userSlice';
import {Buffer} from 'buffer';

const axiosClient = axios.create({
  baseURL: HOSTNAME,
  timeout: 15000, // 15秒のタイムアウトを設定
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor to pass the token with each request
axiosClient.interceptors.request.use(async config => {
  try {
    const token = await getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // ログAPIリクエスト詳細
    console.log(`🌐 [API Request] ${config.method?.toUpperCase()} ${config.url}`, {
      timeout: config.timeout,
      timestamp: new Date().toISOString()
    });
    
    return config;
  } catch (error) {
    console.error('Error in request interceptor:', error);
    return config;
  }
});

// Add a response interceptor to handle errors
axiosClient.interceptors.response.use(
  response => {
    // ログAPIレスポンス成功
    console.log(`✅ [API Response] ${response.config.method?.toUpperCase()} ${response.config.url}`, {
      status: response.status,
      timestamp: new Date().toISOString()
    });
    return response;
  },
  error => {
    // 詳細なエラーログ
    const errorDetails = {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      config: {
        url: error.config?.url,
        method: error.config?.method,
        timeout: error.config?.timeout,
      },
      isTimeout: error.code === 'ECONNABORTED',
      timestamp: new Date().toISOString()
    };
    
    console.error('❌ [API Error]:', errorDetails);
    
    // タイムアウトエラーの場合、特別な処理
    if (error.code === 'ECONNABORTED') {
      console.error('🕒 [API Timeout] Request timed out after', error.config?.timeout, 'ms');
    }
    
    return Promise.reject(error);
  }
);

export default axiosClient;

export const uploadToS3 = async (uploadUrl, imageBase64, contentType) => {
  const buffer = Buffer.from(imageBase64, 'base64');
  try {
    const config = {
      method: 'put',
      maxBodyLength: Infinity,
      url: uploadUrl,
      headers: {
        'Content-Type': contentType,
      },
      data: buffer,
      maxRedirects: 5,
      validateStatus: function (status) {
        return status >= 200 && status < 400;
      }
    };

    // Use axios directly instead of axiosClient to avoid Authorization header
    const response = await axios.request(config);
    return response;
  } catch (error) {
    console.error('Error uploading to S3:', error);
    throw error;
  }
};
