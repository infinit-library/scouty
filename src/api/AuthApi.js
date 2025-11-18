import axiosClient, {uploadToS3} from '../../AxiosClient';

export const getPresignedUrlApi = async data => {
  const response = await axiosClient.get('auth/upload-url', {params: data});
  return response.data;
};

export const uploadImageToS3 = async (fileName, fileType, imageBase64) => {
  try {
    const presignedUrl = await getPresignedUrlApi({fileName, fileType});

    await uploadToS3(presignedUrl.uploadURL, imageBase64, fileType);

    return presignedUrl.key;
  } catch (error) {
    console.error('Error uploading image:', error);
    throw error;
  }
};

export const RegisterApi = async data => {
  const response = await axiosClient.post('auth/register', data);
  return response.data;
};

export const RegisterStoreApi = async data => {
  const response = await axiosClient.post('auth/register-store', data);
  return response.data;
};

export const LoginApi = async data => {
  console.log(data);
  const response = await axiosClient.post('auth/login-otp', data);
  return response.data;
};

export const VerifyOtpApi = async data => {
  const response = await axiosClient.post('auth/verify-otp', data);
  return response.data;
};
export const updateDeviceIdApi = async data => {
  const response = await axiosClient.put('auth/update-device-id', data);
  return response.data;
};

export const updateVoipTokenApi = async data => {
  const response = await axiosClient.put('auth/update-voip-token', data);
  return response.data;
};