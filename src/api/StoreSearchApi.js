import axiosClient, {uploadToS3} from '../../AxiosClient';

export const getIndustryListApi = async () => {
  const response = await axiosClient.get('store/industries/');
  return response.data;
};

export const getHashtagListApi = async () => {
  const response = await axiosClient.get('store/hashtags/');
  return response.data;
};

export const getConditionListApi = async data => {
  const response = await axiosClient.post('store', data);
  return response.data;
};

export const getMapListApi = async () => {
  const response = await axiosClient.get('store/map/');
  return response.data;
};

export const getKeywordListApi = async data => {
  const response = await axiosClient.post('store/search/', data);
  return response.data;
};
export const getKeywordApi = async data => {
  const response = await axiosClient.post('store/key-search', data);
  return response.data;
};

export const getBookmarkListApi = async data => {
  const response = await axiosClient.get('store/bookmark/', data);
  return response.data;
};

export const getHistoryListApi = async () => {
  const response = await axiosClient.get('store/history/');
  return response.data;
};

export const addHistoryApi = async data => {
  const response = await axiosClient.post('store/history/', data);
  return response.data;
};

export const deleteHistoryApi = async id => {
  const response = await axiosClient.delete(`store/history`);
  return response.data;
};

export const addKeywordHistoryApi = async data => {
  const response = await axiosClient.post('store/keyword-history/', data);
  return response.data;
};

export const getKeywordHistoryApi = async (limit = 10) => {
  const response = await axiosClient.get(`store/keyword-history?limit=${limit}`);
  return response.data;
};

export const deleteKeywordHistoryApi = async () => {
  const response = await axiosClient.delete('store/keyword-history');
  return response.data;
};

export const getSingleStoreApi = async id => {
  const response = await axiosClient.get(`store/${id}/`);
  return response.data;
};

export const bookmarkStoreApi = async data => {
  const response = await axiosClient.post(`store/bookmark/`, data);
  return response.data;
};

export const unBookmarkStoreApi = async id => {
  const response = await axiosClient.delete(`store/bookmark/${id}/`);
  return response.data;
};

export const getPresignedUrlApi = async data => {
  const response = await axiosClient.get('store/presigned-url', {params: data});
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

export const addStoreBulletinApi = async (id, data) => {
  const response = await axiosClient.post(`store/bulletin/${id}/`, data);
  return response.data;
};

export const getStoreBulletinApi = async id => {
  const response = await axiosClient.get(`store/bulletin/${id}/`);
  return response.data;
};

export const getSingleStoreBulletinApi = async (storeid, id) => {
  const response = await axiosClient.get(`store/bulletin/${storeid}/${id}/`);
  return response.data;
};

export const editStoreBulletinApi = async (storeid, id, data) => {
  const response = await axiosClient.put(
    `store/bulletin/${storeid}/${id}/`,
    data,
  );
  return response.data;
};

export const deleteStoreBulletinApi = async (storeid, id) => {
  const response = await axiosClient.delete(`store/bulletin/${storeid}/${id}/`);
  return response.data;
};

export const EditStoreRequestApi = async (id, data) => {
  const response = await axiosClient.post(`store/change-request/${id}/`, data);
  return response.data;
};


export const getUserByStoreIdApi = async (id) => {
  const response = await axiosClient.get(`auth/store/${id}/users`);
  return response.data;
};