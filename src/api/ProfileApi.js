import axiosClient from '../../AxiosClient';

export const GetUserApi = async () => {
  const response = await axiosClient.get('profile/');
  return response.data;
};

export const SearchUsersByNameApi = async (name) => {
  const response = await axiosClient.get(`admin/users/search?name=${name}`);
  return response.data;
};

export const UpdateProfileApi = async (data) => {
  const response = await axiosClient.put('profile/', data);
  return response.data;
};
