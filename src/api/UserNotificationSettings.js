import axiosClient from '../../AxiosClient';


export const updateUserNotificationSetting = async (settingId, value) => {
  const response = await axiosClient.put(`user/notification/${settingId}`, { value });
  return response.data;
};
