import axiosClient from '../../AxiosClient';

export const createGradeApi = async (data) => {
    console.log("data", data);
    const response = await axiosClient.post('grade', data);
    return response.data;
};

export const getGradesApi = async () => {
    const response = await axiosClient.get('grade/my-grades');
    return response.data;
}; 

export const updateGradeApi = async (id, data) => {
    const response = await axiosClient.put(`grade/${id}`, data);
    return response.data;
};