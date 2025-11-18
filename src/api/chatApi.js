import axiosClient from '../../AxiosClient';

export const GetAllContactsApi = async (roleFilter, search) => {
  const response = await axiosClient.get(
    `chat/get-users?roleFilter=${roleFilter}&search=${search}`,
  );
  return response.data;
};

export const StartChatApi = async data => {
  const response = await axiosClient.post(`chat/`, data);
  return response.data;
};

export const BulkStartChatsApi = async data => {
  const response = await axiosClient.post(`chat/bulk-start`, data);
  return response.data;
};

export const GetBatchLastMessagesApi = async (chatIds) => {
  try {
    const response = await axiosClient.post('chat/batch-last-messages', {
      chatIds: chatIds
    });
    return response.data;
  } catch (error) {
    console.log('GetBatchLastMessagesApi Error:', error.response?.data || error.message);
    throw error;
  }
};

export const GetAllMessagesApi = async (chatId, page = 1, limit = 50) => {
  const response = await axiosClient.get(`chat/${chatId}/messages?page=${page}&limit=${limit}`);
  return response.data;
};

export const GetAllChatsApi = async (roleFilter, search) => {
  const response = await axiosClient.get(
    `chat?search=${search}&roleFilter=${roleFilter}`,
  );
  return response.data;
};

export const DeleteMessageApi = async (messageId) => {
  const response = await axiosClient.delete(
    `chat/message/${messageId}`,
  );
  return response.data;
};

export const DeleteChatApi = async (chatId) => {
  const response = await axiosClient.delete(
    `chat/${chatId}`,
  );
  return response.data;
};

export const MarkMessagesAsReadApi = async (chatId) => {
  const response = await axiosClient.post(
    `chat/${chatId}/read`,
  );
  return response.data;
};

// グループチャット用API関数
export const GetAllGroupChatsApi = async (search = '') => {
  try {
    const response = await axiosClient.get(
      `chat/group-chats?search=${search}`,
    );
    return response.data;
  } catch (error) {
    console.log('GetAllGroupChatsApi Error:', error.response?.data || error.message);
    throw error;
  }
};

export const GetGroupChatDetailsApi = async (groupChatId) => {
  try {
    const response = await axiosClient.get(
      `chat/group-chats/${groupChatId}`,
    );
    return response.data;
  } catch (error) {
    console.log('GetGroupChatDetailsApi Error:', error.response?.data || error.message);
    throw error;
  }
};

export const GetGroupMessagesApi = async (groupChatId, page = 1, limit = 50) => {
  try {
    const response = await axiosClient.get(
      `chat/${groupChatId}/messages?page=${page}&limit=${limit}`,
    );
    return response.data;
  } catch (error) {
    console.log('GetGroupMessagesApi Error:', error.response?.data || error.message);
    throw error;
  }
};

export const SendGroupMessageApi = async (groupChatId, data) => {
  try {
    const response = await axiosClient.post(
      `chat/send-message`,
      {
        ...data,
        chatId: groupChatId,
      }
    );
    return response.data;
  } catch (error) {
    console.log('SendGroupMessageApi Error:', error.response?.data || error.message);
    throw error;
  }
};

export const CreateGroupChatApi = async (data) => {
  try {
    const response = await axiosClient.post(
      'chat/group-chats',
      data
    );
    return response.data;
  } catch (error) {
    console.log('CreateGroupChatApi Error:', error.response?.data || error.message);
    throw error;
  }
};

export const AddGroupMembersApi = async (groupChatId, memberIds) => {
  try {
    const response = await axiosClient.post(
      `chat/group-chats/${groupChatId}/members`,
      { memberIds }
    );
    return response.data;
  } catch (error) {
    console.log('AddGroupMembersApi Error:', error.response?.data || error.message);
    throw error;
  }
};

export const RemoveGroupMemberApi = async (groupChatId, userId) => {
  try {
    const response = await axiosClient.delete(
      `chat/group-chats/${groupChatId}/members/${userId}`,
    );
    return response.data;
  } catch (error) {
    console.log('RemoveGroupMemberApi Error:', error.response?.data || error.message);
    throw error;
  }
};

export const UpdateGroupChatApi = async (groupChatId, data) => {
  try {
    const response = await axiosClient.put(
      `chat/group-chats/${groupChatId}`,
      data
    );
    return response.data;
  } catch (error) {
    console.log('UpdateGroupChatApi Error:', error.response?.data || error.message);
    throw error;
  }
};

export const LeaveGroupChatApi = async (groupChatId) => {
  try {
    const response = await axiosClient.post(
      `chat/group-chats/${groupChatId}/leave`,
    );
    return response.data;
  } catch (error) {
    console.log('LeaveGroupChatApi Error:', error.response?.data || error.message);
    throw error;
  }
};

export const DeleteGroupChatApi = async (groupChatId) => {
  try {
    const response = await axiosClient.delete(
      `chat/group-chats/${groupChatId}`,
    );
    return response.data;
  } catch (error) {
    console.log('DeleteGroupChatApi Error:', error.response?.data || error.message);
    throw error;
  }
};

// グループメッセージ既読処理API
export const MarkGroupMessagesAsReadApi = async (groupChatId) => {
  try {
    const response = await axiosClient.post(
      `chat/group-chats/${groupChatId}/mark-read`,
    );
    return response.data;
  } catch (error) {
    console.log('MarkGroupMessagesAsReadApi Error:', error.response?.data || error.message);
    throw error;
  }
};

// グループメッセージの既読状況取得API
export const GetGroupMessageReadStatusApi = async (groupChatId, messageId) => {
  try {
    const response = await axiosClient.get(
      `chat/group-chats/${groupChatId}/messages/${messageId}/read-status`,
    );
    return response.data;
  } catch (error) {
    console.log('GetGroupMessageReadStatusApi Error:', error.response?.data || error.message);
    throw error;
  }
};

// 統合チャット取得API（個人チャット + グループチャットを一度に取得）
export const GetUnifiedChatsApi = async (chatType, search = '', roleFilter = '') => {
  try {
    const response = await axiosClient.get(
      `chat/unified?chatType=${chatType}&search=${search}&roleFilter=${roleFilter}`,
    );
    return response.data;
  } catch (error) {
    console.log('GetUnifiedChatsApi Error:', error.response?.data || error.message);
    throw error;
  }
};

// ============= リアクション機能API =============

export const AddReactionApi = async (messageId, emoji) => {
  try {
    const response = await axiosClient.post(
      `chat/messages/${messageId}/reactions`,
      { emoji }
    );
    return response.data;
  } catch (error) {
    console.log('AddReactionApi Error:', error.response?.data || error.message);
    throw error;
  }
};

export const RemoveReactionApi = async (messageId) => {
  try {
    const response = await axiosClient.delete(
      `chat/messages/${messageId}/reactions`
    );
    return response.data;
  } catch (error) {
    console.log('RemoveReactionApi Error:', error.response?.data || error.message);
    throw error;
  }
};



