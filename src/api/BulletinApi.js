import axiosClient from '../../AxiosClient';

export const getAllBulletinsApi = async (type, search) => {
  const response = await axiosClient.get(
    `bulletins/?type=${type}&search=${search}`,
  );
  return response.data;
};

export const LikeBulletinApi = async bulletinId => {
  const response = await axiosClient.post(`bulletins/${bulletinId}/like/`);
  return response.data;
};

export const GetSingleBulletinApi = async (bulletinId, commentSearch = '') => {
  const url = commentSearch 
    ? `bulletins/${bulletinId}/?commentSearch=${commentSearch}`
    : `bulletins/${bulletinId}/`;
  const response = await axiosClient.get(url);
  return response.data;
};

export const EditBulletinApi = async (bulletinId, data) => {
  const response = await axiosClient.put(`bulletins/${bulletinId}/`, data);
  return response.data;
};

export const LikeCommentApi = async (bulletinId, commentId) => {
  const response = await axiosClient.post(
    `bulletins/${bulletinId}/comments/${commentId}/like/`,
  );
  return response.data;
};

export const AddCommentApi = async (bulletinId, data) => {
  const response = await axiosClient.post(
    `bulletins/${bulletinId}/comment/`,
    data,
  );
  return response.data;
};

export const EditCommentApi = async (bulletinId, commentId, data) => {
  const response = await axiosClient.put(
    `bulletins/${bulletinId}/comment/${commentId}/`,
    data,
  );
  return response.data;
};

export const DeleteCommentApi = async (bulletinId, commentId) => {
  const response = await axiosClient.delete(
    `bulletins/${bulletinId}/comment/${commentId}/`,
  );
  return response.data;
};

export const SearchUsersApi = async q => {
  const response = await axiosClient.get(`bulletins/search/?q=${q}`);
  return response.data;
};

export const SearchCommentsApi = async (bulletinId, query, sortBy = 'createdAt', sortOrder = 'desc') => {
  const response = await axiosClient.get(
    `bulletins/${bulletinId}/comments/search/?q=${query}&sortBy=${sortBy}&sortOrder=${sortOrder}`
  );
  return response.data;
};

export const AddBulletinApi = async data => {
  console.log(data);
  const response = await axiosClient.post('bulletins/', data);
  return response.data;
};

export const DeleteBulletinApi = async bulletinId => {
  const response = await axiosClient.delete(`bulletins/${bulletinId}/`);
  return response.data;
};

// Image upload related APIs
export const GetBulletinImagePresignedUrlApi = async (fileName, fileType) => {
  const response = await axiosClient.get(
    `bulletins/presigned-url/?fileName=${fileName}&fileType=${fileType}`
  );
  return response.data;
};

export const GetCommentImagePresignedUrlApi = async (fileName, fileType) => {
  const response = await axiosClient.get(
    `bulletins/comments/presigned-url/?fileName=${fileName}&fileType=${fileType}`
  );
  return response.data;
};

export const UploadImageToS3 = async (presignedUrl, fileUri, fileType) => {
  const response = await fetch(fileUri);
  const blob = await response.blob();
  
  const uploadResponse = await fetch(presignedUrl, {
    method: 'PUT',
    body: blob,
    headers: {
      'Content-Type': fileType,
    },
  });
  
  return uploadResponse.ok;
};
