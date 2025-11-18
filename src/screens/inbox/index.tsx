import React from 'react';
import {Text, StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {colors} from '../../constants/colors';
import SearchField from '../../components/fields/SearchField';
import SubSections from '../../components/sections/bulletinBoard/SubSections';
import ChatWrapper from '../../components/sections/inbox/ChatWrapper';
import AddContact from '../../components/sections/inbox/AddContact';
import {useFocusEffect, useNavigation, useIsFocused, useRoute} from '@react-navigation/native';
import {GetUnifiedChatsApi} from '../../api/chatApi';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useUnreadMessage } from '../../context/UnreadMessage';
import GroupChatWrapper from '../../components/sections/inbox/GroupChatWrapper';
import CombinedChatWrapper from '../../components/sections/inbox/CombinedChatWrapper';
import { GroupChatInfo } from '../../types/groupChat';
import { hiddenGroupsManager } from '../../utils/hiddenGroupsStorage';
type RootStackParamList = {
  AddChat: undefined;
  chat: {
    chatId: string;
    receiverId: string;
    receiverName: string;
    receiverImage: string;
    device_id: string;
    lastSeen?: string;
  };
  inbox: {
    initialTab?: string;
  };
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const options = [
  {
    id: 0,
    title: 'すべて',
    value: 'all_combined',
  },
  {
    id: 1,
    title: 'メンバー',
    value: 'user',
  },
  {
    id: 2,
    title: '店舗',
    value: 'all',
  },
  {
    id: 3,
    title: 'グループ',
    value: 'group',
  },
];

interface User {
  _id: string;
  firstName: string;
  lastName: string;
  profilePicture: string;
}

interface Chat {
  _id: string;
  users: User[];
  createdAt: string;
  updatedAt: string;
  __v: number;
  unReadMessageCount: number;
  lastMessage?: {
    content: string;
    createdAt: string;
  };
}

// 未使用のinterfaceをコメントアウト
// interface Message {
//   _id: string;
//   content: string;
//   sender: {
//     _id: string;
//   };
//   conversationId: string;
//   createdAt: string;
// }

// interface SocketError {
//   message: string;
//   description?: string;
// }

// interface RootState {
//   user: {
//     user: {
//       role: string;
//       _id: string;
//     };
//   };
// }

const Inbox = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute();
  const isFocused = useIsFocused();

  const [search, setSearch] = React.useState<string>('');
  const [loading, setLoading] = React.useState<boolean>(false);
  const [chats, setChats] = React.useState<Chat[]>([]);
  const [groupChats, setGroupChats] = React.useState<GroupChatInfo[]>([]);
  const [combinedChats, setCombinedChats] = React.useState<any[]>([]);
  const [selectedOption, setSelectedOption] = React.useState<any>(options[0]);
  const [searchFocused, setSearchFocused] = React.useState<boolean>(false);
  const { userCount } = useUnreadMessage();
  const [newMessage, setNewMessage] = React.useState<boolean>(false);
  const [hiddenGroups, setHiddenGroups] = React.useState<string[]>([]);

  // RouteパラメータからinitialTabを取得してタブを自動切り替え
  React.useEffect(() => {
    const params = route.params as { initialTab?: string } | undefined;
    if (params?.initialTab) {
      const targetOption = options.find(option => option.value === params.initialTab);
      if (targetOption) {
        setSelectedOption(targetOption);
      }
    }
  }, [route.params]);

  // 非表示グループリストを読み込み
  React.useEffect(() => {
    const loadHiddenGroups = async () => {
      try {
        const hidden = await hiddenGroupsManager.getHiddenGroups();
        setHiddenGroups(hidden);
      } catch (error) {
        console.error('Error loading hidden groups:', error);
      }
    };
    loadHiddenGroups();
  }, []);

  const fetchData = React.useCallback(async () => {
    try {
        console.log("=== Inbox fetchData Debug (Optimized) ===");
        console.log("selectedOption:", selectedOption);
        console.log("search:", search);
        
        setLoading(true);
        
        // タブ切り替え時に全てのステートをクリア
        setChats([]);
        setGroupChats([]);
        setCombinedChats([]);

        // 統合APIを使用して1回のAPI呼び出しでデータを取得
        let chatType = selectedOption.value;
        let roleFilter = '';

        // タブの種類に応じてパラメータを設定
        if (selectedOption.value === 'user') {
          // メンバータブ
          chatType = 'user';
          roleFilter = 'user';
        } else if (selectedOption.value === 'all') {
          // 店舗タブ
          chatType = 'store';
          roleFilter = 'store';
        } else if (selectedOption.value === 'group') {
          // グループタブ
          chatType = 'group';
        } else if (selectedOption.value === 'all_combined') {
          // すべてタブ
          chatType = 'all_combined';
        }

        console.log("Calling unified API with params:", { chatType, roleFilter, search });
        
        const res = await GetUnifiedChatsApi(chatType, search, roleFilter);
        
        console.log("Unified API response:", {
          success: !!res.data,
          dataLength: res.data?.length || 0,
          metadata: res.metadata
        });



        // fetchData内で最新の非表示リストを取得
        const currentHidden = await hiddenGroupsManager.getHiddenGroups();
        console.log("Hidden groups list:", currentHidden);

        if (selectedOption.value === 'all_combined') {
          // すべてタブ: 統合データをフィルタリングして設定
          console.log("=== Filtering Debug ===");
          console.log("Raw data sample:", res.data?.slice(0, 2));
          
          const filteredData = (res.data || []).filter((item: any) => {
            console.log(`Item ${item._id}: chatType=${item.chatType}, type=${item.type}, isGroupChat=${item.isGroupChat}`);
            
            // グループチャットかどうかの判定
            const isGroupChat = item && 'isGroupChat' in item && item.isGroupChat;
            
            if (isGroupChat) {
              const isHidden = currentHidden.includes(item._id);
              console.log(`Group ${item._id} is hidden: ${isHidden}, will be filtered out: ${isHidden}`);
              return !isHidden; // 非表示でない場合のみ表示
            }
            console.log(`Personal chat ${item._id} - keeping in list`);
            return true; // 個人チャットはそのまま表示
          });
          setCombinedChats(filteredData);
          console.log("Combined chats state updated:", {
            totalCount: filteredData.length,
            filtered: res.data?.length - filteredData.length,
            metadata: res.metadata
          });
        } else if (selectedOption.value === 'group') {
          // グループタブ: 非表示グループを除外
          const filteredGroups = (res.data || []).filter((group: GroupChatInfo) => {
            const isHidden = currentHidden.includes(group._id);
            console.log(`Group ${group._id} (${group.name}) - Hidden: ${isHidden}`);
            return !isHidden;
          });
          setGroupChats(filteredGroups);
          console.log("Group chats state updated with length:", filteredGroups.length, "Total groups:", res.data?.length, "Hidden count:", currentHidden.length);
        } else {
          // 個人チャットタブ（メンバー/店舗）
          setChats(res.data || []);
          console.log("Personal chats state updated with length:", res.data?.length || 0);
        }

        // ステートを更新（UIのリフレッシュ用）
        setHiddenGroups(currentHidden);
        
        setNewMessage(false);
    } catch (error) {
      console.error('Error fetching chats:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedOption, search]);

  useFocusEffect(
    React.useCallback(() => {
      if (isFocused) {
        fetchData();
      }
    }, [isFocused, fetchData])
  );

  React.useEffect(() => {
    if (userCount > 0) {
      setNewMessage(true);
      const updateSpecificChat = async () => {
        try {
          // 統合APIを使用して未読メッセージ更新
          let chatType = selectedOption.value;
          let roleFilter = '';

          if (selectedOption.value === 'user') {
            chatType = 'user';
            roleFilter = 'user';
          } else if (selectedOption.value === 'all') {
            chatType = 'store';
            roleFilter = 'store';
          } else if (selectedOption.value === 'group') {
            chatType = 'group';
          } else if (selectedOption.value === 'all_combined') {
            chatType = 'all_combined';
          }

          const res = await GetUnifiedChatsApi(chatType, search, roleFilter);
          const updatedChats = res.data || [];

          // 新しいメッセージでグループが再表示される可能性があるので、非表示リストを再読み込み
          const currentHidden = await hiddenGroupsManager.getHiddenGroups();
          
          // 新しいメッセージが届いたグループで非表示を解除
          const groupsWithNewMessages = updatedChats.filter((item: any) => {
            const isGroupChat = item && 'isGroupChat' in item && item.isGroupChat;
            return isGroupChat && 
                   item.unreadCount > 0 &&
                   currentHidden.includes(item._id);
          });

          // 非表示を解除
          for (const group of groupsWithNewMessages) {
            await hiddenGroupsManager.showGroup(group._id);
            console.log(`Group ${group._id} (${group.name || 'Unknown Group'}) unhidden due to new message`);
          }

          // 非表示リストを再読み込み
          const finalHidden = await hiddenGroupsManager.getHiddenGroups();

          if (selectedOption.value === 'all_combined') {
            // すべてタブ: グループチャットをフィルタリング
            const filteredData = updatedChats.filter((item: any) => {
              const isGroupChat = item && 'isGroupChat' in item && item.isGroupChat;
              if (isGroupChat) {
                return !finalHidden.includes(item._id);
              }
              return true;
            });
            setCombinedChats(filteredData);
          } else if (selectedOption.value === 'group') {
            // グループタブ: 非表示グループを除外
            const filteredGroups = updatedChats.filter((group: GroupChatInfo) => {
              return !finalHidden.includes(group._id);
            });
            setGroupChats(filteredGroups);
          } else {
            setChats(updatedChats);
          }

          // ステートを更新（UIのリフレッシュ用）
          setHiddenGroups(finalHidden);
        } catch (error) {
          console.error('Error updating specific chat:', error);
        }
      };
      updateSpecificChat();
    }
  }, [userCount, selectedOption.value, search]);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle tab change
  const handleTabChange = async(option: any) => {
    // タブ切り替え時に即座に全ステートをクリアして、前のタブのデータが表示されないようにする
    setChats([]);
    setGroupChats([]);
    setCombinedChats([]);
    setSelectedOption(option);
  };

  const handleSearch = (text: string) => {
    setSearch(text);
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.text}>チャット</Text>

      {/* searchbar */}
      <SearchField
        placeholder="検索"
        onChangeText={handleSearch}
        value={search}
        isfocused={searchFocused}
        setIsFocused={setSearchFocused}
      />

      <SubSections
        options={options}
        selected={selectedOption}
        setSelected={handleTabChange}
      />

      {selectedOption.value === 'all_combined' ? (
        <CombinedChatWrapper 
          data={combinedChats} 
          loading={loading} 
          setData={setCombinedChats} 
          newMessage={newMessage} 
          setNewMessage={setNewMessage} 
          onRefreshHiddenGroups={async () => {
            const hidden = await hiddenGroupsManager.getHiddenGroups();
            setHiddenGroups(hidden);
          }}
        />
      ) : selectedOption.value === 'group' ? (
        <GroupChatWrapper 
          data={groupChats} 
          loading={loading} 
          setData={setGroupChats} 
          newMessage={newMessage} 
          setNewMessage={setNewMessage} 
          onRefreshHiddenGroups={async () => {
            const hidden = await hiddenGroupsManager.getHiddenGroups();
            setHiddenGroups(hidden);
          }}
        />
      ) : (
        <ChatWrapper 
          data={chats} 
          loading={loading} 
          setData={setChats} 
          newMessage={newMessage} 
          setNewMessage={setNewMessage} 
        />
      )}
      
      <AddContact onPress={() => navigation.navigate('AddChat')} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    flex: 1,
    flexDirection: 'column',
    backgroundColor: colors.background,
  },
  text: {
    fontSize: 24,
    marginBottom: 16,
    fontWeight: 'bold',
    paddingHorizontal: 24,
  },

});

export default Inbox;
