import axiosClient from '../../AxiosClient';

export const clockInApi = async data => {
  const response = await axiosClient.post('attendance/clock-in', data);
  return response.data;
};

export const clockOutApi = async data => {
  const response = await axiosClient.post('attendance/clock-out', data);
  return response.data;
};

export const getTodayAttendanceApi = async data => {
  const response = await axiosClient.get('attendance/today', data);
  return response.data;
};

export const updateAttendanceApi = async (id, data) => {
  const response = await axiosClient.put(`attendance/edit/${id}`, data);
  return response.data;
};

export const getallrecordsApi = async data => {
  const response = await axiosClient.get(`attendance/all?month=${data}`, data);
  return response.data;
};
export const deleteAttendanceApi = async id => {
  const response = await axiosClient.delete(`attendance/${id}`);
  console.log("response", response)
  return response.data;
};




