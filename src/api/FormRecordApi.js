import axiosClient from '../../AxiosClient';

export const createFormRecordApi = async (data) => {
    const response = await axiosClient.post('formRecord', data);
    return response.data;
};

export const getFormRecordsApi = async () => {
    const response = await axiosClient.get('formRecord');
    return response.data;
}; 

export const getFormRecordByIdApi = async (id) => {
    const response = await axiosClient.get(`formRecord/${id}`);
    return response.data;
};

export const updateFormRecordApi = async (id, data) => {
    const response = await axiosClient.put(`formRecord/${id}`, data);
    return response.data;
};

export const deleteFormRecordApi = async (id) => {
    const response = await axiosClient.delete(`formRecord/${id}`);
    return response.data;
};