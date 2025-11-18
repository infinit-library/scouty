import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../../constants/colors';
import { Icons } from '../../constants/Icons';
import { images } from '../../constants/images';
import { GetAllContactsApi, CreateGroupChatApi } from '../../api/chatApi';

interface User {
  _id: string;
  firstName: string;
  lastName: string;
  profilePicture?: string;
  role?: string;
}

interface CreateGroupChatProps {
  onGroupCreated?: (groupId: string) => void;
  onClose?: () => void;
  route?: {
    params?: {
      preSelectedContacts?: User[];
    };
  };
}

const CreateGroupChat: React.FC<CreateGroupChatProps> = ({ onGroupCreated, onClose, route }) => {
  const navigation = useNavigation();
  
  // プリセレクトされたコンタクトから初期選択を設定
  const preSelectedContacts = route?.params?.preSelectedContacts || [];
  const preSelectedIds = preSelectedContacts.map(contact => contact._id);
  
  // State
  const [groupName, setGroupName] = useState('');
  const [description, setDescription] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>(preSelectedIds);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [search, setSearch] = useState('');

  const loadUsers = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await GetAllContactsApi('all', search);
      setUsers(response.data || []);
    } catch (error) {
      console.error('Error loading users:', error);
      Alert.alert('エラー', 'ユーザーの読み込みに失敗しました');
    } finally {
      setIsLoading(false);
    }
  }, [search]);

  // Load users on component mount
  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const toggleUserSelection = (userId: string) => {
    setSelectedUsers(prev => {
      if (prev.includes(userId)) {
        return prev.filter(id => id !== userId);
      } else {
        return [...prev, userId];
      }
    });
  };

  const handleCreateGroup = async () => {
    // Validation
    if (!groupName.trim()) {
      Alert.alert('エラー', 'グループ名を入力してください');
      return;
    }

    if (selectedUsers.length === 0) {
      Alert.alert('エラー', 'メンバーを1人以上選択してください');
      return;
    }

    if (selectedUsers.length > 99) {
      Alert.alert('エラー', 'メンバーは最大100人まで選択できます');
      return;
    }

    try {
      setIsCreating(true);
      
      const groupData = {
        name: groupName.trim(),
        description: description.trim() || undefined,
        memberIds: selectedUsers,
      };

      const response = await CreateGroupChatApi(groupData);
      
      Alert.alert(
        '成功', 
        `グループ「${response.data.name}」が作成されました。\nあなたも自動的にメンバーに追加されています。`,
        [
          {
            text: 'OK',
            onPress: () => {
              if (onGroupCreated) {
                onGroupCreated(response.data._id);
              }
              
              if (onClose) {
                onClose();
              }
              
              // 受信箱（チャット一覧）に遷移し、グループタブに切り替え
              (navigation as any).navigate('main', { 
                screen: 'inbox',
                params: { initialTab: 'group' }
              });
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error creating group:', error);
      Alert.alert('エラー', 'グループの作成に失敗しました');
    } finally {
      setIsCreating(false);
    }
  };

  const renderUserItem = ({ item }: { item: User }) => {
    const isSelected = selectedUsers.includes(item._id);
    
    return (
      <TouchableOpacity
        style={[styles.userItem, isSelected && styles.selectedUserItem]}
        onPress={() => toggleUserSelection(item._id)}
      >
        <Image
          source={item.profilePicture ? { uri: item.profilePicture } : images.personBgGray as any}
          style={styles.userAvatar}
        />
        <View style={styles.userInfo}>
          <Text style={styles.userName}>
                                {item.displayName || `${item.firstName || ''} ${item.lastName || ''}`.trim() || 'ユーザー'}
          </Text>
          {item.role && (
            <Text style={styles.userRole}>{item.role}</Text>
          )}
        </View>
        {isSelected && (
          <View style={styles.checkIcon}>
            <Text style={styles.checkMark}>✓</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => onClose ? onClose() : navigation.goBack()}
          style={styles.backButton}
        >
          <Icons.Back />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>グループ作成</Text>
        <TouchableOpacity
          onPress={handleCreateGroup}
          disabled={isCreating || !groupName.trim() || selectedUsers.length === 0}
          style={[
            styles.createButton,
            (isCreating || !groupName.trim() || selectedUsers.length === 0) && styles.createButtonDisabled
          ]}
        >
          {isCreating ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.createButtonText}>作成</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Group Info Section */}
      <View style={styles.groupInfoSection}>
        <TextInput
          style={styles.groupNameInput}
          placeholder="グループ名を入力"
          value={groupName}
          onChangeText={setGroupName}
          maxLength={50}
          placeholderTextColor={colors.grayAlpha40}
        />
        <TextInput
          style={styles.descriptionInput}
          placeholder="グループの説明（オプション）"
          value={description}
          onChangeText={setDescription}
          maxLength={200}
          multiline
          numberOfLines={3}
          placeholderTextColor={colors.grayAlpha40}
        />
        <Text style={styles.selectedCount}>
          選択中: {selectedUsers.length}人
        </Text>
      </View>

      {/* Search */}
      <View style={styles.searchSection}>
        <TextInput
          style={styles.searchInput}
          placeholder="メンバーを検索"
          value={search}
          onChangeText={setSearch}
          placeholderTextColor={colors.grayAlpha40}
        />
      </View>

      {/* User List */}
      <View style={styles.userListSection}>
        <Text style={styles.sectionTitle}>メンバーを選択</Text>
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>ユーザーを読み込み中...</Text>
          </View>
        ) : (
          <FlatList
            data={users}
            renderItem={renderUserItem}
            keyExtractor={(item) => item._id}
            style={styles.userList}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: colors.grayAlpha10,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.grayAlpha100,
  },
  createButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 60,
    alignItems: 'center',
  },
  createButtonDisabled: {
    backgroundColor: colors.grayAlpha40,
  },
  createButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  groupInfoSection: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.grayAlpha10,
  },
  groupNameInput: {
    borderWidth: 1,
    borderColor: colors.grayAlpha20,
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.grayAlpha100,
    marginBottom: 15,
  },
  descriptionInput: {
    borderWidth: 1,
    borderColor: colors.grayAlpha20,
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.grayAlpha100,
    marginBottom: 15,
    textAlignVertical: 'top',
  },
  selectedCount: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
  },
  searchSection: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: colors.grayAlpha20,
    borderRadius: 25,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.grayAlpha100,
  },
  userListSection: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.grayAlpha80,
    marginBottom: 15,
  },
  userList: {
    flex: 1,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
    marginBottom: 5,
  },
  selectedUserItem: {
    backgroundColor: colors.primary + '20',
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.grayAlpha100,
  },
  userRole: {
    fontSize: 12,
    color: colors.grayAlpha60,
    marginTop: 2,
  },
  checkIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: {
    color: colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: colors.grayAlpha60,
  },
});

export default CreateGroupChat; 