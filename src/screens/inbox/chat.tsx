import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  TouchableOpacity,
  Modal,
  StatusBar,
  Dimensions,
  Image,
  ActivityIndicator,
  Alert,
  Clipboard,
  Pressable,
  ScrollView,
  Linking,
} from 'react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import ChatHeader from '../../components/sections/inbox/ChatHeader';
import { FULL_WIDTH } from '../../constants/gap';
import { colors } from '../../constants/colors';
import ChatSender from '../../components/sections/inbox/ChatSender';
import { useFocusEffect, useRoute, useNavigation } from '@react-navigation/native';
import { 
  GetAllMessagesApi, 
  DeleteMessageApi, 
  MarkMessagesAsReadApi,
  GetGroupMessagesApi,
  MarkGroupMessagesAsReadApi,
  GetGroupChatDetailsApi,
  GetGroupMessageReadStatusApi,
} from '../../api/chatApi';
import { useSelector } from 'react-redux';
import { io, Socket } from 'socket.io-client';
import { getToken } from '../../redux/slices/userSlice';
import { HOSTNAME, SOCKET_HOSTNAME } from '../../../config';
import { RouteProp } from '@react-navigation/native';

import { getSettingsApi } from '../../api/SettingsApi';
import AddContact from './AddContact';
import { StartChatApi, BulkStartChatsApi, SendGroupMessageApi } from '../../api/chatApi';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import RNFS from 'react-native-fs';
import { images } from '../../constants/images';
import { CameraRoll } from "@react-native-camera-roll/camera-roll";
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { useUnreadMessage } from '../../context/UnreadMessage';
import BackgroundSymbols from '../../components/sections/inbox/BackgroundSymbols';
import { getWebSocketManager, ConnectionState, WebSocketManagerEvents } from '../../utils/WebSocketManager';
import { hiddenGroupsManager } from '../../utils/hiddenGroupsStorage';
import ConnectionStatus from '../../components/common/ConnectionStatus';
import { ExtendedMessage } from '../../types/groupChat';
import { processProfileImageUrl } from '../../utils/cleanImageUrl';
import ImageViewing from 'react-native-image-viewing';

// Message型の定義を削除し、ExtendedMessage型を使用
type Message = ExtendedMessage;

interface DateSeparator {
  isDateSeparator: true;
  date: string;
  _id: string;
}

type MessageOrSeparator = ExtendedMessage | DateSeparator;

// ルートパラメータの型定義
interface ChatRouteParams {
  chatId: string;
  chatType?: 'individual' | 'group';
  
  // 個人チャット用
  receiverId?: string;
  receiverName?: string;
  receiverImage?: string;
  device_id?: string;
  lastSeen?: string;
  
  // グループチャット用
  groupInfo?: {
    name: string;
    memberCount: number;
    avatar?: string;
    members?: any[];
  };
}

// 型ガード関数を追加
function isDateSeparator(item: MessageOrSeparator): item is DateSeparator {
  return (item as DateSeparator).isDateSeparator === true;
}

type RootStackParamList = {
  chat: {
    chatId: string;
    chatType?: 'individual' | 'group';
    receiverId?: string;
    receiverName?: string;
    receiverImage?: string;
    device_id?: string;
    lastSeen?: string;
    groupInfo?: {
      name: string;
      memberCount: number;
      avatar?: string;
      members?: any[];
    };
  };
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'chat'>;

const WINDOW = Dimensions.get('window');
const MAX_CHAT_IMAGE_WIDTH = WINDOW.width * 0.65;
const MAX_CHAT_IMAGE_HEIGHT = WINDOW.height * 0.5;
const DEFAULT_CHAT_IMAGE_SIZE = Math.min(MAX_CHAT_IMAGE_WIDTH, 220);

const Chat = () => {
  const route = useRoute<RouteProp<Record<string, ChatRouteParams>, string>>();
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { 
    chatId, 
    chatType = 'individual', 
    receiverId, 
    receiverName, 
    receiverImage, 
    device_id, 
    lastSeen,
    groupInfo 
  } = (route.params || {}) as ChatRouteParams;
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [isOnline, _setIsOnline] = React.useState(false);
  const [isScreenFocused, setIsScreenFocused] = React.useState(false);
  const user = useSelector((state: any) => state.user.user);
  const [inputText, setInputText] = React.useState('');
  const socketRef = React.useRef<Socket | null>(null);
  const [connectionState, setConnectionState] = React.useState<ConnectionState>(ConnectionState.DISCONNECTED);
  
  // デバッグ用: connectionStateの変化を監視
  React.useEffect(() => {
    console.log('🔍 Chat connectionState changed:', connectionState);
  }, [connectionState]);

  React.useEffect(() => {
    imageDimensionsRef.current = imageDimensions;
  }, [imageDimensions]);
  const [reconnectAttempts, setReconnectAttempts] = React.useState(0);
  const [selectedMessage, setSelectedMessage] = React.useState<Message | null>(null);
  const [menuVisible, setMenuVisible] = React.useState(false);
  const [menuPosition, setMenuPosition] = React.useState({ x: 0, y: 0 });
  const [backgroundSymbol, setBackgroundSymbol] = React.useState<string>('');
  const [isUploading, setIsUploading] = React.useState(false);
  const [_uploadProgress, setUploadProgress] = React.useState(0);
  const [settings, setSettings] = React.useState<any>(null);
  const [replyTo, setReplyTo] = React.useState<Message | null>(null);
  const [isTransferModalVisible, setIsTransferModalVisible] = React.useState(false);
  const [isImagePreviewVisible, setIsImagePreviewVisible] = React.useState(false);
  const [selectedImage, setSelectedImage] = React.useState<string | null>(null);
  const [imageDimensions, setImageDimensions] = React.useState<Record<string, { width: number; height: number }>>({});
  const imageDimensionsRef = React.useRef(imageDimensions);
  const [isTransferring, setIsTransferring] = React.useState(false);
  const [transferProgress, setTransferProgress] = React.useState({
    current: 0,
    total: 0,
    currentContact: '',
  });
  // リアクション詳細表示用のstate
  const [reactionDetailVisible, setReactionDetailVisible] = React.useState(false);
  const [selectedReactionDetail, setSelectedReactionDetail] = React.useState<{
    emoji: string;
    users: any[];
    messageId: string;
  } | null>(null);
  const { setUnreadMessages } = useUnreadMessage();
  const [currentGroupInfo, setCurrentGroupInfo] = React.useState(groupInfo);
  const [readStatusModalVisible, setReadStatusModalVisible] = React.useState(false);
  const [readStatusData, setReadStatusData] = React.useState<any>(null);
  const [loadingReadStatus, setLoadingReadStatus] = React.useState(false);
  
  // UniqueID for this chat screen's WebSocket event listeners
  const listenerIdRef = React.useRef(`chat_${chatId}_${Date.now()}`);
  
  // WebSocket manual reconnection handler
  const handleManualReconnect = useCallback(() => {
    const wsManager = getWebSocketManager();
    wsManager.reconnect();
  }, []);
  
  // 画面フォーカス状態を監視して、遷移時の接続状態表示を制御
  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true);
      
      // 画面がフォーカスされた時（遷移時）は接続状態表示を抑制
      // 3秒後に問題がある場合のみ表示
      return () => {
        setIsScreenFocused(false);
      };
    }, [])
  );
  
  // Monitor menu visibility state
  React.useEffect(() => {
    console.log('=== Menu State Debug ===');
    console.log('menuVisible:', menuVisible);
    console.log('selectedMessage:', selectedMessage);
    console.log('menuPosition:', menuPosition);
  }, [menuVisible, selectedMessage, menuPosition]);
  
  // Monitor transfer modal state
  React.useEffect(() => {
    console.log('=== Transfer Modal State Debug ===');
    console.log('isTransferModalVisible:', isTransferModalVisible);
    console.log('selectedMessage when modal changes:', selectedMessage);
  }, [isTransferModalVisible, selectedMessage]);
  
  // デバッグ用: 転送状態の変化を監視
  useEffect(() => {
    console.log('🔍 Transfer state changed:', {
      isTransferring,
      transferProgress,
      timestamp: new Date().toISOString()
    });
  }, [isTransferring, transferProgress]);

  // Transfer Modal状態の監視（本番環境では非表示）
  useEffect(() => {
    if (__DEV__) {
      if (isTransferring) {
        console.log('🔄 Transfer progress modal visible:', {
          isTransferring: true,
          progress: transferProgress,
          timestamp: new Date().toISOString()
        });
      } else {
        console.log('✅ Transfer progress modal hidden:', {
          isTransferring: false,
          timestamp: new Date().toISOString()
        });
      }
    }
  }, [isTransferring, transferProgress]);
  
  console.log("user",user)
  const fetchMessages = useCallback(async () => {
    try {
      const res = chatType === 'group' 
        ? await GetGroupMessagesApi(chatId)
        : await GetAllMessagesApi(chatId);
      
      // グループチャットの場合はグループ詳細情報も取得
      if (chatType === 'group') {
        try {
          const groupRes = await GetGroupChatDetailsApi(chatId);
          if (groupRes?.success && groupRes?.data) {
            const updatedGroupInfo = {
              ...currentGroupInfo,
              name: groupRes.data.name,
              memberCount: groupRes.data.users?.length || 0,
              avatar: groupRes.data.avatar,
              members: groupRes.data.users
            };
            setCurrentGroupInfo(updatedGroupInfo);
          }
        } catch (groupError) {
          console.error('Error fetching group details:', groupError);
        }
      }
      
      // 既読処理をチャットタイプに応じて実行
      if (chatType === 'individual') {
        MarkMessagesAsReadApi(chatId);
      } else if (chatType === 'group') {
        MarkGroupMessagesAsReadApi(chatId);
      }
      
      setBackgroundSymbol(user?.symbols);
      const settings = await getSettingsApi();
      setSettings(settings?.data?.chatMessageHardDeleteHours);
      setMessages(res.data);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  }, [chatId, chatType, user?.symbols, currentGroupInfo]);

  const REFETCH_THRESHOLD = 30000; // 30秒
  const lastFetchTimeRef = useRef(0);

  useFocusEffect(
    React.useCallback(() => {
      setIsScreenFocused(true);
      
      // 最後のフェッチから30秒以上経過した場合のみ再フェッチ
      const now = Date.now();
      const shouldRefetch = now - lastFetchTimeRef.current > REFETCH_THRESHOLD;
      
      if (shouldRefetch) {
        fetchMessages();
        lastFetchTimeRef.current = now;
      }
      
      return () => {
        setIsScreenFocused(false);
      };
    }, [fetchMessages]),
  );
  // Socket setup function - moved outside useEffect for reusability
  const setupSocket = useCallback(async () => {
    try {
      const token = await getToken();
      if (!token) {
        console.error('No auth token available');
        return;
      }

      const wsManager = getWebSocketManager();
      const listenerId = listenerIdRef.current;

      // Remove existing event listeners for this chat
      wsManager.removeEventListeners(listenerId);

      // Update WebSocket configuration
      wsManager.updateConfig(SOCKET_HOSTNAME, token);

      // Create WebSocketManager event handlers
      const webSocketEvents: WebSocketManagerEvents = {
        onStateChange: (state: ConnectionState) => {
          setConnectionState(state);
        },
        
        onConnect: (socket: Socket) => {
          console.log('✅ WebSocket connected successfully');
          socketRef.current = socket;
          setReconnectAttempts(0);
          
          // Join chat room
          if (chatId) {
            if (chatType === 'group') {
              socket.emit('joinGroupChat', chatId);
            } else {
              socket.emit('joinConversation', chatId);
            }
          }

          // Set up message handlers
          socket.on('messageReceived', async (message: Message) => {
            console.log('📨 messageReceived event:', {
              messageId: message._id,
              content: message.content,
              sender: message.sender._id,
              currentChatId: chatId
            });
            
            if (isScreenFocused) {
              await MarkMessagesAsReadApi(chatId);
            }
            setUnreadMessages((prev: Message[]) => [...prev, message]);
            setMessages(prevMessages => {
              // Check if message already exists to prevent duplicates (but only by exact ID)
              const messageExists = prevMessages.some(msg => msg._id === message._id);
              if (messageExists) {
                console.log('🔄 Duplicate message detected, skipping:', message._id);
                return prevMessages;
              }
              
              // Check if this is a message from the current user that might replace a temporary message
              const tempMessageIndex = prevMessages.findIndex(msg => 
                msg._id.toString().length === 13 && // tempId format (timestamp)
                msg.content === message.content &&
                msg.sender._id === message.sender._id &&
                Math.abs(new Date(msg.createdAt).getTime() - new Date(message.createdAt).getTime()) < 5000 // 5 second tolerance
              );
              
              if (tempMessageIndex !== -1) {
                console.log('🔄 Replacing temporary message with actual message:', {
                  tempId: prevMessages[tempMessageIndex]._id,
                  actualId: message._id
                });
                // Replace temporary message with actual message
                const updatedMessages = [...prevMessages];
                updatedMessages[tempMessageIndex] = message;
                return updatedMessages;
              }
              
              console.log('➕ Adding new message to chat:', message._id);
              // Only mark messages as read if screen is focused
              const updatedPrevMessages = prevMessages.map(msg => ({
                ...msg,
                readBy: isScreenFocused && !msg.readBy.includes(user._id) 
                  ? [...msg.readBy, user._id] 
                  : msg.readBy
              }));
              return [message, ...updatedPrevMessages];
            });
          });

          // リアクション関連のイベントリスナーを追加
          socket.on('reactionAdded', (data: any) => {
            console.log('📨 reactionAdded event:', data);
            const { messageId, message: updatedMessage } = data;
            
            if (updatedMessage) {
              setMessages(prevMessages =>
                prevMessages.map(msg =>
                  msg._id === messageId ? updatedMessage : msg
                )
              );
            }
          });

          socket.on('reactionRemoved', (data: any) => {
            console.log('📨 reactionRemoved event:', data);
            const { messageId, message: updatedMessage } = data;
            
            if (updatedMessage) {
              setMessages(prevMessages =>
                prevMessages.map(msg =>
                  msg._id === messageId ? updatedMessage : msg
                )
              );
            }
          });
        },
        
        onDisconnect: (reason: string) => {
          console.log('🔌 WebSocket disconnected:', reason);
          socketRef.current = null;
        },
        
        onError: (error: Error) => {
          console.error('❌ WebSocket error:', error);
          setReconnectAttempts(wsManager.getReconnectAttempts());
        }
      };

      // Add event listeners to WebSocketManager
      wsManager.addEventListeners(listenerId, webSocketEvents);

      // 現在の接続状態を取得して初期化
      const currentState = wsManager.getState();
      const currentSocket = wsManager.getSocket();
      console.log('🔍 Current WebSocket state:', currentState, 'Socket connected:', !!currentSocket?.connected);
      
      // 既に接続済みの場合は状態を更新
      if (currentSocket?.connected && currentState === ConnectionState.CONNECTED) {
        console.log('✅ WebSocket already connected, updating UI state');
        setConnectionState(currentState);
        socketRef.current = currentSocket;
        setReconnectAttempts(0);
        
        // Join chat room for existing connection
        if (chatId) {
          if (chatType === 'group') {
            currentSocket.emit('joinGroupChat', chatId);
          } else {
            currentSocket.emit('joinConversation', chatId);
          }
        }
      } else {
        // Connect to WebSocket
        await wsManager.connect();
      }

      return () => {
        // Remove event listeners when component unmounts
        wsManager.removeEventListeners(listenerId);
        socketRef.current = null;
      };
    } catch (error) {
      console.error('Error setting up socket:', error);
    }
  }, [chatId, chatType, isScreenFocused, user._id, setUnreadMessages]);

  useEffect(() => {
    const cleanup = setupSocket();
    
    return () => {
      // Cleanup will be called when component unmounts or dependencies change
      cleanup?.then?.(cleanupFn => cleanupFn?.());
    };
  }, [chatId, setupSocket]);

  // Cleanup on unmount
  useEffect(() => {
    const listenerId = listenerIdRef.current;
    return () => {
      const wsManager = getWebSocketManager();
      wsManager.removeEventListeners(listenerId);
    };
  }, []);

  const sendMessage = async () => {
    try {
      if (!inputText.trim()) {
        return;
      }

      const wsManager = getWebSocketManager();
      const socket = wsManager.getSocket();
      
      if (!socket || !socket.connected) {
        console.error('Socket not connected');
        Alert.alert('エラー', 'メッセージの送信に失敗しました。再接続を試みています。');
        return;
      }

      const messageContent = inputText.trim();
      const tempId = Date.now().toString();

      // Create temporary message object
      const tempMessage: Message = {
        _id: tempId,
        content: messageContent,
        sender: {
          _id: user?._id || '',
        },
        createdAt: new Date().toISOString(),
        readBy: [],
        ...(replyTo ? { replyTo: typeof replyTo === 'object' ? replyTo._id : replyTo } : {}),
      };
      console.log('📤 Sending message:', { tempId, content: messageContent, chatId, chatType });

      // Add message to local state immediately
      setMessages(prevMessages => [tempMessage, ...prevMessages]);

      // Send message through socket
      const socketEvent = chatType === 'group' ? 'sendGroupMessage' : 'sendMessage';
      const messageData = chatType === 'group' 
        ? {
            groupChatId: chatId,
            content: messageContent,
            tempId: tempId,
            ...(replyTo ? { replyTo: typeof replyTo === 'object' ? replyTo._id : replyTo } : {}),
          }
        : {
            conversationId: chatId,
            content: messageContent,
            tempId: tempId,
            ...(replyTo ? { replyTo: typeof replyTo === 'object' ? replyTo._id : replyTo } : {}),
          };
      
      socket.emit(socketEvent, messageData, (acknowledgement: any) => {
        console.log('📤 Message acknowledgement:', acknowledgement);
        if (acknowledgement?.error) {
          console.error('❌ Message send error:', acknowledgement.error);
          // Remove failed message from local state
          setMessages(prevMessages =>
            prevMessages.filter(msg => msg._id !== tempId)
          );
          Alert.alert('エラー', 'メッセージの送信に失敗しました。');
        } else if (acknowledgement?.success && acknowledgement?.message) {
          console.log('✅ Message sent successfully');
          
          // グループチャットで自分がメッセージを送信した場合、非表示を解除
          if (chatType === 'group' && chatId) {
            hiddenGroupsManager.showGroup(chatId).then(() => {
              console.log('✅ Group unhidden due to self message send:', chatId);
            }).catch((error) => {
              console.error('❌ Error unhiding group after message send:', error);
            });
          }
          
          // Replace temporary message with actual message from server
          setMessages(prevMessages =>
            prevMessages.map(msg =>
              msg._id === tempId ? acknowledgement.message : msg
            )
          );
        }
      });

      // Clear input and reply state
      setInputText('');
      setReplyTo(null);
    } catch (error) {
      console.error('❌ Error sending message:', error);
      Alert.alert('エラー', 'メッセージの送信に失敗しました。');
    }
  };

  const handleFileSelect = async (file: any) => {
    try {
      // console.log('handleFileSelect called with file:', JSON.stringify(file, null, 2));
      setIsUploading(true);
      setUploadProgress(0);

      // Check file size (5MB limit)
      const fileSize = file.fileSize || 0;
      // console.log('File size:', fileSize);
      if (fileSize > 5 * 1024 * 1024) {
        Alert.alert('エラー', 'ファイルサイズは5MB以下にしてください');
        return;
      }

      // Create form data
      const formData = new FormData();
      const imageData = {
        uri: file.uri,
        type: file.type || 'image/jpeg',
        name: file.fileName || 'image.jpg',
      };
      // console.log('Image data being sent:', imageData);
      formData.append('image', imageData);

      // Ensure we don't have double /api/ in the URL
      const uploadUrl = `${HOSTNAME}upload/image`;
      // console.log('Sending request to:', uploadUrl);

      // Upload to server
      const response = await fetch(uploadUrl, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // console.log('Response status:', response.status);
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Upload failed with response:', errorText);
        let errorMessage = 'ファイルのアップロードに失敗しました';
        try {
          const errorJson = JSON.parse(errorText);
          if (errorJson.error && errorJson.error.includes('bucket')) {
            errorMessage = 'サーバーの設定エラーが発生しました。管理者にお問い合わせください。';
          }
        } catch (e) {
          // If error text is not JSON, use the default message
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      // console.log('Upload response:', data);
      const fileUrl = data.url;

      // Create a new message object
      const newMessage: Message = {
        _id: Date.now().toString(), // Temporary ID
        content: fileUrl,
        sender: {
          _id: user?._id || '',
        },
        createdAt: new Date().toISOString(),
        readBy: [],
        fileType: file.type || 'image/jpeg',
        fileName: file.fileName || 'image.jpg'
      };

      //  console.log('Creating new message with:', newMessage);
      // Add message to local state immediately
      setMessages(prevMessages => [newMessage, ...prevMessages]);

      // Send message through socket
      const wsManager = getWebSocketManager();
      const socket = wsManager.getSocket();
      
      if (socket && socket.connected) {
        console.log('📤 Sending file message through socket');
        const socketEvent = chatType === 'group' ? 'sendGroupMessage' : 'sendMessage';
        const messageData = chatType === 'group' 
          ? {
              groupChatId: chatId,
              content: fileUrl,
              fileType: file.type || 'image/jpeg',
              fileName: file.fileName || 'image.jpg'
            }
          : {
              conversationId: chatId,
              content: fileUrl,
              fileType: file.type || 'image/jpeg',
              fileName: file.fileName || 'image.jpg'
            };
        
        socket.emit(socketEvent, messageData, (acknowledgement: any) => {
          console.log('📤 File message acknowledgement:', acknowledgement);
          if (acknowledgement?.error) {
            console.error('❌ File message send error:', acknowledgement.error);
            // Remove failed message from local state
            setMessages(prevMessages =>
              prevMessages.filter(msg => msg.content !== fileUrl)
            );
            Alert.alert('エラー', 'ファイルメッセージの送信に失敗しました。');
          } else if (acknowledgement?.success) {
            console.log('✅ File message sent successfully');
            
            // グループチャットで自分がファイルを送信した場合、非表示を解除
            if (chatType === 'group' && chatId) {
              hiddenGroupsManager.showGroup(chatId).then(() => {
                console.log('✅ Group unhidden due to self file send:', chatId);
              }).catch((error) => {
                console.error('❌ Error unhiding group after file send:', error);
              });
            }
          }
        });
      } else {
        console.error('❌ Socket not connected for file message');
        Alert.alert('エラー', 'ファイルメッセージの送信に失敗しました。再接続を試みています。');
      }

      // Clear input field after sending
      setInputText('');
    } catch (error) {
      console.error('Error uploading file:', error);
      Alert.alert('エラー', 'ファイルのアップロードに失敗しました');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const renderDateSeparator = ({ date }: { date: string }) => {
    return (
      <View key={`date-${date}`} style={styles.dateSeparatorContainer}>
        <Text style={styles.dateSeparatorText}>{date}</Text>
      </View>
    );
  };

  const [_messageBubbleLayout, setMessageBubbleLayout] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);

  const messageBubbleLayouts = useRef<Map<string, { x: number; y: number; width: number; height: number }>>(new Map());
  
  const handleLongPress = (message: Message, event: any) => {
    const { pageX, pageY, locationX, locationY } = event.nativeEvent;
    
    console.log('=== handleLongPress システム ===');
    console.log('Selected message:', message._id);
    console.log('Touch event data:', { pageX, pageY, locationX, locationY });
    
    const touchX = pageX || locationX || 0;
    const touchY = pageY || locationY || 0;
    
    console.log('🎯 Using direct touch coordinates:', { x: touchX, y: touchY });
    
    setMenuPosition({ x: touchX, y: touchY });
    setMessageBubbleLayout(null);
    
    setSelectedMessage(message);
    setMenuVisible(true);
  };

  const handleMessageLayout = (messageId: string, layout: { x: number; y: number; width: number; height: number }) => {
    messageBubbleLayouts.current.set(messageId, layout);
    console.log(` Stored layout for message ${messageId}:`, layout);
  };

  const handleCopyMessage = () => {
    try {
      if (!selectedMessage) return;
      // Copy the message content to clipboard
      Clipboard.setString(selectedMessage.content);
      setMenuVisible(false);
    } catch (error) {
      console.error('Error copying message:', error);
    }
  };

  const handleDeleteMessage = async () => {
    try {
      if (!selectedMessage) return;
      
      await DeleteMessageApi(selectedMessage._id);
      // Remove message from local state
      setMessages(prevMessages => 
        prevMessages.filter(msg => msg._id !== selectedMessage._id)
      );
      setMenuVisible(false);
    } catch (error) {
      console.error('Error in handleDeleteMessage:', error);
    }
  };

  // 既読状況を取得する関数
  const handleCheckReadStatus = async () => {
    try {
      if (!selectedMessage || chatType !== 'group' || !currentGroupInfo) return;
      
      setLoadingReadStatus(true);
      setMenuVisible(false);
      
      const response = await GetGroupMessageReadStatusApi(chatId, selectedMessage._id);
      console.log('Read status response:', response);
      
      setReadStatusData(response.data);
      setReadStatusModalVisible(true);
    } catch (error) {
      console.error('Error fetching read status:', error);
      Alert.alert('エラー', '既読状況の取得に失敗しました');
    } finally {
      setLoadingReadStatus(false);
    }
  };

  const handleAddReaction = async (emoji: string) => {
    console.log('🚀 handleAddReaction 関数開始');
    console.log('🚀 Emoji:', emoji);
    console.log('🚀 selectedMessage exists:', !!selectedMessage);
    
    try {
      if (!selectedMessage) {
        console.log('❌ selectedMessage が null です');
        return;
      }
      
      console.log('=== handleAddReaction Debug ===');
      console.log('Message ID:', selectedMessage._id);
      console.log('Emoji:', emoji);
      
      // Socket.ioだけを使用してリアクションを追加（APIとの重複を避ける）
      console.log('🔗 WebSocketManagerを取得中...');
      let wsManager;
      let socket;
      
      try {
        wsManager = getWebSocketManager();
        console.log('🔗 WebSocketManager取得完了:', !!wsManager);
        
        console.log('🔗 Socketを取得中...');
        socket = wsManager.getSocket();
        console.log('🔗 Socket取得完了:', !!socket);
      } catch (socketError) {
        console.error('❌ Socket取得エラー:', socketError);
        Alert.alert('エラー', 'Socket接続の取得に失敗しました。');
        setMenuVisible(false);
        return;
      }
      
      console.log('🔍 Socket状態チェック:');
      console.log('- Socket exists:', !!socket);
      console.log('- Socket connected:', socket?.connected);
      console.log('- Socket id:', socket?.id);
      console.log('- Connection state:', wsManager.getState());
      
      if (socket && socket.connected) {
        console.log('📤 Emitting addReaction event...');
        console.log('📤 Event data:', {
          messageId: selectedMessage._id,
          emoji: emoji
        });
        
        try {
          socket.emit('addReaction', {
            messageId: selectedMessage._id,
            emoji: emoji
          }, (acknowledgement: any) => {
            console.log('📨 AddReaction socket acknowledgement received:', acknowledgement);
            if (acknowledgement?.error) {
              console.error('❌ Add reaction error:', acknowledgement.error);
              Alert.alert('エラー', 'リアクションの追加に失敗しました。');
            } else if (acknowledgement?.success) {
              console.log('✅ Reaction added successfully');
              // メッセージリストを更新
              if (acknowledgement.message) {
                console.log('🔄 Updating message list with new reaction data');
                setMessages(prevMessages =>
                  prevMessages.map(msg =>
                    msg._id === selectedMessage._id ? acknowledgement.message : msg
                  )
                );
              }
            } else {
              console.warn('⚠️ Unexpected acknowledgement format:', acknowledgement);
            }
          });
          console.log('✅ socket.emit() 呼び出し完了');
        } catch (emitError) {
          console.error('❌ socket.emit() エラー:', emitError);
          Alert.alert('エラー', 'リアクションイベントの送信に失敗しました。');
          setMenuVisible(false);
          return;
        }
        
        // タイムアウト処理を追加
        setTimeout(() => {
          console.log('⏰ Reaction timeout - no response received after 5 seconds');
        }, 5000);
        
      } else {
        console.error('❌ Socket not connected for adding reaction');
        console.log('🔄 Attempting to reconnect...');
        try {
          await wsManager.connect();
          console.log('✅ Reconnection attempt completed');
        } catch (reconnectError) {
          console.error('❌ Reconnection failed:', reconnectError);
        }
        Alert.alert('エラー', 'リアクションの追加に失敗しました。接続を確認してください。');
      }
      
      setMenuVisible(false);
    } catch (error) {
      console.error('💥 Error in handleAddReaction:', error);
      Alert.alert('エラー', 'リアクションの追加に失敗しました。');
    }
  };

  const handleRemoveReaction = async () => {
    try {
      if (!selectedMessage) return;
      
      console.log('=== handleRemoveReaction Debug ===');
      console.log('Message ID:', selectedMessage._id);
      
      // Socket.ioだけを使用してリアクションを削除（APIとの重複を避ける）
      const wsManager = getWebSocketManager();
      const socket = wsManager.getSocket();
      
      if (socket && socket.connected) {
        socket.emit('removeReaction', {
          messageId: selectedMessage._id
        }, (acknowledgement: any) => {
          console.log('RemoveReaction socket acknowledgement:', acknowledgement);
          if (acknowledgement?.error) {
            console.error('❌ Remove reaction error:', acknowledgement.error);
            Alert.alert('エラー', 'リアクションの削除に失敗しました。');
          } else if (acknowledgement?.success) {
            console.log('✅ Reaction removed successfully');
            // メッセージリストを更新
            if (acknowledgement.message) {
              setMessages(prevMessages =>
                prevMessages.map(msg =>
                  msg._id === selectedMessage._id ? acknowledgement.message : msg
                )
              );
            }
          }
        });
      } else {
        console.error('❌ Socket not connected for removing reaction');
        Alert.alert('エラー', 'リアクションの削除に失敗しました。');
      }
      
      setMenuVisible(false);
    } catch (error) {
      console.error('Error in handleRemoveReaction:', error);
      Alert.alert('エラー', 'リアクションの削除に失敗しました。');
    }
  };

  // リアクション表示から直接リアクションを追加する関数
  const handleAddReactionToMessage = async (messageId: string, emoji: string) => {
    try {
      console.log('=== handleAddReactionToMessage Debug ===');
      console.log('Message ID:', messageId);
      console.log('Emoji:', emoji);
      
      // Socket.ioでリアクションを追加
      const wsManager = getWebSocketManager();
      const socket = wsManager.getSocket();
      
      if (socket && socket.connected) {
        socket.emit('addReaction', {
          messageId: messageId,
          emoji: emoji
        }, (acknowledgement: any) => {
          console.log('AddReaction socket acknowledgement:', acknowledgement);
          if (acknowledgement?.error) {
            console.error('❌ Add reaction error:', acknowledgement.error);
          } else if (acknowledgement?.success) {
            console.log('✅ Reaction added successfully');
            // メッセージリストを更新
            if (acknowledgement.message) {
              setMessages(prevMessages =>
                prevMessages.map(msg =>
                  msg._id === messageId ? acknowledgement.message : msg
                )
              );
            }
          }
        });
      } else {
        console.error('❌ Socket not connected for adding reaction');
      }
    } catch (error) {
      console.error('Error in handleAddReactionToMessage:', error);
    }
  };

  // リアクション表示から直接リアクションを削除する関数
  const handleRemoveReactionFromMessage = async (messageId: string) => {
    try {
      console.log('=== handleRemoveReactionFromMessage Debug ===');
      console.log('Message ID:', messageId);
      
      // Socket.ioでリアクションを削除
      const wsManager = getWebSocketManager();
      const socket = wsManager.getSocket();
      
      if (socket && socket.connected) {
        socket.emit('removeReaction', {
          messageId: messageId
        }, (acknowledgement: any) => {
          console.log('RemoveReaction socket acknowledgement:', acknowledgement);
          if (acknowledgement?.error) {
            console.error('❌ Remove reaction error:', acknowledgement.error);
          } else if (acknowledgement?.success) {
            console.log('✅ Reaction removed successfully');
            // メッセージリストを更新
            if (acknowledgement.message) {
              setMessages(prevMessages =>
                prevMessages.map(msg =>
                  msg._id === messageId ? acknowledgement.message : msg
                )
              );
            }
          }
        });
      } else {
        console.error('❌ Socket not connected for removing reaction');
      }
    } catch (error) {
      console.error('Error in handleRemoveReactionFromMessage:', error);
    }
  };

  const handleTransferMessage = async (selectedContact: any) => {
    console.log('=== handleTransferMessage Debug ===');
    console.log('selectedContact:', selectedContact);
    console.log('selectedMessage:', selectedMessage);
    
    try {
      if (!selectedContact || !selectedMessage) {
        console.log('Missing selectedContact or selectedMessage');
        console.log('selectedContact exists:', !!selectedContact);
        console.log('selectedMessage exists:', !!selectedMessage);
        setIsTransferModalVisible(false);
        return;
      }

      // グループチャットかどうかを判定
      const isGroupChat = selectedContact.isGroup || selectedContact.isGroupChat || selectedContact.role === 'group';
      console.log('Is group chat:', isGroupChat);

      let targetChatId: string;
      
      if (isGroupChat) {
        // グループチャットの場合は直接チャットIDを使用
        targetChatId = selectedContact._id;
        console.log('Using group chat ID:', targetChatId);
      } else {
        // 個人チャットの場合はStartChatApiを呼び出し
        console.log('Starting individual chat with receiverId:', selectedContact._id);
        const res = await StartChatApi({
          receiverId: selectedContact._id,
        });
        console.log('StartChatApi response:', res);
        
        if (!res?.data?._id) {
          throw new Error('Failed to create chat');
        }
        targetChatId = res.data._id;
      }

      console.log('Sending original message to chat:', targetChatId);
      console.log('Current chatId:', chatId);
      console.log('Is same chat transfer:', targetChatId === chatId);
      
      // 同じチャット内での転送かどうかを判定
      const isSameChatTransfer = targetChatId === chatId;
      
      // Send the original message content to the chat
      const wsManager = getWebSocketManager();
      const socket = wsManager.getSocket();
      
      if (socket && socket.connected) {
        const messageData = {
          conversationId: targetChatId,
          content: selectedMessage.content, // 元のメッセージ内容をそのまま送信
          fileType: selectedMessage.fileType,
          fileName: selectedMessage.fileName
        };
        console.log('📤 Transferring message via socket:', messageData);
        
        // 同じチャット内での転送の場合、応答を待ってからモーダルを閉じる
        if (isSameChatTransfer) {
          socket.emit('sendMessage', messageData, (acknowledgement: any) => {
            console.log('📤 Transfer acknowledgement (same chat):', acknowledgement);
            if (acknowledgement?.error) {
              console.error('❌ Transfer send error:', acknowledgement.error);
              Alert.alert('エラー', 'メッセージの転送に失敗しました');
            } else if (acknowledgement?.success && acknowledgement?.message) {
              console.log('✅ Message transferred successfully to same chat');
              console.log('🔄 Adding transferred message to current chat:', acknowledgement.message._id);
              
              // グループチャットで自分がメッセージを転送した場合、非表示を解除
              if (chatType === 'group' && chatId) {
                hiddenGroupsManager.showGroup(chatId).then(() => {
                  console.log('✅ Group unhidden due to self message transfer:', chatId);
                }).catch((error) => {
                  console.error('❌ Error unhiding group after message transfer:', error);
                });
              }
              
              // 同じチャット内転送の場合、直接メッセージリストに追加
              setMessages(prevMessages => {
                // 重複チェック
                const messageExists = prevMessages.some(msg => msg._id === acknowledgement.message._id);
                if (messageExists) {
                  console.log('🔄 Message already exists, not adding:', acknowledgement.message._id);
                  return prevMessages;
                }
                console.log('➕ Adding new transferred message to current chat');
                return [acknowledgement.message, ...prevMessages];
              });
            }
            // モーダルを閉じる
            setIsTransferModalVisible(false);
            setSelectedMessage(null);
          });
        } else {
          // 異なるチャットへの転送の場合、従来通りの処理
          socket.emit('sendMessage', messageData, (acknowledgement: any) => {
            console.log('📤 Transfer acknowledgement:', acknowledgement);
            if (acknowledgement?.error) {
              console.error('❌ Transfer send error:', acknowledgement.error);
            } else if (acknowledgement?.success) {
              console.log('✅ Message transferred successfully');
              
              // グループチャットで自分がメッセージを転送した場合、非表示を解除
              if (chatType === 'group' && chatId) {
                hiddenGroupsManager.showGroup(chatId).then(() => {
                  console.log('✅ Group unhidden due to self message transfer (different chat):', chatId);
                }).catch((error) => {
                  console.error('❌ Error unhiding group after message transfer:', error);
                });
              }
            }
          });
          
          // Close the modal
          setIsTransferModalVisible(false);
          setSelectedMessage(null);
          
          // Navigate to the chat with proper parameters
          const targetContact = selectedContact;
          const contactName = targetContact.displayName || 
            `${targetContact.firstName || ''} ${targetContact.lastName || ''}`.trim() || 
            targetContact.name || 'ユーザー';

          if (isGroupChat) {
            // グループチャットの場合
            const navigationParams = {
              chatId: targetChatId,
              chatType: 'group' as const,
              groupInfo: {
                name: contactName,
                memberCount: selectedContact.memberCount || 0,
                avatar: selectedContact.profilePicture || selectedContact.avatar
              }
            };
            console.log('Navigating to group chat with params:', navigationParams);
            navigation.navigate('chat', navigationParams);
          } else {
            // 個人チャットの場合
            const navigationParams = {
              chatId: targetChatId,
              chatType: 'individual' as const,
              receiverId: selectedContact._id,
              receiverName: contactName,
              receiverImage: selectedContact.profilePicture || selectedContact.image || '',
              device_id: selectedContact.device_id || '',
              lastSeen: selectedContact.lastSeen || 'online'
            };
            console.log('Navigating to individual chat with params:', navigationParams);
            navigation.navigate('chat', navigationParams);
          }
        }
      } else {
        console.log('❌ Socket not connected for transfer');
        setIsTransferModalVisible(false);
        Alert.alert('エラー', 'メッセージの転送に失敗しました。ネットワークを確認してください。');
      }
    } catch (error) {
      console.error('Error transferring message:', error);
      console.error('Error details:', error instanceof Error ? error.message : String(error));
      Alert.alert('エラー', 'メッセージの転送に失敗しました');
      setIsTransferModalVisible(false);
    }
  };

  // Socket接続確認を強化
  const ensureSocketConnection = async (maxRetries = 3) => {
    console.log('🔌 Ensuring socket connection...');
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const wsManager = getWebSocketManager();
        const socket = wsManager.getSocket();
        
        if (!socket) {
          console.log(`🔌 Socket reference is null, attempting to reconnect (${attempt}/${maxRetries})...`);
          await setupSocket();
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
        
        const currentSocket = wsManager.getSocket();
        if (currentSocket && currentSocket.connected) {
          console.log('✅ Socket connection confirmed');
          return;
        }
        
        console.log(`🔌 Socket not connected, attempting reconnection (${attempt}/${maxRetries})...`);
        
        // 強制的な再接続
        if (currentSocket) {
          currentSocket.disconnect();
          currentSocket.connect();
        } else {
          await setupSocket();
        }
        
        // 接続確立を待機
        await new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => {
            console.log('⏱️ Socket connection timeout reached');
            reject(new Error('Socket connection timeout (3s)'));
          }, 3000);
          
          const checkConnection = () => {
            const latestSocket = wsManager.getSocket();
            if (latestSocket && latestSocket.connected) {
              clearTimeout(timeout);
              console.log('✅ Socket connection established');
              resolve();
            } else {
              setTimeout(checkConnection, 100);
            }
          };
          
          checkConnection();
        });
        
        return; // 成功したらreturn
        
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.log(`❌ Socket connection attempt ${attempt} failed:`, errorMessage);
        if (attempt === maxRetries) {
          throw new Error(`Socket connection failed after ${maxRetries} attempts`);
        }
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  };

  // 転送処理のリトライ機能を最適化
  // 転送処理のリトライ機能（未使用のため一時的にコメントアウト）
  /*
  const processTransferWithRetry = async (contact: any, maxRetries = 3) => {
    const isGroupChat = contact.isGroupChat || contact.role === 'group';
    const contactName = contact.firstName ? `${contact.firstName} ${contact.lastName}` : contact.name;
    
    // selectedMessageのnullチェック
    if (!selectedMessage) {
      return {
        contact: contactName,
        status: 'failed' as const,
        error: 'No message selected for transfer'
      };
    }
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        let targetChatId: string;
        
        if (isGroupChat) {
          // グループチャットの場合は直接チャットIDを使用
          targetChatId = contact._id;
        } else {
          // 個人チャットの場合はStartChatApiを呼び出し
          try {
            const apiResult = await Promise.race([
              StartChatApi({ receiverId: contact._id }),
              new Promise<never>((_, reject) => 
                setTimeout(() => reject(new Error('StartChatApi timeout (20s)')), 20000) // 10s → 20s
              )
            ]);
            
            if (!apiResult || apiResult.success === false || apiResult.error) {
              throw new Error(`StartChatApi failed: ${apiResult?.message || 'Unknown error'}`);
            }
            
            if (!apiResult.data || !apiResult.data._id) {
              throw new Error('StartChatApi returned invalid data structure');
            }
            
            targetChatId = apiResult.data._id;
            
          } catch (apiError) {
            throw apiError;
          }
        }
        
        // Socket送信処理
        const socketData = {
          conversationId: targetChatId,
          content: selectedMessage.content,
          fileType: selectedMessage.fileType,
          fileName: selectedMessage.fileName,
        };
        
        const socketSendPromise = new Promise<void>((resolve, reject) => {
          const timeoutId = setTimeout(() => {
            reject(new Error('Socket send timeout (20s)'));
          }, 20000); // 10s → 20s
          
          const wsManager = getWebSocketManager();
          const socket = wsManager.getSocket();
          
          if (!socket || !socket.connected) {
            clearTimeout(timeoutId);
            reject(new Error('Socket not connected'));
            return;
          }
          
          socket.emit('sendMessage', socketData, (response: any) => {
            clearTimeout(timeoutId);
            
            if (response && response.success !== false && !response.error) {
              resolve();
            } else {
              reject(new Error(response?.message || 'Socket send failed'));
            }
          });
        });
        
        await socketSendPromise;
        
        // 成功時の処理
        return {
          contact: contactName,
          status: 'success' as const,
          chatId: targetChatId,
          isGroup: isGroupChat
        };
        
      } catch (error) {
        console.log(`❌ Transfer attempt ${attempt} failed for ${contactName}:`, error);
        if (attempt < maxRetries) {
          // リトライ前に少し待機
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
    }
    
    // 全てのリトライが失敗した場合
    return {
      contact: contactName,
      status: 'failed' as const,
      error: `Transfer failed after ${maxRetries} attempts`
    };
  };
  */

  // 最適化されたメイン転送処理
  const handleMultiTransferMessage = async (selectedContacts: any[]) => {
    // 二重実行防止
    if (isTransferring) {
      return;
    }
    
    // 入力検証
    if (!selectedContacts || selectedContacts.length === 0) {
      Alert.alert('エラー', '転送先を選択してください。');
      return;
    }
    
    if (!selectedMessage) {
      Alert.alert('エラー', '転送するメッセージを選択してください。');
      return;
    }
    
    try {
      console.log('🚀 Transfer process started');
      console.log('📊 Transfer contacts:', selectedContacts.length);
      
      // 【修正】まず転送先選択モーダルを閉じる
      console.log('🔄 Closing transfer modal first');
      setIsTransferModalVisible(false);
      
      // 転送先選択モーダルが完全に閉じられるまで待機
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // 【修正】転送先選択モーダルが閉じた後に進捗モーダルを表示
      console.log('✅ Starting transfer process with progress modal');
      setIsTransferring(true);
      setTransferProgress({
        current: 0,
        total: selectedContacts.length,
        currentContact: '転送準備中...',
      });
      
      console.log('✅ Transfer state set, progress modal should be visible now');
      console.log('📋 Current state:', {
        isTransferring: true,
        isTransferModalVisible: false,
        transferProgress: { current: 0, total: selectedContacts.length, currentContact: '転送準備中...' }
      });
      
      // 進捗モーダルが確実に表示されるまで待機
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Socket接続を事前に確保（一度だけ）
      await ensureSocketConnection();
      
      // 【最適化】個人チャットの転送先を一括で処理
      const individualContacts = selectedContacts.filter(contact => 
        !contact.isGroupChat && contact.role !== 'group'
      );
      const groupContacts = selectedContacts.filter(contact => 
        contact.isGroupChat || contact.role === 'group'
      );
      
      console.log('📊 Transfer breakdown:', {
        individual: individualContacts.length,
        group: groupContacts.length,
        total: selectedContacts.length
      });
      
      // 一括チャット準備状態を更新
      setTransferProgress({
        current: 0,
        total: selectedContacts.length,
        currentContact: 'チャット準備中...',
      });
      
      // 個人チャットのIDを一括で取得/作成
      let individualChatResults: any[] = [];
      if (individualContacts.length > 0) {
        try {
          const receiverIds = individualContacts.map(contact => contact._id);
          console.log('🔄 Bulk preparing individual chats for:', receiverIds.length, 'contacts');
          
          // タイムアウト制御を追加
          const bulkResult = await Promise.race([
            BulkStartChatsApi({ receiverIds }),
            new Promise<never>((_, reject) => 
              setTimeout(() => reject(new Error('BulkStartChats timeout (20s)')), 20000)
            )
          ]);
          
          if (bulkResult.success) {
            individualChatResults = bulkResult.data;
            console.log('✅ Bulk chat preparation successful:', individualChatResults.length);
          } else {
            console.log('❌ Bulk chat preparation failed:', bulkResult.message);
            throw new Error(`Bulk chat preparation failed: ${bulkResult.message}`);
          }
        } catch (error) {
          console.log('❌ Bulk chat preparation error:', error);
          // フォールバック: 個別に処理
          individualChatResults = individualContacts.map(contact => ({
            receiverId: contact._id,
            success: false,
            error: 'Bulk preparation failed - will use individual API',
            fallback: true
          }));
        }
      }
      
      // 転送処理の実行
      const results: any[] = [];
      let successCount = 0; // 成功した転送数をカウント
      
      for (let i = 0; i < selectedContacts.length; i++) {
        const contact = selectedContacts[i];
        const contactName = contact.displayName || 
          (contact.firstName ? `${contact.firstName} ${contact.lastName}` : contact.name);
        const isGroupChat = contact.isGroupChat || contact.role === 'group';
        
        // 現在処理中の連絡先を表示（プログレスは成功時のみ進める）
        setTransferProgress({
          current: successCount,
          total: selectedContacts.length,
          currentContact: `${contactName} に送信中...`,
        });
        
        try {
          let targetChatId: string;
          
          if (isGroupChat) {
            // グループチャットの場合は直接チャットIDを使用
            targetChatId = contact._id;
          } else {
            // 個人チャットの場合は一括取得結果を使用
            const individualResult = individualChatResults.find(result => 
              result.receiverId === contact._id
            );
            
            if (individualResult && individualResult.success) {
              targetChatId = individualResult.data._id;
              console.log(`✅ Using bulk-prepared chat for ${contactName}:`, targetChatId);
            } else {
              // フォールバック: 個別API呼び出し
              console.log(`⚠️ Fallback to individual API for ${contactName}`);
              try {
                const apiResult = await Promise.race([
                  StartChatApi({ receiverId: contact._id }),
                  new Promise<never>((_, reject) => 
                    setTimeout(() => reject(new Error('Individual StartChat timeout (8s)')), 8000)
                  )
                ]);
                if (apiResult.success && apiResult.data?._id) {
                  targetChatId = apiResult.data._id;
                } else {
                  throw new Error(`Individual chat API failed: ${apiResult?.message}`);
                }
              } catch (individualError) {
                console.log(`❌ Individual API error for ${contactName}:`, individualError);
                throw new Error(`Individual chat API failed: ${(individualError as Error).message}`);
              }
            }
          }
          
          // Socket送信処理
          const socketData = {
            conversationId: targetChatId,
            content: selectedMessage.content,
            fileType: selectedMessage.fileType,
            fileName: selectedMessage.fileName,
          };
          
          const socketSendPromise = new Promise<void>(async (resolve, reject) => {
            const transferStartTime = Date.now();
            const transferStartTimestamp = new Date().toISOString();
            
            console.log(`🚀 [Transfer Debug] ${transferStartTimestamp} - Starting socket send to ${contactName}:`, {
              contactId: contact._id,
              contactName,
              targetChatId,
              messageContent: selectedMessage.content.substring(0, 50) + '...',
              startTime: transferStartTime,
              timestamp: transferStartTimestamp
            });
            
            const timeoutId = setTimeout(() => {
              const timeoutTimestamp = new Date().toISOString();
              const timeoutDuration = Date.now() - transferStartTime;
              console.log(`⏰ [Transfer Debug] ${timeoutTimestamp} - Socket timeout for ${contactName} after ${timeoutDuration}ms`);
              reject(new Error(`Socket send timeout (${timeoutDuration}ms) for ${contactName}`));
            }, 30000); // 20s → 30s に延長
            
            const wsManager = getWebSocketManager();
            const socket = wsManager.getSocket();
            
            if (!socket || !socket.connected) {
              clearTimeout(timeoutId);
              console.log(`❌ [Transfer Debug] ${new Date().toISOString()} - Socket not connected for ${contactName}, attempting reconnection...`);
              
              // Socket再接続を試行
              const reconnectPromise = new Promise<void>((reconnectResolve, reconnectReject) => {
                const reconnectStartTime = Date.now();
                console.log(`🔄 [Transfer Debug] ${new Date().toISOString()} - Attempting socket reconnection for ${contactName}...`);
                
                const reconnectTimeout = setTimeout(() => {
                  console.log(`❌ [Transfer Debug] ${new Date().toISOString()} - Socket reconnection timeout for ${contactName} after 10s`);
                  reconnectReject(new Error(`Socket reconnection timeout for ${contactName}`));
                }, 10000);
                
                // Socket再接続処理
                const reconnectSocket = () => {
                  try {
                    console.log(`🔧 [Transfer Debug] ${new Date().toISOString()} - Preparing socket reconnection for ${contactName}:`, {
                      token: user?.token ? 'Token available' : 'No token',
                      tokenLength: user?.token?.length || 0,
                      userExists: !!user,
                      socketHostname: SOCKET_HOSTNAME
                    });
                    
                    if (socketRef.current) {
                      socketRef.current.disconnect();
                    }
                    
                    // 新しいSocket接続を作成
                    const newSocket = io(SOCKET_HOSTNAME, {
                      extraHeaders: {
                        Authorization: user?.token,
                      },
                      transports: ['websocket'],
                      reconnection: true,
                      reconnectionAttempts: 5,
                      reconnectionDelay: 1000,
                      reconnectionDelayMax: 5000,
                      timeout: 10000,
                      forceNew: true,
                      autoConnect: true
                    });
                    
                    newSocket.on('connect', () => {
                      const reconnectDuration = Date.now() - reconnectStartTime;
                      console.log(`✅ [Transfer Debug] ${new Date().toISOString()} - Socket reconnected for ${contactName} in ${reconnectDuration}ms`);
                      
                      clearTimeout(reconnectTimeout);
                      socketRef.current = newSocket;
                      
                      // 再接続成功後、元のメッセージ送信処理を続行
                      const retryTimeout = setTimeout(() => {
                        console.log(`❌ [Transfer Debug] ${new Date().toISOString()} - Socket send retry timeout for ${contactName} after 30s`);
                        reconnectReject(new Error(`Socket send retry timeout for ${contactName}`));
                      }, 30000);
                      
                      // 実際のメッセージ送信処理
                      const socketEmitStartTime = Date.now();
                      console.log(`🚀 [Transfer Debug] ${new Date().toISOString()} - Retrying socket send to ${contactName} after reconnection`);
                      
                      newSocket.emit('sendMessage', socketData, (response: any) => {
                        const responseTime = Date.now();
                        const socketDuration = responseTime - socketEmitStartTime;
                        const totalDuration = responseTime - transferStartTime;
                        
                        clearTimeout(retryTimeout);
                        
                        console.log(`✅ [Transfer Debug] ${new Date().toISOString()} - Socket response received for ${contactName}:`, {
                          response,
                          socketDuration: `${socketDuration}ms`,
                          totalDuration: `${totalDuration}ms`,
                          timestamp: new Date().toISOString()
                        });
                        
                        if (response && response.success) {
                          console.log(`✅ [Transfer Debug] ${new Date().toISOString()} - Transfer successful for ${contactName}`);
                          reconnectResolve();
                          resolve();
                        } else {
                          const errorMessage = response?.error || 'Socket response indicates failure';
                          console.log(`❌ [Transfer Debug] ${new Date().toISOString()} - Transfer failed for ${contactName}: ${errorMessage}`);
                          reconnectReject(new Error(`Transfer failed for ${contactName}: ${errorMessage}`));
                        }
                      });
                    });
                    
                    newSocket.on('connect_error', (error) => {
                      console.log(`❌ [Transfer Debug] ${new Date().toISOString()} - Socket reconnection failed for ${contactName}:`, error);
                      clearTimeout(reconnectTimeout);
                      reconnectReject(new Error(`Socket reconnection failed for ${contactName}: ${error.message}`));
                    });
                    
                    newSocket.on('disconnect', (reason) => {
                      console.log(`⚠️ [Transfer Debug] ${new Date().toISOString()} - Socket disconnected for ${contactName}: ${reason}`);
                    });
                    
                  } catch (error) {
                    console.log(`❌ [Transfer Debug] ${new Date().toISOString()} - Socket reconnection error for ${contactName}:`, error);
                    clearTimeout(reconnectTimeout);
                    reconnectReject(error);
                  }
                };
                
                // 再接続を実行
                reconnectSocket();
              });
              
              // 再接続Promiseを実行
              try {
                await reconnectPromise;
              } catch (error) {
                // Socket再接続失敗時はHTTP API経由での送信にフォールバック
                console.log(`⚠️ [Transfer Debug] ${new Date().toISOString()} - Socket reconnection failed for ${contactName}, trying HTTP API fallback`);
                
                try {
                  const apiStartTime = Date.now();
                  const apiResult = await Promise.race([
                    SendGroupMessageApi(targetChatId, {
                      content: selectedMessage.content,
                      fileType: selectedMessage.fileType,
                      fileName: selectedMessage.fileName,
                    }),
                    new Promise<never>((_, reject) => 
                      setTimeout(() => reject(new Error('HTTP API timeout (15s)')), 15000)
                    )
                  ]);
                  
                  const apiDuration = Date.now() - apiStartTime;
                  const totalDuration = Date.now() - transferStartTime;
                  
                  if (apiResult && apiResult.success) {
                    console.log(`✅ [Transfer Debug] ${new Date().toISOString()} - HTTP API transfer successful for ${contactName}:`, {
                      apiDuration: `${apiDuration}ms`,
                      totalDuration: `${totalDuration}ms`,
                      timestamp: new Date().toISOString()
                    });
                    resolve();
                  } else {
                    const errorMessage = apiResult?.message || 'HTTP API response indicates failure';
                    console.log(`❌ [Transfer Debug] ${new Date().toISOString()} - HTTP API transfer failed for ${contactName}: ${errorMessage}`);
                    reject(new Error(`HTTP API transfer failed for ${contactName}: ${errorMessage}`));
                  }
                } catch (apiError) {
                  console.log(`❌ [Transfer Debug] ${new Date().toISOString()} - HTTP API error for ${contactName}:`, apiError);
                  reject(new Error(`Both Socket and HTTP API failed for ${contactName}: ${(apiError as Error).message}`));
                }
              }
              
              return;
            }
            
            // Socket接続済みの場合の通常処理
            const socketEmitStartTime = Date.now();
            console.log(`🚀 [Transfer Debug] ${new Date().toISOString()} - Sending message via socket to ${contactName}`);
            
            socket.emit('sendMessage', socketData, (response: any) => {
              const responseTime = Date.now();
              const socketDuration = responseTime - socketEmitStartTime;
              const totalDuration = responseTime - transferStartTime;
              
              clearTimeout(timeoutId);
              
              console.log(`✅ [Transfer Debug] ${new Date().toISOString()} - Socket response received for ${contactName}:`, {
                response,
                socketDuration: `${socketDuration}ms`,
                totalDuration: `${totalDuration}ms`,
                timestamp: new Date().toISOString()
              });
              
              if (response && response.success) {
                console.log(`✅ [Transfer Debug] ${new Date().toISOString()} - Transfer successful for ${contactName}`);
                resolve();
              } else {
                const errorMessage = response?.error || 'Socket response indicates failure';
                console.log(`❌ [Transfer Debug] ${new Date().toISOString()} - Transfer failed for ${contactName}: ${errorMessage}`);
                reject(new Error(`Transfer failed for ${contactName}: ${errorMessage}`));
              }
            });
          });
          
          await socketSendPromise;
          
          // 成功時の処理
          successCount++; // 成功カウントを増やす
          results.push({
            contact: contactName,
            status: 'success' as const,
            chatId: targetChatId,
            isGroup: isGroupChat
          });
          
          console.log(`✅ Transfer successful for ${contactName}`);
          
          // 成功時のみプログレスを進める
          setTransferProgress({
            current: successCount,
            total: selectedContacts.length,
            currentContact: `✅ ${contactName} 送信完了`,
          });
          
        } catch (error) {
          console.log(`❌ Transfer failed for ${contactName}:`, error);
          results.push({
            contact: contactName,
            status: 'failed' as const,
            error: (error as Error).message || 'Unknown error'
          });
          
          // 失敗時はプログレスを進めずにエラー表示
          setTransferProgress({
            current: successCount,
            total: selectedContacts.length,
            currentContact: `❌ ${contactName} 送信失敗`,
          });
        }
        
        // 各転送項目完了後に短い待機時間を追加（進捗を視覚的に確認できるように）
        await new Promise(resolve => setTimeout(resolve, 800));
      }
      
      // 全転送完了時の状態表示（結果に応じて表示を変更）
      const successResults = results.filter(r => r.status === 'success');
      const failureResults = results.filter(r => r.status === 'failed');
      
      if (failureResults.length === 0) {
        // 全て成功の場合
        setTransferProgress({
          current: successCount,
          total: selectedContacts.length,
          currentContact: '✅ 転送完了しました',
        });
      } else if (successResults.length === 0) {
        // 全て失敗の場合
        setTransferProgress({
          current: successCount,
          total: selectedContacts.length,
          currentContact: '❌ 転送に失敗しました',
        });
      } else {
        // 一部成功、一部失敗の場合
        setTransferProgress({
          current: successCount,
          total: selectedContacts.length,
          currentContact: `⚠️ 転送完了 (${successCount}/${selectedContacts.length})`,
        });
      }
      
      // 完了状態を長めに表示
      await new Promise(resolve => setTimeout(resolve, 3000)); // 1500ms → 3000ms
      
      // 結果の処理
      console.log('✅ Transfer Summary:');
      console.log(`Success: ${successResults.length}/${results.length}`);
      console.log(`Failure: ${failureResults.length}/${results.length}`);
      
      if (failureResults.length > 0) {
        console.log('❌ Failed transfers:');
        failureResults.forEach(failure => {
          console.log(`  - ${failure.contact}: ${failure.error}`);
        });
      }
      
      // ユーザーに結果を通知して、アラート後の処理を待つ
      return new Promise((resolve) => {
        if (failureResults.length > 0) {
          const failureList = failureResults.map(r => `${r.contact}: ${r.error}`).join('\n');
          Alert.alert(
            '転送結果', 
            `成功: ${successResults.length}件\n失敗: ${failureResults.length}件\n\n失敗詳細:\n${failureList}`,
            [
              {
                text: 'OK',
                onPress: () => {
                  console.log('📝 User confirmed transfer result alert');
                  // ユーザーがOKを押した後に転送状態をクリア
                  setIsTransferring(false);
                  setTransferProgress({
                    current: 0,
                    total: 0,
                    currentContact: '',
                  });
                  // 画面遷移の決定
                  handleNavigationAfterTransfer(successResults, failureResults, selectedContacts);
                  resolve(undefined);
                }
              }
            ]
          );
        } else {
          Alert.alert(
            '転送完了', 
            `${successResults.length}件のメッセージを転送しました。`,
            [
              {
                text: 'OK',
                onPress: () => {
                  console.log('📝 User confirmed transfer completion alert');
                  // ユーザーがOKを押した後に転送状態をクリア
                  setIsTransferring(false);
                  setTransferProgress({
                    current: 0,
                    total: 0,
                    currentContact: '',
                  });
                  // 画面遷移の決定
                  handleNavigationAfterTransfer(successResults, failureResults, selectedContacts);
                  resolve(undefined);
                }
              }
            ]
          );
        }
      });
      
    } catch (error) {
      console.error('❌ Critical error during transfer process:', error);
      
      // 転送状態をクリア
      setIsTransferring(false);
      setTransferProgress({
        current: 0,
        total: 0,
        currentContact: '',
      });
      
      Alert.alert('エラー', '転送処理中にエラーが発生しました。');
      
      // 転送モーダルを閉じる
      setIsTransferModalVisible(false);
      setSelectedMessage(null);
      
      // チャット一覧に戻る
      (navigation as any).navigate('main', { screen: 'Chat' });
    }
  };
  
  // 画面遷移処理を独立化
  const handleNavigationAfterTransfer = (successResults: any[], failureResults: any[], selectedContacts: any[]) => {
    // 選択したメッセージをクリア
    setSelectedMessage(null);
    
    setTimeout(() => {
      if (successResults.length === 1 && failureResults.length === 0) {
        // 単一転送成功の場合
        const result = successResults[0];
        
        // 同じチャット内での転送かどうかをチェック
        if (result.chatId === chatId) {
          console.log('🔄 Same chat transfer - staying in current chat');
          return; // 同じチャット内の転送の場合は画面遷移しない
        }
        
        console.log('🔄 Navigating to transferred chat...');
        
        const targetContact = selectedContacts[0];
        const contactName = targetContact.displayName || 
          (targetContact.firstName ? `${targetContact.firstName} ${targetContact.lastName}` : targetContact.name);

        if (result.isGroup) {
          // グループチャットの場合
          navigation.navigate('chat', {
            chatId: result.chatId,
            chatType: 'group' as const,
            groupInfo: {
              name: contactName,
              memberCount: targetContact.memberCount || 0,
              avatar: targetContact.profilePicture || targetContact.avatar
            }
          });
        } else {
          // 個人チャットの場合
          navigation.navigate('chat', {
            chatId: result.chatId,
            chatType: 'individual' as const,
            receiverId: targetContact._id,
            receiverName: contactName,
            receiverImage: targetContact.profilePicture || targetContact.image || '',
            device_id: targetContact.device_id || '',
            lastSeen: targetContact.lastSeen || 'online'
          });
        }
      } else {
        // 複数転送またはエラーの場合
        // 同じチャット内への転送が含まれているかチェック
        const hasSameChatTransfer = successResults.some(result => result.chatId === chatId);
        
        if (hasSameChatTransfer && successResults.length > 0) {
          console.log('🔄 Multiple transfers including same chat - staying in current chat');
          return; // 同じチャット内への転送が含まれている場合は現在のチャットに留まる
        } else {
          console.log('🔄 Navigating to chat list...');
          (navigation as any).navigate('main', { screen: 'Chat' });
        }
      }
    }, 200);
  };

  const handleImagePress = (imageUrl: string) => {
    console.log('🖼️ [Image] 画像タップ:', imageUrl);
    setSelectedImage(imageUrl);
    setIsImagePreviewVisible(true);
  };

  const ensurePhotoLibraryPermission = async () => {
    console.log('🔐 [Permission] 権限チェック開始');
    
    // iOS 14以降ではADD_ONLYを使用、それ以外は通常のPHOTO_LIBRARYを使用
    let permission;
    if (Platform.OS === 'ios') {
      const iosVersion = parseInt(Platform.Version as string, 10);
      console.log('🔐 [Permission] iOSバージョン:', iosVersion);
      
      // iOS 14以降の場合
      if (iosVersion >= 14) {
        permission = PERMISSIONS.IOS.PHOTO_LIBRARY_ADD_ONLY;
        console.log('🔐 [Permission] iOS 14+ 用権限:', permission);
      } else {
        permission = PERMISSIONS.IOS.PHOTO_LIBRARY;
        console.log('🔐 [Permission] iOS 13以前用権限:', permission);
      }
    } else {
      permission = Platform.Version >= 33
        ? PERMISSIONS.ANDROID.READ_MEDIA_IMAGES
        : PERMISSIONS.ANDROID.WRITE_EXTERNAL_STORAGE;
      console.log('🔐 [Permission] Android用権限:', permission);
    }

    let permissionStatus = await check(permission);
    console.log('🔐 [Permission] 初回チェック結果:', permissionStatus);

    // unavailableの場合、iOS 14以前の権限を試す
    if (permissionStatus === RESULTS.UNAVAILABLE && Platform.OS === 'ios') {
      console.log('🔐 [Permission] unavailableのため、PHOTO_LIBRARYにフォールバック');
      permission = PERMISSIONS.IOS.PHOTO_LIBRARY;
      permissionStatus = await check(permission);
      console.log('🔐 [Permission] フォールバック後の結果:', permissionStatus);
    }

    // 権限が未確認または拒否されている場合は、権限をリクエスト
    if (permissionStatus === RESULTS.DENIED || permissionStatus === RESULTS.UNAVAILABLE) {
      console.log('🔐 [Permission] 権限リクエストを表示');
      permissionStatus = await request(permission);
      console.log('🔐 [Permission] リクエスト後の結果:', permissionStatus);
    }

    // 権限がブロックされている場合は設定アプリへ誘導
    if (permissionStatus === RESULTS.BLOCKED) {
      console.log('🔐 [Permission] 権限がブロックされています');
      Alert.alert(
        '権限が必要です',
        '画像を保存するには写真ライブラリへのアクセスを許可してください。設定アプリで「Scouty > 写真」から「追加のみ許可」または「すべての写真」を選択してください。',
        [
          { text: 'キャンセル', style: 'cancel' },
          { text: '設定を開く', onPress: () => Linking.openSettings() },
        ],
      );
      return false;
    }

    const granted = permissionStatus === RESULTS.GRANTED || permissionStatus === RESULTS.LIMITED;
    console.log('🔐 [Permission] 最終結果 - 許可:', granted, 'ステータス:', permissionStatus);

    if (!granted) {
      console.log('🔐 [Permission] 権限が拒否されました');
      Alert.alert(
        '権限が拒否されました',
        '画像を保存するには写真ライブラリへのアクセス権限が必要です。',
      );
    }

    return granted;
  };

  const handleDownloadImage = async () => {
    console.log('💾 [Save] 画像保存処理開始');
    console.log('💾 [Save] selectedImage:', selectedImage);
    
    if (!selectedImage) {
      console.log('💾 [Save] selectedImageが存在しません');
      return;
    }

    console.log('💾 [Save] 権限チェック開始');
    const hasPermission = await ensurePhotoLibraryPermission();
    console.log('💾 [Save] 権限チェック結果:', hasPermission);
    
    if (!hasPermission) {
      console.log('💾 [Save] 権限がないため処理を中断');
      return;
    }

    const fileName = `image_${Date.now()}.jpg`;
    const localPath = `${RNFS.TemporaryDirectoryPath}${fileName}`;
    console.log('💾 [Save] 保存先パス:', localPath);

    try {
      console.log('💾 [Save] 画像ダウンロード開始');
      const downloadResult = await RNFS.downloadFile({
        fromUrl: selectedImage,
        toFile: localPath,
      }).promise;

      console.log('💾 [Save] ダウンロード結果:', downloadResult);

      if (downloadResult.statusCode === 200) {
        console.log('💾 [Save] カメラロールに保存開始');
        await CameraRoll.save(localPath, { type: 'photo' });
        console.log('💾 [Save] 保存成功');
        Alert.alert('成功', '画像を保存しました');
      } else {
        throw new Error('Download failed');
      }
    } catch (error) {
      console.error('💾 [Save] エラー発生:', error);
      Alert.alert('エラー', '画像の保存に失敗しました');
    } finally {
      try {
        const exists = await RNFS.exists(localPath);
        if (exists) {
          await RNFS.unlink(localPath);
          console.log('💾 [Save] 一時ファイル削除完了');
        }
      } catch (cleanupError) {
        console.log('💾 [Save] 一時ファイルの削除に失敗しました:', cleanupError);
      }
    }
  };

  const getDisplayableArea = () => {
    const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
    
    const safeTop = insets.top || 20;
    const safeBottom = insets.bottom || 0;
    const safeLeft = insets.left || 0;
    const safeRight = insets.right || 0;
    
    const HEADER_HEIGHT = 70;
    const KEYBOARD_AREA = 120;
    const EDGE_MARGIN = 30;
    
    const result = {
      left: safeLeft + EDGE_MARGIN,
      top: safeTop + HEADER_HEIGHT,
      right: screenWidth - safeRight - EDGE_MARGIN,
      bottom: screenHeight - safeBottom - KEYBOARD_AREA,
      width: screenWidth - safeLeft - safeRight - (EDGE_MARGIN * 2),
      height: screenHeight - safeTop - safeBottom - HEADER_HEIGHT - KEYBOARD_AREA
    };
    
    console.log('🔧 Display Area Calculation:', {
      screenSize: { width: screenWidth, height: screenHeight },
      safeInsets: { top: safeTop, bottom: safeBottom, left: safeLeft, right: safeRight },
      margins: { header: HEADER_HEIGHT, keyboard: KEYBOARD_AREA, edge: EDGE_MARGIN },
      result
    });
    
    return result;
  };

  const calculateOptimalMenuPosition = (touchX: number, touchY: number, menuWidth: number, menuHeight: number) => {
    const displayArea = getDisplayableArea();
    
    console.log('🔧 Calculate Position Input:', {
      touch: { x: touchX, y: touchY },
      menu: { width: menuWidth, height: menuHeight },
      displayArea
    });
    
    let finalX = touchX - (menuWidth / 2);
    let finalY = touchY - menuHeight - 30;
    
    const MENU_SHADOW_BUFFER = 10;
    if (finalX < displayArea.left) {
      finalX = displayArea.left;
    } else if (finalX + menuWidth > displayArea.right) {
      finalX = displayArea.right - menuWidth - MENU_SHADOW_BUFFER;
    }
    
    if (finalY < displayArea.top) {
      finalY = touchY + 30;
      
      if (finalY + menuHeight > displayArea.bottom) {
        const availableSpaceAbove = touchY - displayArea.top;
        const availableSpaceBelow = displayArea.bottom - touchY;
        
        console.log('🔧 Space Analysis:', {
          availableSpaceAbove,
          availableSpaceBelow,
          menuHeight,
          displayAreaHeight: displayArea.height
        });
        
        if (availableSpaceAbove >= menuHeight + 20) {
          finalY = touchY - menuHeight - 20;
        } else if (availableSpaceBelow >= menuHeight + 20) {
          finalY = touchY + 20;
        } else {
          if (availableSpaceAbove > availableSpaceBelow) {
            finalY = displayArea.top + 10;
          } else {
            finalY = displayArea.bottom - menuHeight - 10;
          }
        }
      }
    }
    
    finalX = Math.max(displayArea.left, Math.min(finalX, displayArea.right - menuWidth - MENU_SHADOW_BUFFER));
    finalY = Math.max(displayArea.top, Math.min(finalY, displayArea.bottom - menuHeight));
    
    const result = { x: finalX, y: finalY };
    
    console.log('🔧 Calculate Position Result:', {
      input: { x: touchX, y: touchY },
      output: result,
      adjustment: {
        x: result.x - touchX,
        y: result.y - touchY
      },
      buffers: {
        shadowBuffer: MENU_SHADOW_BUFFER,
        effectiveRight: displayArea.right - MENU_SHADOW_BUFFER
      }
    });
    
    return result;
  };

  const renderContextMenu = () => {
    if (!menuVisible) return null;
    const replyIcon = require('../../assets/images/chat/icon-reply.png');
    const cancelIcon = require('../../assets/images/chat/icon-cancel.png');
    const transferIcon = require('../../assets/images/chat/icon-transfer.png');
    const copyIcon = require('../../assets/images/chat/icon-copy.png');
    const requestIcon = require('../../assets/images/chat/icon-request.png');

    // Current user's reaction on this message
    const currentUserReaction = selectedMessage?.reactions?.find(
      reaction => reaction.user._id === user?._id
    );

    // リアクション用メニュー項目（1行目）
    const reactionItems = [
      {
        label: '❤️',
        icon: <Text style={{ fontSize: 24 }}>❤️</Text>,
        onPress: () => {
          console.log('🎯 リアクションボタン押下: ❤️');
          handleAddReaction('❤️');
        },
        isReaction: true,
        isSelected: currentUserReaction?.emoji === '❤️',
      },
      {
        label: '👍',
        icon: <Text style={{ fontSize: 24 }}>👍</Text>,
        onPress: () => {
          console.log('🎯 リアクションボタン押下: 👍');
          handleAddReaction('👍');
        },
        isReaction: true,
        isSelected: currentUserReaction?.emoji === '👍',
      },
      {
        label: '🙏',
        icon: <Text style={{ fontSize: 24 }}>🙏</Text>,
        onPress: () => {
          console.log('🎯 リアクションボタン押下: 🙏');
          handleAddReaction('🙏');
        },
        isReaction: true,
        isSelected: currentUserReaction?.emoji === '🙏',
      },
      {
        label: '🔥',
        icon: <Text style={{ fontSize: 24 }}>🔥</Text>,
        onPress: () => {
          console.log('🎯 リアクションボタン押下: 🔥');
          handleAddReaction('🔥');
        },
        isReaction: true,
        isSelected: currentUserReaction?.emoji === '🔥',
      },
      {
        label: '😭',
        icon: <Text style={{ fontSize: 24 }}>😭</Text>,
        onPress: () => {
          console.log('🎯 リアクションボタン押下: 😭');
          handleAddReaction('😭');
        },
        isReaction: true,
        isSelected: currentUserReaction?.emoji === '😭',
      },
      // リアクション削除ボタン（リアクション済みの場合のみ表示）
      ...(currentUserReaction ? [{
        label: '削除',
        icon: <Text style={{ fontSize: 20, color: '#FF3B30' }}>×</Text>,
        onPress: () => {
          console.log('🎯 リアクション削除ボタン押下');
          handleRemoveReaction();
        },
        isReactionRemove: true,
      }] : []),
    ];

    // 通常のメニュー項目（2行目）
    const actionItems = [
      {
        label: 'リプライ',
        icon: <Image source={replyIcon} style={{ width: 24, height: 24 }} resizeMode="contain" />,
        onPress: () => { setReplyTo(selectedMessage); setMenuVisible(false); },
      },
      // グループチャットでのみ既読ボタンを表示
      ...(chatType === 'group' ? [{
        label: '既読',
        icon: <Text style={{ fontSize: 18, color: '#007AFF', fontWeight: 'bold' }}>✓✓</Text>,
        onPress: handleCheckReadStatus,
      }] : []),
      {
        label: '送信取消',
        icon: <Image source={cancelIcon} style={{ width: 24, height: 24 }} resizeMode="contain" />,
        onPress: handleDeleteMessage,
        show: selectedMessage?.sender._id === user?._id,
      },
      {
        label: '転送',
        icon: <Image source={transferIcon} style={{ width: 24, height: 24 }} resizeMode="contain" />,
        onPress: () => {
          // ダブルタップ防止
          if (isTransferring) {
            console.log('⚠️ Transfer in progress, ignoring button press');
            return;
          }
          
          console.log('=== Transfer button pressed ===');
          console.log('selectedMessage at button press:', selectedMessage);
          console.log('Closing menu and opening transfer modal');
          setMenuVisible(false);
          setTimeout(() => {
            console.log('Opening transfer modal after delay');
            setIsTransferModalVisible(true);
          }, 300);
        },
      },
      {
        label: 'コピー',
        icon: <Image source={copyIcon} style={{ width: 24, height: 24 }} resizeMode="contain" />,
        onPress: handleCopyMessage,
      },
      {
        label: '入店報告',
        icon: <Image source={requestIcon} style={{ width: 24, height: 24 }} resizeMode="contain" />,
        onPress: () => { setMenuVisible(false); (navigation as any).navigate("FormCreation") },
      },
    ];

    const visibleActionItems = actionItems.filter(item => item.show === undefined || item.show);

    const displayArea = getDisplayableArea();
    const MAX_MENU_WIDTH = Math.min(280, displayArea.width - 40);
    const MENU_WIDTH = Math.max(MAX_MENU_WIDTH, 260);
    const ITEM_HEIGHT = 52;
    const MENU_MARGIN = 8;
    const MENU_PADDING = 8;
    const SHADOW_MARGIN = 16;
    const MENU_HEIGHT = (ITEM_HEIGHT * 2) + MENU_MARGIN + (MENU_PADDING * 2) + SHADOW_MARGIN;

    console.log('🎯 Using touch position for menu positioning:', menuPosition);
    const optimalPosition = calculateOptimalMenuPosition(
      menuPosition.x,
      menuPosition.y,
      MENU_WIDTH,
      MENU_HEIGHT
    );
    
    const maxX = displayArea.right - MENU_WIDTH;
    const maxY = displayArea.bottom - MENU_HEIGHT;
    
    const finalPosition = {
      x: Math.max(displayArea.left, Math.min(optimalPosition.x, maxX)),
      y: Math.max(displayArea.top, Math.min(optimalPosition.y, maxY))
    };
    
    if (MENU_WIDTH > displayArea.width) {
      finalPosition.x = displayArea.left;
    }
    if (MENU_HEIGHT > displayArea.height) {
      finalPosition.y = displayArea.top;
    }
    
    console.log('🎯 Touch-based final position:', {
      touch: menuPosition,
      optimal: optimalPosition,
      final: finalPosition,
      adjustment: {
        x: finalPosition.x - optimalPosition.x,
        y: finalPosition.y - optimalPosition.y
      }
    });

    console.log('🎯 Enhanced Menu Positioning Debug:', {
      touchPosition: { x: menuPosition.x, y: menuPosition.y },
      optimalPosition,
      finalPosition,
      displayArea,
      menuSize: { width: MENU_WIDTH, height: MENU_HEIGHT },
      boundaryChecks: {
        maxX: maxX,
        maxY: maxY,
        menuFitsWidth: MENU_WIDTH <= displayArea.width,
        menuFitsHeight: MENU_HEIGHT <= displayArea.height
      },
      safeAreaInsets: insets,
      screenSize: Dimensions.get('window'),
      positioningMethod: 'touch-direct',
      totalAdjustment: { x: finalPosition.x - optimalPosition.x, y: finalPosition.y - optimalPosition.y }
    });

    return (
      <Modal
        transparent={true}
        visible={menuVisible}
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setMenuVisible(false)}
        >
          {__DEV__ && (
            <View
              style={{
                position: 'absolute',
                left: displayArea.left,
                top: displayArea.top,
                width: displayArea.width,
                height: displayArea.height,
                borderWidth: 2,
                borderColor: 'rgba(0, 255, 0, 0.5)',
                borderStyle: 'dashed',
                backgroundColor: 'rgba(0, 255, 0, 0.05)',
                pointerEvents: 'none',
              }}
            />
          )}
          
          <View
            style={[
              styles.menuContainer,
              {
                position: 'absolute',
                left: finalPosition.x,
                top: finalPosition.y,
                maxWidth: displayArea.width,
                maxHeight: displayArea.height,
              },
            ]}
          >
            {/* 1行目: リアクション */}
            <View style={[styles.menuBarContainer, { marginBottom: 8, width: MENU_WIDTH }]}>
              {reactionItems.map((item, idx) => (
                <React.Fragment key={item.label}>
                  <TouchableOpacity
                    style={[
                      styles.menuBarItem,
                      // リアクションが選択されている場合の背景色
                      (item as any).isSelected && styles.selectedReactionItem,
                      // リアクション削除ボタンの特別なスタイル
                      (item as any).isReactionRemove && styles.reactionRemoveItem
                    ]}
                    onPress={item.onPress}
                    activeOpacity={0.7}
                  >
                    <View style={styles.menuBarIcon}>{item.icon}</View>
                    {/* リアクション絵文字の場合は文字を表示しない */}
                    {!(item as any).isReaction && (
                      <Text 
                        style={[
                          styles.menuBarLabel,
                          (item as any).isReactionRemove && styles.reactionRemoveLabel
                        ]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {item.label}
                      </Text>
                    )}
                  </TouchableOpacity>
                  {idx !== reactionItems.length - 1 && (
                    <View style={styles.menuBarDivider} />
                  )}
                </React.Fragment>
              ))}
            </View>
            
            {/* 2行目: 通常のアクション */}
            <View style={[styles.menuBarContainer, { width: MENU_WIDTH }]}>
              {visibleActionItems.map((item, idx) => (
                <React.Fragment key={item.label}>
                  <TouchableOpacity
                    style={styles.menuBarItem}
                    onPress={item.onPress}
                    activeOpacity={0.7}
                  >
                    <View style={styles.menuBarIcon}>{item.icon}</View>
                    <Text 
                      style={styles.menuBarLabel}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                  {idx !== visibleActionItems.length - 1 && (
                    <View style={styles.menuBarDivider} />
                  )}
                </React.Fragment>
              ))}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    );
  };

  // 既読状況表示モーダル
  const renderReadStatusModal = () => {
    const formatTimeJapanese = (timestamp: string) => {
      const date = new Date(timestamp);
      return date.toLocaleString('ja-JP', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Tokyo'
      });
    };

    return (
      <Modal
        transparent={true}
        visible={readStatusModalVisible}
        onRequestClose={() => setReadStatusModalVisible(false)}
        animationType="slide"
      >
        <View style={styles.readStatusModalOverlay}>
          <View style={styles.readStatusModalContainer}>
            {/* ヘッダー */}
            <View style={styles.readStatusHeader}>
              <Text style={styles.readStatusTitle}>既読状況</Text>
              <TouchableOpacity 
                onPress={() => setReadStatusModalVisible(false)}
                style={styles.readStatusCloseButton}
              >
                <Text style={styles.readStatusCloseText}>閉じる</Text>
              </TouchableOpacity>
            </View>

            {loadingReadStatus ? (
              <View style={styles.readStatusLoading}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.readStatusLoadingText}>読み込み中...</Text>
              </View>
            ) : readStatusData ? (
              <ScrollView style={styles.readStatusContent}>
                {/* 統計情報 */}
                <View style={styles.readStatusStats}>
                  <Text style={styles.readStatusStatsText}>
                    全{readStatusData.totalMembers - 1}人中 {readStatusData.readCount}人が既読
                  </Text>
                </View>

                {/* 既読ユーザー一覧 */}
                {readStatusData.readByUsers && readStatusData.readByUsers.length > 0 && (
                  <View style={styles.readStatusSection}>
                    <Text style={styles.readStatusSectionTitle}>
                      既読 ({readStatusData.readByUsers.length}人)
                    </Text>
                    {readStatusData.readByUsers.map((item: any, index: number) => (
                      <View key={index} style={styles.readStatusUserItem}>
                        <View style={styles.readStatusUserInfo}>
                          <Image 
                            source={{ uri: item.user.profilePicture || 'https://via.placeholder.com/40' }}
                            style={styles.readStatusUserAvatar}
                          />
                          <Text style={styles.readStatusUserName}>
                            {item.user.displayName || `${item.user.firstName || ''} ${item.user.lastName || ''}`.trim() || 'ユーザー'}
                          </Text>
                        </View>
                        <Text style={styles.readStatusTime}>
                          {formatTimeJapanese(item.readAt)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* 未読ユーザー一覧 */}
                {readStatusData.unreadUsers && readStatusData.unreadUsers.length > 0 && (
                  <View style={styles.readStatusSection}>
                    <Text style={styles.readStatusSectionTitle}>
                      未読 ({readStatusData.unreadUsers.length}人)
                    </Text>
                    {readStatusData.unreadUsers.map((item: any, index: number) => (
                      <View key={index} style={styles.readStatusUserItem}>
                        <View style={styles.readStatusUserInfo}>
                          <Image 
                            source={{ uri: item.user.profilePicture || 'https://via.placeholder.com/40' }}
                            style={styles.readStatusUserAvatar}
                          />
                          <Text style={styles.readStatusUserName}>
                            {item.user.displayName || `${item.user.firstName || ''} ${item.user.lastName || ''}`.trim() || 'ユーザー'}
                          </Text>
                        </View>
                        <Text style={[styles.readStatusTime, { color: '#999' }]}>
                          未読
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </ScrollView>
            ) : (
              <View style={styles.readStatusError}>
                <Text style={styles.readStatusErrorText}>データを読み込めませんでした</Text>
              </View>
            )}
          </View>
        </View>
      </Modal>
    );
  };

  const isImageMessage = (msg: Message) => {
    return (
      typeof msg.content === 'string' &&
      msg.content.match(/\.(jpeg|jpg|png|gif|webp)$/i)
    );
  };

  React.useEffect(() => {
    let isActive = true;

    messages.forEach((msg) => {
      if (!isActive || !isImageMessage(msg) || typeof msg.content !== 'string') {
        return;
      }

      const key = msg._id || msg.content;
      if (!key || imageDimensionsRef.current[key]) {
        return;
      }

      Image.getSize(
        msg.content,
        (width, height) => {
          if (!isActive || !width || !height) {
            return;
          }

          const widthScale = MAX_CHAT_IMAGE_WIDTH / width;
          const heightScale = MAX_CHAT_IMAGE_HEIGHT / height;
          const scale = Math.min(widthScale, heightScale, 1);
          const displayWidth = Math.min(width * scale, MAX_CHAT_IMAGE_WIDTH);
          const displayHeight = Math.min(height * scale, MAX_CHAT_IMAGE_HEIGHT);

          setImageDimensions((prev) => {
            if (prev[key]) {
              return prev;
            }

            return {
              ...prev,
              [key]: {
                width: displayWidth,
                height: displayHeight,
              },
            };
          });
        },
        (error) => {
          console.warn('Failed to get image size', error);
          if (!isActive) {
            return;
          }

          setImageDimensions((prev) => {
            if (prev[key]) {
              return prev;
            }

            return {
              ...prev,
              [key]: {
                width: DEFAULT_CHAT_IMAGE_SIZE,
                height: DEFAULT_CHAT_IMAGE_SIZE,
              },
            };
          });
        },
      );
    });

    return () => {
      isActive = false;
    };
  }, [messages]);

  const isCallMessage = (msg: Message) => {
    return msg.messageType === 'call' && msg.callData;
  };

  // リアクション表示コンポーネント（送信日時の下に小さく表示）
  const renderReactions = (message: ExtendedMessage, isCurrentUser: boolean) => {
    if (!message.reactions || message.reactions.length === 0) {
      return null;
    }

    // リアクションを絵文字ごとにグループ化
    const reactionCounts: { [emoji: string]: { count: number; users: any[] } } = {};
    message.reactions.forEach(reaction => {
      if (!reactionCounts[reaction.emoji]) {
        reactionCounts[reaction.emoji] = { count: 0, users: [] };
      }
      reactionCounts[reaction.emoji].count++;
      reactionCounts[reaction.emoji].users.push(reaction.user);
    });

    return (
      <View style={[
        styles.reactionsContainerSmall,
        { alignSelf: isCurrentUser ? 'flex-end' : 'flex-start' }
      ]}>
        {Object.entries(reactionCounts).map(([emoji, data]) => {
          const isUserReacted = message.reactions?.some(
            reaction => reaction.emoji === emoji && reaction.user._id === user?._id
          );
          
          return (
            <TouchableOpacity
              key={emoji}
              style={[
                styles.reactionBubbleSmall,
                isUserReacted && styles.userReactedBubbleSmall
              ]}
              onPress={() => {
                if (isUserReacted) {
                  // 既にリアクション済みの場合は削除
                  handleRemoveReactionFromMessage(message._id);
                } else {
                  // リアクションしていない場合は追加
                  handleAddReactionToMessage(message._id, emoji);
                }
              }}
              onLongPress={() => {
                // 長押し時にリアクション詳細を表示
                setSelectedReactionDetail({
                  emoji,
                  users: data.users,
                  messageId: message._id
                });
                setReactionDetailVisible(true);
              }}
              delayLongPress={500}
            >
              <Text style={styles.reactionEmojiSmall}>{emoji}</Text>
              {data.count > 1 && (
                <Text style={[styles.reactionCountSmall, isUserReacted && styles.userReactionCountSmall]}>
                  {data.count}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };



  const renderCallMessage = (msg: Message, isCurrentUser: boolean, messageTime: string) => {
    if (!msg.callData) return null;

    const { duration, status } = msg.callData;
    
    // アイコンと色の選択
    let statusText = '';
    let statusIcon = '';
    
    if (status === 'completed') {
      statusText = `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, '0')}`;
      statusIcon = '📞';
    } else if (status === 'missed') {
      statusText = '不在着信';
      statusIcon = '📞';
    } else if (status === 'cancelled') {
      statusText = 'キャンセル';
      statusIcon = '📞';
    }

    // 発信/着信の判定（自分が発信したかどうか）
    const isOutgoing = isCurrentUser; // 自分が送信者なら発信、相手が送信者なら着信
    const callLabel = isOutgoing ? '発信' : '着信';

    return (
      <View
        key={msg._id}
        style={{
          flexDirection: isCurrentUser ? 'row-reverse' : 'row',
          alignItems: 'flex-end',
          justifyContent: 'flex-start',
          marginBottom: 8,
          paddingHorizontal: 10,
        }}>
        <View
          style={{
            backgroundColor: isCurrentUser ? '#007AFF' : '#F0F0F0',
            borderRadius: 16,
            paddingVertical: 10,
            paddingHorizontal: 14,
            maxWidth: '75%',
            minWidth: 180,
          }}>
          {/* 通話ヘッダー */}
          <View style={{ 
            flexDirection: 'row', 
            alignItems: 'center', 
            marginBottom: 6,
          }}>
            <Text style={{ 
              fontSize: 14, 
              fontWeight: '600', 
              color: isCurrentUser ? 'white' : '#333',
            }}>
              {callLabel}
            </Text>
          </View>
          
          {/* 通話詳細 */}
          <View style={{ 
            flexDirection: 'row', 
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontSize: 16, marginRight: 6 }}>{statusIcon}</Text>
              <Text style={{ 
                fontSize: 13, 
                color: isCurrentUser ? 'rgba(255,255,255,0.9)' : '#666',
              }}>
                {statusText}
              </Text>
            </View>
          </View>
        </View>
        
        {/* タイムスタンプ */}
        <View style={{ marginBottom: 5, marginHorizontal: 8 }}>
          <Text
            style={{
              fontSize: 11,
              color: '#999',
              textAlign: isCurrentUser ? 'right' : 'left',
            }}>
            {messageTime}
          </Text>
        </View>
      </View>
    );
  };

  const renderItem = ({ item, index: _index }: { item: MessageOrSeparator; index: number }) => {
    if (isDateSeparator(item)) {
      return renderDateSeparator({ date: item.date });
    }
    const msg = item as ExtendedMessage;
    const isCurrentUser = msg?.sender?._id === user?._id;
    const messageTime = new Date(msg.createdAt).toLocaleTimeString('ja-JP', {
      hour: 'numeric',
      minute: 'numeric',
    });
    const isRead = msg?.readBy?.includes(receiverId || '');

    // Call message rendering
    if (isCallMessage(msg)) {
      return renderCallMessage(msg, isCurrentUser, messageTime);
    }

    // Image message rendering
    if (isImageMessage(msg)) {
      const imageKey = msg._id || (typeof msg.content === 'string' ? msg.content : '');
      const resolvedDimensions = imageKey ? imageDimensions[imageKey] : undefined;
      const displayWidth = resolvedDimensions?.width ?? DEFAULT_CHAT_IMAGE_SIZE;
      const displayHeight = resolvedDimensions?.height ?? DEFAULT_CHAT_IMAGE_SIZE;
      const imageBoxStyle = { width: displayWidth, height: displayHeight };
      const wrapperWidthStyle = { width: displayWidth };

      return (
        <View
          style={[
            styles.messageBubble,
            isCurrentUser ? styles.currentUserImageRow : styles.otherUserImageRow,
          ]}
        >
          {!isCurrentUser && chatType === 'group' && (
            <View style={styles.senderInfoContainer}>
              <View style={styles.senderAvatarContainer}>
                {msg.sender.profilePicture ? (
                  <Image
                    source={{ uri: processProfileImageUrl(msg.sender.profilePicture) || msg.sender.profilePicture }}
                    style={styles.senderAvatar}
                  />
                ) : (
                  <Image
                    source={images.personBgGray as any}
                    style={styles.senderAvatar}
                  />
                )}
              </View>
              <View style={styles.messageContentContainer}>
                <Text style={styles.senderName}>
                  {msg.sender.displayName || `${msg.sender.firstName || ''} ${msg.sender.lastName || ''}`.trim() || 'ユーザー'}
                </Text>
                <View
                  style={[
                    styles.imageMessageWrapper,
                    styles.imageMessageWrapperOther,
                    wrapperWidthStyle,
                  ]}
                >
                  <Pressable
                    style={[styles.imageContainer, imageBoxStyle]}
                    onPress={() => handleImagePress(msg.content)}
                    onLongPress={(event) => handleLongPress(msg, event)}
                  >
                    <Image
                      source={{ uri: msg.content }}
                      style={styles.imageMessage}
                      resizeMode="contain"
                    />
                  </Pressable>
                  <View
                    style={[
                      styles.imageMetaContainer,
                      styles.imageMetaLeft,
                      wrapperWidthStyle,
                    ]}
                  >
                    <Text style={styles.timeTextHorizontal}>
                      {messageTime}
                    </Text>
                    {renderReactions(msg, isCurrentUser)}
                  </View>
                </View>
              </View>
            </View>
          )}

          {(isCurrentUser || chatType !== 'group') && (
            <View
              style={[
                styles.imageMessageWrapper,
                isCurrentUser ? styles.imageMessageWrapperCurrent : styles.imageMessageWrapperOther,
                wrapperWidthStyle,
              ]}
            >
              <Pressable
                style={[styles.imageContainer, imageBoxStyle, isCurrentUser && styles.currentUserImageContainer]}
                onPress={() => handleImagePress(msg.content)}
                onLongPress={(event) => handleLongPress(msg, event)}
              >
                <Image
                  source={{ uri: msg.content }}
                  style={styles.imageMessage}
                  resizeMode="contain"
                />
              </Pressable>
              <View
                style={[
                  styles.imageMetaContainer,
                  isCurrentUser ? styles.imageMetaRight : styles.imageMetaLeft,
                  wrapperWidthStyle,
                ]}
              >
                <Text style={[styles.timeTextHorizontal, isCurrentUser && styles.currentUserTime]}>
                  {messageTime}
                </Text>
                {renderReactions(msg, isCurrentUser)}
              </View>
            </View>
          )}
        </View>
      );
    }

    // For non-image messages, show text
    return (
      <TouchableOpacity
        onLongPress={(event) => handleLongPress(msg, event)}
        delayLongPress={200}
        activeOpacity={1}
      >
        <View
          key={msg._id || `msg-${msg.createdAt}`}
          style={{
            flexDirection: isCurrentUser ? 'row-reverse' : 'row',
            alignItems: 'flex-start',
            justifyContent: 'flex-start',
            marginBottom: 8,
          }}>
          
          {/* 送信者アイコン（グループチャットで他のユーザーの場合のみ表示） */}
          {!isCurrentUser && chatType === 'group' && (
            <View style={styles.senderAvatarContainer}>
              {msg.sender.profilePicture ? (
                <Image 
                  source={{ uri: processProfileImageUrl(msg.sender.profilePicture) || msg.sender.profilePicture }} 
                  style={styles.senderAvatar}
                />
              ) : (
                <Image 
                  source={images.personBgGray as any} 
                  style={styles.senderAvatar}
                />
              )}
            </View>
          )}
          
          <View style={styles.messageContentContainer}>
            {/* 送信者名（グループチャットで他のユーザーの場合のみ表示） */}
            {!isCurrentUser && chatType === 'group' && (
              <Text style={styles.senderName}>
                {msg.sender.displayName || `${msg.sender.firstName || ''} ${msg.sender.lastName || ''}`.trim() || 'ユーザー'}
              </Text>
            )}
            
            {/* メッセージ吹き出しと時刻を横並びに配置 */}
            <View style={{
              flexDirection: isCurrentUser ? 'row-reverse' : 'row',
              alignItems: 'flex-end',
              marginBottom: 2,
            }}>
              <View
                style={[
                  styles.messageContainer,
                  isCurrentUser ? styles.userMessage : styles.recieverMessage,
                ]}
                onLayout={(event) => {
                  const { x, y, width, height } = event.nativeEvent.layout;
                  handleMessageLayout(msg._id, { x, y, width, height });
                }}>
                {/* Reply reference for text message */}
                {msg.replyTo && (() => {
                  let repliedMsg: Message | undefined;
                  if (typeof msg.replyTo === 'object') {
                    repliedMsg = msg.replyTo;
                  } else if (typeof msg.replyTo === 'string') {
                    repliedMsg = messages.find(m => m._id === msg.replyTo);
                  }
                  if (!repliedMsg) {
                    return (
                      <View style={{ borderBottomWidth: 2, borderBottomColor: 'rgba(255, 255, 255, 0.4)', marginBottom: 4 }}>
                        <Text style={{ fontSize: 12, color: 'white', paddingBottom: 10 }}>
                          元のメッセージがありません
                        </Text>
                      </View>
                    );
                  }
                  if (isImageMessage(repliedMsg)) {
                    return (
                      <View style={{ borderBottomWidth: 2, borderBottomColor: 'rgba(255, 255, 255, 0.4)', marginBottom: 4, paddingBottom: 4 }}>
                        <Image
                          source={{ uri: repliedMsg.content }}
                          style={{ width: 40, height: 40, borderRadius: 6 }}
                          resizeMode="cover"
                        />
                      </View>
                    );
                  }
                  return (
                    <View style={{ borderBottomWidth: 1, borderBottomColor:isCurrentUser ? 'rgba(255, 255, 255, 0.4)' : 'black', marginBottom: 4 }}>
                      <Text style={{ fontSize: 12, color: isCurrentUser ? 'white' : '#2A3B5D',  paddingBottom: 10 }}>
                        {repliedMsg.content}
                      </Text>
                    </View>
                  );
                })()}
                <Text
                  style={isCurrentUser ? styles.usermessageText : styles.messageText}>
                  {msg.content}
                </Text>
              </View>
              
              {/* 時刻表示を吹き出しの横に配置 */}
              <View style={{
                marginHorizontal: 8,
                alignItems: isCurrentUser ? 'flex-end' : 'flex-start',
                justifyContent: 'flex-end',
                paddingBottom: 2,
              }}>
                {isCurrentUser && isRead && (
                  <Text style={[styles.readStatus]}>
                    既読
                  </Text>
                )}
                <Text style={[styles.timeTextHorizontal]}>
                  {messageTime}
                </Text>
                {/* リアクション表示を時刻の下に追加 */}
                {renderReactions(msg, isCurrentUser)}
              </View>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const prepareMessagesForDisplay = (messages: Message[]): MessageOrSeparator[] => {
    const messagesWithSeparators: MessageOrSeparator[] = [];
    const groupedMessages: { [key: string]: Message[] } = {};


    // Filter out messages older than 72 hours
    const currentTime = new Date();
    // console.log('settings', settings);
    const seventyTwoHoursAgo = new Date(currentTime.getTime() - (settings ? settings * 60 * 60 * 1000 : 72 * 60 * 60 * 1000));

    const recentMessages = messages.filter((message: Message) => {
      const messageTime = new Date(message.createdAt);
      return messageTime > seventyTwoHoursAgo;
    });

    for (let i = 0; i < recentMessages.length; i++) {
      const message = recentMessages[i];
      const messageDate = new Date(message.createdAt).toLocaleString('ja-JP', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'Asia/Tokyo',
      });
      if (!groupedMessages[messageDate]) {
        groupedMessages[messageDate] = [];
      }
      groupedMessages[messageDate].push(message);
    }

    // Iterate through grouped messages and create the final array
    for (const date in groupedMessages) {
      messagesWithSeparators.push(...groupedMessages[date]);
      messagesWithSeparators.push({
        isDateSeparator: true,
        date: date,
        _id: `date-separator-${date}`,
      });
    }
    return messagesWithSeparators;
  };

  const messagesWithDates = prepareMessagesForDisplay(messages);

  // keyExtractorを型安全に修正
  const keyExtractor = (item: MessageOrSeparator) => {
    if (isDateSeparator(item)) {
      return `date-${item.date}`;
    }
    return item._id || `msg-${item.createdAt}`;
  };
  //  console.log('messagesWithDates', messagesWithDates);
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.chatBackground }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.chatBackground} />
      <BackgroundSymbols symbol={backgroundSymbol} />
      <ChatHeader
        name={chatType === 'group' ? currentGroupInfo?.name || 'グループチャット' : receiverName || ''}
        chatType={chatType}
        photo={chatType === 'individual' ? receiverImage : undefined}
        lastSeen={chatType === 'individual' ? (isOnline ? 'オンライン' : lastSeen) : undefined}
        device_id={chatType === 'individual' ? device_id : undefined}
        receiverId={chatType === 'individual' ? receiverId : undefined}
        memberCount={chatType === 'group' ? currentGroupInfo?.memberCount : undefined}
        groupAvatar={chatType === 'group' ? currentGroupInfo?.avatar : undefined}
        onGroupInfoPress={chatType === 'group' ? () => {
          console.log('Group info pressed - navigating to group details');
          (navigation as any).navigate('GroupChatInfo', {
            groupChatId: chatId,
            groupInfo: currentGroupInfo
          });
        } : undefined}
      />
      <ConnectionStatus
        state={connectionState}
        reconnectAttempts={reconnectAttempts}
        onReconnectPress={handleManualReconnect}
        suppressInitialDisplay={true}
        suppressionDuration={4000}
      />
      {renderContextMenu()}
      
      {/* リアクション詳細表示モーダル */}
      <Modal
        transparent={true}
        visible={reactionDetailVisible}
        onRequestClose={() => setReactionDetailVisible(false)}
        animationType="fade"
      >
        <TouchableOpacity
          style={styles.reactionDetailOverlay}
          activeOpacity={1}
          onPress={() => setReactionDetailVisible(false)}
        >
          <View style={styles.reactionDetailContainer}>
            <View style={styles.reactionDetailHeader}>
              <Text style={styles.reactionDetailEmoji}>
                {selectedReactionDetail?.emoji}
              </Text>
              <Text style={styles.reactionDetailTitle}>
                リアクションした人
              </Text>
            </View>
            <View style={styles.reactionDetailContent}>
              {selectedReactionDetail?.users.map((user, index) => (
                <View key={user._id || index} style={styles.reactionUserItem}>
                  <View style={styles.reactionUserInfo}>
                    <Text style={styles.reactionUserName}>
                      {user.displayName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'ユーザー'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
            <TouchableOpacity
              style={styles.reactionDetailCloseButton}
              onPress={() => setReactionDetailVisible(false)}
            >
              <Text style={styles.reactionDetailCloseText}>閉じる</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={isTransferModalVisible}
        animationType="slide"
        onRequestClose={() => setIsTransferModalVisible(false)}
        presentationStyle="formSheet"
      >
        <SafeAreaView style={styles.transferModalContainer}>
          <AddContact 
            isTransfer={true}
            onContactSelect={handleTransferMessage}
            onMultiContactSelect={handleMultiTransferMessage}
            onClose={() => setIsTransferModalVisible(false)}
          />
        </SafeAreaView>
      </Modal>
      <ImageViewing
        images={selectedImage ? [{ uri: selectedImage }] : []}
        imageIndex={0}
        visible={isImagePreviewVisible}
        onRequestClose={() => setIsImagePreviewVisible(false)}
        swipeToCloseEnabled
        doubleTapToZoomEnabled
        HeaderComponent={() => (
          <SafeAreaView
            style={[styles.imageViewerHeader, { paddingTop: insets.top + 8 }]}
            edges={['top', 'left', 'right']}
          >
            <TouchableOpacity 
              style={styles.imageViewerButton}
              onPress={() => setIsImagePreviewVisible(false)}
            >
              <Text style={styles.imageViewerButtonText}>✕</Text>
            </TouchableOpacity>
          </SafeAreaView>
        )}
        FooterComponent={() => (
          <SafeAreaView
            style={[styles.imageViewerFooter, { paddingBottom: insets.bottom + 16 }]}
            edges={['bottom', 'left', 'right']}
          >
            <TouchableOpacity 
              style={styles.imageViewerSaveButton}
              onPress={handleDownloadImage}
            >
              <Image 
                source={images.download as any} 
                style={styles.downloadIcon}
              />
              <Text style={styles.imageViewerSaveButtonText}>保存</Text>
            </TouchableOpacity>
          </SafeAreaView>
        )}
      />

      {/* 転送処理中のオーバーレイ */}
      <Modal
        visible={isTransferring}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {}}
        statusBarTranslucent={true}
        presentationStyle="overFullScreen"
        hardwareAccelerated={true}
      >
        <View style={[styles.transferOverlay, { zIndex: 999999 }]}>
          <View style={[styles.transferContainer, { zIndex: 999999 }]}>
            <View style={styles.transferIconContainer}>
              <ActivityIndicator size="large" color="#0066cc" />
            </View>
            
            <Text style={styles.transferTitle}>メッセージを転送中...</Text>
            
            {/* 進捗情報 */}
            <View style={styles.progressSection}>
              <Text style={styles.transferProgress}>
                {transferProgress.current} / {transferProgress.total} 完了
              </Text>
              
              {/* 進捗バー */}
              <View style={styles.progressBarContainer}>
                <View 
                  style={[
                    styles.progressBarFill, 
                    { 
                      width: `${transferProgress.total > 0 ? (transferProgress.current / transferProgress.total) * 100 : 0}%` 
                    }
                  ]} 
                />
              </View>
              
              {/* 現在の転送先 */}
              {transferProgress.currentContact && (
                <View style={styles.currentContactContainer}>
                  <Text style={styles.currentContactLabel}>転送先:</Text>
                  <Text style={styles.transferCurrentContact}>
                    {transferProgress.currentContact}
                  </Text>
                </View>
              )}
            </View>
            
            {/* 転送状況の詳細 */}
            <View style={styles.transferStatusContainer}>
              <Text style={styles.transferStatusText}>
                しばらくお待ちください...
              </Text>
            </View>
          </View>
        </View>
      </Modal>
      <KeyboardAvoidingView
        style={{ flex: 1, overflow: 'hidden', backgroundColor: "transparent" }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : -150}>
     

        <View style={styles.backgroundImage}>
          <FlatList
            inverted={true}
            data={messagesWithDates}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            style={styles.contentContainer}
          />
          {isUploading && (
            <View style={styles.uploadingContainer}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.uploadingText}>Uploading file...</Text>
            </View>
          )}
          <ChatSender
            text={inputText}
            setText={setInputText}
            sendMessage={sendMessage}
            onFileSelect={handleFileSelect}
            isUploading={isUploading}
            replyTo={replyTo}
            clearReply={() => setReplyTo(null)}
          />
        </View>
      </KeyboardAvoidingView>
      {renderReadStatusModal()}
    </SafeAreaView>
  );
};
export default Chat;
const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: FULL_WIDTH,
    backgroundColor: 'transparent',
  },
  contentContainer: {
    paddingHorizontal: 15,
    flexGrow: 1,
    paddingBottom: 10,
  },
  backgroundImage: {
    flex: 1,
  },
  messageContainer: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginVertical: 3,
    borderRadius: 20,
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
    borderTopRightRadius: 0,
  },
  recieverMessage: {
    alignSelf: 'flex-start',
    backgroundColor: colors.background,
    borderTopLeftRadius: 0,
  },
  messageText: {
    fontSize: 16,
  },
  usermessageText: {
    fontSize: 16,
    color: colors.background,
  },
  timeText: {
    fontSize: 11,
    color: colors.grayAlpha40,
  },
  timeTextLeft: {
    marginRight: 4,
    textAlign: 'right',
  },
  timeTextRight: {
    marginLeft: 4,
    textAlign: 'left',
  },
  dateSeparatorContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 15,
  },
  dateSeparatorText: {
    fontSize: 13,
    color: colors.background,
    backgroundColor: colors.grayAlpha100,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  menuBarContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    alignItems: 'center',
    minWidth: 280,
    maxWidth: '90%',
    justifyContent: 'space-around',
    overflow: 'hidden',
    borderWidth: __DEV__ ? 1 : 0,
    borderColor: __DEV__ ? '#ff0000' : 'transparent',
  },
  menuBarItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 8,
    flex: 1,
    maxWidth: 56,
    overflow: 'hidden',
  },
  menuBarIcon: {
    marginBottom: 2,
  },
  menuBarLabel: {
    fontSize: 9,
    color: '#2A3B5D',
    marginTop: 2,
    fontWeight: '400',
    textAlign: 'center',
    flexShrink: 1,
    minWidth: 0,
    maxWidth: '100%',
  },
  menuBarDivider: {
    width: 1,
    height: '100%',
    backgroundColor: '#E5EAF2',
    opacity: 0.8,
    marginVertical: 0,
  },
  uploadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    backgroundColor: colors.background,
  },
  uploadingText: {
    marginLeft: 10,
    color: colors.grayAlpha100,
    fontSize: 14,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  imageViewerHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    paddingHorizontal: 20,
    paddingTop: 0,
  },
  imageViewerButton: {
    alignSelf: 'flex-end',
    padding: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
  },
  imageViewerButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  imageViewerFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    paddingHorizontal: 20,
    paddingBottom: 0,
  },
  imageViewerSaveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 30,
    columnGap: 8,
  },
  imageViewerSaveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  downloadIcon: {
    width: 24,
    height: 24,
    tintColor: 'white',
  },
  transferModalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  
  transferOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  
  transferContainer: {
    backgroundColor: 'white',
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
    minWidth: 300,
    maxWidth: 350,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
    elevation: 30,
    borderWidth: 3,
    borderColor: '#0066cc',
    position: 'relative',
  },
  
  transferIconContainer: {
    marginBottom: 20,
  },
  
  transferTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  
  progressSection: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
  },
  
  transferProgress: {
    fontSize: 16,
    color: '#666',
    marginBottom: 12,
    fontWeight: '500',
  },
  
  progressBarContainer: {
    width: '100%',
    height: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 15,
  },
  
  progressBarFill: {
    height: '100%',
    backgroundColor: '#0066cc',
    borderRadius: 4,
  },
  
  currentContactContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  
  currentContactLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  
  transferCurrentContact: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    textAlign: 'center',
  },
  
  transferStatusContainer: {
    marginTop: 10,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    width: '100%',
    alignItems: 'center',
  },
  
  transferStatusText: {
    fontSize: 12,
    color: '#888',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  
  messageBubble: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    marginBottom: 5,
  },
  currentUserImageRow: {
    alignSelf: 'flex-end',
  },
  otherUserImageRow: {
    alignSelf: 'flex-start',
  },
  imageContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  currentUserImageContainer: {
    alignSelf: 'flex-end',
  },
  imageMessage: {
    width: '100%',
    height: '100%',
  },
  imageMessageWrapper: {
    flexDirection: 'column',
    maxWidth: MAX_CHAT_IMAGE_WIDTH,
    marginTop: 6,
    marginBottom: 2,
  },
  imageMessageWrapperOther: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  imageMessageWrapperCurrent: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  imageMetaContainer: {
    marginTop: 6,
    alignSelf: 'stretch',
  },
  imageMetaLeft: {
    alignItems: 'flex-start',
  },
  imageMetaRight: {
    alignItems: 'flex-end',
  },
  messageTime: {
    fontSize: 11,
    color: colors.grayAlpha40,
    marginLeft: 0,
  },
  currentUserTime: {
    fontSize: 11,
    color: colors.grayAlpha40,
    textAlign: 'right',
  },
  senderInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  senderAvatarContainer: {
    marginRight: 10,
  },
  senderAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  messageContentContainer: {
    flex: 1,
  },
  senderName: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  readStatus: {
    fontSize: 10,
    color: colors.grayAlpha40,
    marginBottom: 2,
  },
  timeTextHorizontal: {
    fontSize: 11,
    color: colors.grayAlpha40,
  },
  // リアクション関連のスタイル
  selectedReactionItem: {
    backgroundColor: colors.primary + '20', // 半透明の背景色
    borderRadius: 8,
  },
  reactionRemoveItem: {
    backgroundColor: '#FF3B3020', // 半透明の赤い背景色
    borderRadius: 8,
  },
  reactionRemoveLabel: {
    color: '#FF3B30',
    fontWeight: 'bold',
  },
  // リアクション表示用のスタイル
  reactionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
    marginHorizontal: 8,
  },
  reactionBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 4,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  userReactedBubble: {
    backgroundColor: colors.primary + '20',
    borderColor: colors.primary,
  },
  reactionEmoji: {
    fontSize: 16,
  },
  reactionCount: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
    fontWeight: '500',
  },
  userReactionCount: {
    color: colors.primary,
    fontWeight: 'bold',
  },
  // メニューコンテナ（2行表示用）
  menuContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    borderWidth: __DEV__ ? 3 : 0,
    borderColor: __DEV__ ? '#ff0000' : 'transparent',
    backgroundColor: __DEV__ ? 'rgba(255, 0, 0, 0.2)' : 'transparent',
    ...__DEV__ && {
      shadowColor: '#0000ff',
      shadowOffset: { width: 5, height: 5 },
      shadowOpacity: 0.8,
      shadowRadius: 10,
    },
  },
  // 小さなリアクション表示用のスタイル（送信日時サイズ）
  reactionsContainerSmall: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 2,
    marginHorizontal: 0,
  },
  reactionBubbleSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 1,
    marginRight: 3,
    marginBottom: 2,
    borderWidth: 0.5,
    borderColor: '#E0E0E0',
  },
  userReactedBubbleSmall: {
    backgroundColor: colors.primary + '20',
    borderColor: colors.primary,
  },
  reactionEmojiSmall: {
    fontSize: 11, // 送信日時と同じサイズ
  },
  reactionCountSmall: {
    fontSize: 9,
    color: '#666',
    marginLeft: 2,
    fontWeight: '500',
  },
  userReactionCountSmall: {
    color: colors.primary,
    fontWeight: 'bold',
  },
  // リアクション詳細モーダル用のスタイル
  reactionDetailOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  reactionDetailContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    minWidth: 280,
    maxWidth: 350,
    maxHeight: 400,
  },
  reactionDetailHeader: {
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  reactionDetailEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  reactionDetailTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  reactionDetailContent: {
    maxHeight: 250,
  },
  reactionUserItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  reactionUserInfo: {
    flex: 1,
  },
  reactionUserName: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  reactionDetailCloseButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginTop: 16,
  },
  reactionDetailCloseText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  readStatusModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  readStatusModalContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    minWidth: 280,
    maxWidth: 350,
    maxHeight: 400,
  },
  readStatusHeader: {
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  readStatusTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  readStatusCloseButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginTop: 16,
  },
  readStatusCloseText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  readStatusLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  readStatusLoadingText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  readStatusContent: {
    flex: 1,
    marginTop: 16,
  },
  readStatusStats: {
    alignItems: 'center',
    marginBottom: 16,
  },
  readStatusStatsText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  readStatusSection: {
    marginBottom: 16,
  },
  readStatusSectionTitle: {
    fontSize: 14,
    color: '#333',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  readStatusUserItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  readStatusUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  readStatusUserAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    marginRight: 8,
  },
  readStatusUserName: {
    fontSize: 12,
    color: '#333',
  },
  readStatusTime: {
    fontSize: 10,
    color: '#999',
  },
  readStatusError: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  readStatusErrorText: {
    fontSize: 14,
    color: '#FF3B30',
    fontWeight: 'bold',
  },
});
