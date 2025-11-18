import axiosClient from '../../AxiosClient';

export const getAreaApi = async () => {
  const response = await axiosClient.get('store/areas');
  return response.data;
};