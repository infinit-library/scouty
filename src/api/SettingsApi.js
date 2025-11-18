import axiosClient from '../../AxiosClient';

export const getSettingsApi = async () => {
  const response = await axiosClient.get('setting');
  return response.data;
};
