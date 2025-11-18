// グループチャット用の型定義

export interface GroupMember {
  user: {
    _id: string;
    firstName: string;
    lastName: string;
    displayName?: string;
    profilePicture?: string;
  };
  role: 'admin' | 'member';
  joinedAt: string;
}

export interface GroupChatInfo {
  _id: string;
  name: string;
  description?: string;
  avatar?: string;
  image?: string; // UI表示用のプロパティ
  memberCount: number;
  members: GroupMember[];
  createdBy: string;
  settings: {
    autoAdd: boolean;
    memberCanInvite: boolean;
  };
  lastMessage?: ExtendedMessage; // 最後のメッセージ
  unreadCount?: number; // 未読数
  isGroupChat?: boolean; // 統合チャット表示用のフラグ
  createdAt: string;
  updatedAt: string;
}

// 既存のMessage型を拡張
export interface ExtendedMessage {
  _id: string;
  content: string;
  sender: {
    _id: string;
    firstName?: string;
    lastName?: string;
    displayName?: string;
    profilePicture?: string;
  };
  createdAt: string;
  readBy: string[];
  fileType?: string;
  fileName?: string;
  replyTo?: string | ExtendedMessage;
  messageType?: 'text' | 'image' | 'call' | 'system';
  callData?: {
    callType: 'outgoing' | 'incoming';
    duration: number;
    status: 'completed' | 'missed' | 'cancelled';
    channelName?: string;
  };
  // グループチャット用追加フィールド
  groupChat?: string;
  mentions?: string[];
  systemMessageType?: 'group_created' | 'member_joined' | 'member_left';
  // リアクション機能
  reactions?: Array<{
    user: {
      _id: string;
      firstName?: string;
      lastName?: string;
      displayName?: string;
      profilePicture?: string;
    };
    emoji: string;
    createdAt: string;
  }>;
}

// 統一チャット型
export interface UnifiedChatData {
  _id: string;
  chatType: 'individual' | 'group';
  name: string;
  lastMessage?: ExtendedMessage;
  unReadMessageCount: number;
  updatedAt: string;
  createdAt: string;
  
  // 個人チャット用
  users?: Array<{
    _id: string;
    firstName: string;
    lastName: string;
    displayName?: string;
    profilePicture?: string;
    role?: string;
  }>;
  
  // グループチャット用
  memberCount?: number;
  avatar?: string;
  members?: GroupMember[];
  description?: string;
}

// チャット画面のprops型
export interface UnifiedChatProps {
  chatType: 'individual' | 'group';
  chatId: string;
  
  // 個人チャット用
  receiverId?: string;
  receiverName?: string;
  receiverImage?: string;
  device_id?: string;
  lastSeen?: string;
  
  // グループチャット用
  groupInfo?: GroupChatInfo;
}

// ヘッダー用の拡張props型
export interface ExtendedChatHeaderProps {
  name: string;
  chatType: 'individual' | 'group';
  
  // 個人チャット用
  photo?: string;
  lastSeen?: string;
  receiverId?: string;
  device_id?: string;
  
  // グループチャット用
  memberCount?: number;
  groupAvatar?: string;
  onGroupInfoPress?: () => void;
}

// API レスポンス用の型
export interface CreateGroupChatData {
  name: string;
  description?: string;
  memberIds: string[];
}

export interface GroupChatApiResponse {
  _id: string;
  name: string;
  description?: string;
  avatar?: string;
  members: Array<{
    user: string | {
      _id: string;
      firstName: string;
      lastName: string;
      displayName?: string;
      profilePicture?: string;
    };
    role: 'admin' | 'member';
    joinedAt: Date | string;
  }>;
  createdBy: string;
  chat: string;
  maxMembers: number;
  settings: {
    autoAdd: boolean;
    memberCanInvite: boolean;
  };
  lastMessage?: any;
  createdAt: Date | string;
  updatedAt: Date | string;
} 