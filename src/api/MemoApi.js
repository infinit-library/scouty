import axiosClient from '../../AxiosClient';

export const getAllMemosApi = async (bookmark, search) => {
  const response = await axiosClient.get(
    `memo/?bookmark=${bookmark}&search=${search}`,
  );
  return response.data;
};

export const GetSingleMemoApi = async memoId => {
  const response = await axiosClient.get(`memo/${memoId}/`);
  return response.data;
};

export const BookmarkMemoApi = async memoId => {
  const response = await axiosClient.post(`memo/${memoId}/bookmark/`);
  return response.data;
};

export const AddMemoApi = async data => {
  const response = await axiosClient.post(`memo/`, data);
  return response.data;
};

export const UpdateMemoApi = async (memoId, data) => {
  const response = await axiosClient.put(`memo/${memoId}/`, data);
  return response.data;
};

export const DeleteMemoApi = async memoId => {
  const response = await axiosClient.delete(`memo/${memoId}/`);
  return response.data;
};
