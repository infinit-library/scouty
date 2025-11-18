import React, { useEffect } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { useSelector } from 'react-redux';
import { GetAllChatsApi } from '../api/chatApi';
import { getWebSocketManager, ConnectionState, WebSocketManagerEvents } from '../utils/WebSocketManager';
import { getToken, hasValidSession } from '../redux/slices/userSlice';
import { SOCKET_HOSTNAME } from '../../config';
import { shouldShowClockInReminder } from '../utils/popupManager';
import StoreInfo from '../screens/store-info';
import Inbox from '../screens/inbox';
import BulletinBoard from '../screens/bulletin-board';
import Memo from '../screens/memo';
import Records from '../screens/records';
import Settings from '../screens/settings';
import { colors } from '../constants/colors';
import { TabIcons } from '../constants/Icons';
import { useUnreadMessage } from '../context/UnreadMessage';
import ClockInReminderPopup from '../components/common/ClockInReminderPopup';
import { getTodayAttendanceApi } from '../api/AttendanceApi';

const Tab = createBottomTabNavigator();

interface Chat {
  _id: string;
  unReadMessageCount: number;
}

interface RootState {
  user: {
    user: {
      role: string;
      _id: string;
    };
  };
}

interface Message {
  _id: string;
  content: string;
  sender: {
    _id: string;
  };
  conversationId: string;
}

const getTabIcon = (name: string, focused: boolean) => {
  if (focused) {
    if (name === 'store') return <TabIcons.HomeActive />;
    else if (name === 'chat') return <TabIcons.ChatActive />;
    else if (name === 'bulletin-board') return <TabIcons.BulletinActive />;
    else if (name === 'note-text') return <TabIcons.MemoActive />;
    else if (name === 'clipboard-text') return <TabIcons.RecordActive />;
    else if (name === 'cog') return <TabIcons.SettingsActive />;
  } else {
    if (name === 'store') return <TabIcons.Home />;
    else if (name === 'chat') return <TabIcons.Chat />;
    else if (name === 'bulletin-board') return <TabIcons.Bulletin />;
    else if (name === 'note-text') return <TabIcons.Memo />;
    else if (name === 'clipboard-text') return <TabIcons.Record />;
    else if (name === 'cog') return <TabIcons.Settings />;
  }

  return null;
};

const TabIcon = ({
  name,
  focused,
  badge,
}: {
  name: string;
  focused: boolean;
  badge?: number;
}) => (
  <View style={styles.iconContainer}>
    {getTabIcon(name, focused)}

    {/* add a dot ad the bottom of the selected option */}
    {focused ? (
      <View
        style={{
          width: 4,
          height: 4,
          marginTop: 8,
          borderRadius: 100,
          backgroundColor: colors.primary,
        }}
      />
    ) : <View
      style={{
        width: 4,
        height: 4,
        marginTop: 8,
        borderRadius: 100,
        backgroundColor: "transparent",
      }}
    />}

    {/* add a badge if there is one */}
    {badge ? (
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{badge}</Text>
      </View>
    ) : null}
  </View>
);

const BottomTabs = () => {
  const user = useSelector((state: RootState) => state.user.user);
  const [unreadCount, setUnreadCount] = React.useState(0);
  // UniqueID for BottomTabs WebSocket event listeners
  const listenerIdRef = React.useRef(`bottomtabs_${Date.now()}`);
  const { setUnreadMessages } = useUnreadMessage();
  const { setUserCount } = useUnreadMessage();
  const [showClockInReminder, setShowClockInReminder] = React.useState(false);
  const [isExtendedHours, setIsExtendedHours] = React.useState(false);
  
  // 重複API呼び出し防止のためのref
  const isFetchingUnreadRef = React.useRef(false);
  const lastFetchUnreadTimeRef = React.useRef(0);

  useEffect(() => {
    const checkClockInReminder = async () => {
      try {
        // First check if user is authenticated
        const isAuthenticated = await hasValidSession();
        if (!isAuthenticated) {
          console.log('User not authenticated, not showing popup');
          setShowClockInReminder(false);
          return;
        }

        console.log('Checking if should show clock-in reminder...');
        const shouldShow = await shouldShowClockInReminder();
        console.log('Should show clock-in reminder:', shouldShow);

        if (shouldShow) {
          // Check if it's an extended hours case
          const attendanceResponse = await getTodayAttendanceApi();
          if (attendanceResponse.success && attendanceResponse.data && attendanceResponse.data.length > 0) {
            const todayAttendance = attendanceResponse.data[0];
            if (todayAttendance.ClockIn && !todayAttendance.ClockOut) {
              const clockInTime = new Date(todayAttendance.ClockIn);
              const hoursSinceClockIn = (new Date().getTime() - clockInTime.getTime()) / (1000 * 60 * 60);
              setIsExtendedHours(hoursSinceClockIn >= 10);
            }
          }
        }

        setShowClockInReminder(shouldShow);
      } catch (error) {
        console.error('Error checking clock-in reminder:', error);
      }
    };

      checkClockInReminder();
  }, []);

  const fetchUnreadCount = React.useCallback(async (retryCount = 0) => {
    const maxRetries = 2;
    const retryDelay = 3000; // 3秒待機
    const now = Date.now();
    
    // 2秒以内の重複呼び出しを防ぐ
    if (now - lastFetchUnreadTimeRef.current < 2000) {
      console.log('🚫 BottomTabs: fetchUnreadCount - 重複呼び出しをスキップ');
      return;
    }

    // 現在処理中の場合はスキップ
    if (isFetchingUnreadRef.current) {
      console.log('🚫 BottomTabs: fetchUnreadCount - 既に処理中のため、スキップ');
      return;
    }
    
    try {
      isFetchingUnreadRef.current = true;
      lastFetchUnreadTimeRef.current = now;
      
      console.log("📊 BottomTabs: fetchUnreadCount - attempt:", retryCount + 1);
      const startTime = Date.now();
      
      const res = await GetAllChatsApi('all', '');
      const duration = Date.now() - startTime;
      
      console.log(`✅ BottomTabs: fetchUnreadCount completed in ${duration}ms`);
      
      const totalUnread = res.data.reduce((sum: number, chat: Chat) => {
        const count = chat.unReadMessageCount || 0;
        return sum + count;
      }, 0);
      const unreadChats = res.data.filter((chat: Chat) => chat.unReadMessageCount > 0);
      setUnreadMessages(unreadChats)  
      setUserCount(totalUnread)
      setUnreadCount(totalUnread);
  
    } catch (error: any) {
      console.error(`❌ BottomTabs: Error fetching unread count (attempt ${retryCount + 1}):`, error);
      
      // タイムアウトエラーの場合、リトライを実行
      if (retryCount < maxRetries && (error?.message?.includes('timeout') || error?.code === 'ECONNABORTED')) {
        console.log(`🔄 BottomTabs: Retrying fetchUnreadCount in ${retryDelay}ms... (${retryCount + 1}/${maxRetries})`);
        setTimeout(() => {
          fetchUnreadCount(retryCount + 1);
        }, retryDelay);
      } else {
        console.error('❌ BottomTabs: All retry attempts failed for fetchUnreadCount');
      }
    } finally {
      isFetchingUnreadRef.current = false;
    }
  }, [setUnreadMessages, setUserCount, setUnreadCount]);

  React.useEffect(() => {
    const setupSocket = async () => {
      try {
        const token = await getToken();
        if (!token) {
          console.error('No auth token available');
          return;
        }

        const wsManager = getWebSocketManager();
        const listenerId = listenerIdRef.current;

        // Remove existing event listeners for BottomTabs
        wsManager.removeEventListeners(listenerId);

        // Update WebSocket configuration
        console.log('🔧 [BottomTabs] token:', token);
        wsManager.updateConfig(SOCKET_HOSTNAME, token);

        // Create WebSocketManager event handlers
        const webSocketEvents: WebSocketManagerEvents = {
          onStateChange: (state: ConnectionState) => {
            // Handle connection state changes if needed
            console.log('BottomTabs WebSocket state:', state);
          },
          
          onConnect: (_socket) => {
            console.log('Socket connected in BottomTabs');
          },

          onDisconnect: (reason: string) => {
            console.log('Socket disconnected in BottomTabs:', reason);
          },

          onError: (error: Error) => {
            console.log('Socket error in BottomTabs:', error);
          }
        };

        // Add event listeners
        wsManager.addEventListeners(listenerId, webSocketEvents);

        // Set up message handler on the socket directly
        const socket = wsManager.getSocket();
        if (socket) {
          socket.on('messageReceived', (message: Message) => {
            console.log("Socket message received:", message);
            if (message.sender._id !== user._id) {
              console.log("Processing message from other user");
              setUnreadMessages((prev: Message[]) => [...prev, message]);
            }
          });
        }

        // Connect if not already connected
        await wsManager.connect();

      } catch (error) {
        console.error('Error setting up socket:', error);
      }
    };

    setupSocket();
    fetchUnreadCount();

    // Set up an interval to refresh the unread count every 15 seconds (reduced from 6 seconds)
    const interval = setInterval(() => fetchUnreadCount(0), 15000);

    const listenerId = listenerIdRef.current;
    
    return () => {
      const wsManager = getWebSocketManager();
      wsManager.removeEventListeners(listenerId);
      
      // Remove specific message handler
      const socket = wsManager.getSocket();
      if (socket) {
        socket.off('messageReceived');
      }
      
      clearInterval(interval);
    };
  }, [user._id, fetchUnreadCount, setUnreadMessages]);

  return (
    <>
    <Tab.Navigator
      screenOptions={{
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: true,
        tabBarActiveTintColor: colors.darkBlue,
        tabBarInactiveTintColor: '#666',
        headerShown: false,
      }}>
      <Tab.Screen
        name="StoreInfo"
        component={StoreInfo}
        options={{
          tabBarShowLabel: false,
          tabBarIcon: ({ focused }) => <TabIcon name="store" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Chat"
        component={Inbox}
        options={{
          tabBarShowLabel: false,
          tabBarIcon: ({ focused }) => (
            <TabIcon name="chat" focused={focused} badge={unreadCount > 0 ? unreadCount : undefined} />
          ),
        }}
      />

      {
        // only user.role 'user' or 'admin' can see the bulletin board
        user.role === 'user' || user.role === 'admin' ? (
          <Tab.Screen
            name="BulletinBoard"
            component={BulletinBoard}
            options={{
              tabBarShowLabel: false,
              tabBarLabel: '掲示板',
              tabBarIcon: ({ focused }) => (
                <TabIcon name="bulletin-board" focused={focused} />
              ),
            }}
          />
        ) : null
      }

      <Tab.Screen
        name="Memo"
        component={Memo}
        options={{
          tabBarShowLabel: false,
          tabBarLabel: 'メモ',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="note-text" focused={focused} />
          ),
        }}
      />
      {
        user.role === 'user' || user.role === 'admin' ? (
          <Tab.Screen
          name="Records"
          component={Records}
          options={{
            tabBarShowLabel: false,
            tabBarLabel: '記録',
            tabBarIcon: ({ focused }) => (
              <TabIcon name="clipboard-text" focused={focused} />
            ),
          }}
          />
        ) : null
      }
      <Tab.Screen
        name="Settings"
        component={Settings}
        options={{
          tabBarShowLabel: false,
          tabBarLabel: '設定',
          tabBarIcon: ({ focused }) => <TabIcon name="cog" focused={focused} />,
        }}
      />
    </Tab.Navigator>
    <ClockInReminderPopup
            visible={showClockInReminder}
            onClose={() => setShowClockInReminder(false)}
            isExtendedHours={isExtendedHours}
          />
    </>
);
};

const styles = StyleSheet.create({
  tabBar: {
    height: Platform.OS === 'ios' ? 80 : 60,
    paddingBottom: 5,
    paddingTop: 12,
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    position: 'absolute',
    right: -6,
    top: -4,
    backgroundColor: colors.red,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default BottomTabs;
