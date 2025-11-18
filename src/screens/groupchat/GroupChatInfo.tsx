import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  FlatList,
  Alert,
  ActivityIndicator,
  RefreshControl,
  ActionSheetIOS,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { colors } from '../../constants/colors';
import { Icons } from '../../constants/Icons';
import { images } from '../../constants/images';
import { 
  GetGroupChatDetailsApi, 
  UpdateGroupChatApi, 
  RemoveGroupMemberApi,
  LeaveGroupChatApi,
  DeleteGroupChatApi,
  AddGroupMembersApi 
} from '../../api/chatApi';
import { hiddenGroupsManager } from '../../utils/hiddenGroupsStorage';
import { useSelector } from 'react-redux';
import { launchImageLibrary, ImagePickerResponse, MediaType } from 'react-native-image-picker';
import axiosClient from '../../../AxiosClient';

interface GroupBasicInfo {
  _id: string;
  name: string;
  description?: string;
  avatar?: string;
  memberCount: number;
  maxMembers: number;
  createdAt: string;
  createdBy: {
    _id: string;
    firstName: string;
    lastName: string;
    displayName?: string;
    profilePicture?: string;
  };
}

interface GroupMemberInfo {
  user: {
    _id: string;
    firstName: string;
    lastName: string;
    displayName?: string;
    profilePicture?: string;
    lastSeen?: string;
    role?: string;
  };
  role: 'admin' | 'member';
  joinedAt: string;
}

interface GroupChatInfoParams {
  groupChatId: string;
  groupInfo?: any;
}

type GroupChatInfoRouteProp = RouteProp<
  Record<string, GroupChatInfoParams>,
  string
>;

const GroupChatInfo: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<GroupChatInfoRouteProp>();
  const { groupChatId } = route.params;
  
  const currentUser = useSelector((state: any) => state.user.user);
  
  const [groupInfo, setGroupInfo] = useState<GroupBasicInfo | null>(null);
  const [members, setMembers] = useState<GroupMemberInfo[]>([]);
  const [userRole, setUserRole] = useState<'creator' | 'admin' | 'member'>('member');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [editedDescription, setEditedDescription] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [selectedAvatarUri, setSelectedAvatarUri] = useState<string | null>(null);

  // グループ詳細情報を取得
  const loadGroupDetails = useCallback(async () => {
    try {
      setLoading(true);
      const response = await GetGroupChatDetailsApi(groupChatId);
      
      if (response?.success && response?.data) {
        const groupData = response.data;
        setGroupInfo({
          _id: groupData._id,
          name: groupData.name,
          description: groupData.description,
          avatar: groupData.avatar,
          memberCount: groupData.users?.length || 0,
          maxMembers: groupData.maxMembers || 100,
          createdAt: groupData.createdAt,
          createdBy: groupData.createdBy || { _id: '', firstName: '不明', lastName: '' }
        });

        // メンバー情報を整理
        const membersList = (groupData.users || []).map((user: any) => ({
          user: {
            _id: user._id,
            firstName: user.firstName || '不明',
            lastName: user.lastName || '',
            displayName: user.displayName,
            profilePicture: user.profilePicture,
            lastSeen: user.lastSeen,
            role: user.role
          },
          role: groupData.admins?.includes(user._id) ? 'admin' : 'member',
          joinedAt: user.joinedAt || groupData.createdAt
        }));
        setMembers(membersList);

        // 現在のユーザーの権限を確認
        const isCreator = groupData.createdBy?._id === currentUser?._id;
        const isAdmin = groupData.admins?.includes(currentUser?._id);
        const newUserRole = isCreator ? 'creator' : isAdmin ? 'admin' : 'member';
        setUserRole(newUserRole);
        
        console.log('=== 権限チェック結果 ===');
        console.log('currentUser._id:', currentUser?._id);
        console.log('groupData.createdBy._id:', groupData.createdBy?._id);
        console.log('groupData.admins:', groupData.admins);
        console.log('isCreator:', isCreator);
        console.log('isAdmin:', isAdmin);
        console.log('設定された権限:', newUserRole);

        // 編集用の初期値を設定
        setEditedName(groupData.name || '');
        setEditedDescription(groupData.description || '');
      }
    } catch (error) {
      console.error('Error loading group details:', error);
      Alert.alert('エラー', 'グループ情報の取得に失敗しました');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [groupChatId, currentUser?._id]);

  useEffect(() => {
    loadGroupDetails();
  }, [loadGroupDetails]);

  // デバッグ: ユーザー権限とボタン表示条件をログ出力
  useEffect(() => {
    console.log('=== メンバーセクション表示条件 ===');
    console.log('userRole:', userRole);
    console.log('userRole === "creator":', userRole === 'creator');
    console.log('userRole === "admin":', userRole === 'admin');
    console.log('ボタンを表示するか:', (userRole === 'creator' || userRole === 'admin'));
    console.log('members.length:', members.length);
  }, [userRole, members.length]);

  // リフレッシュ処理
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadGroupDetails();
  }, [loadGroupDetails]);

  // グループ情報の保存
  const handleSaveBasicInfo = async () => {
    if (!editedName.trim()) {
      Alert.alert('エラー', 'グループ名を入力してください');
      return;
    }

    try {
      const updateData = {
        name: editedName.trim(),
        description: editedDescription.trim()
      };

      await UpdateGroupChatApi(groupChatId, updateData);
      
      setGroupInfo(prev => prev ? {
        ...prev,
        name: editedName.trim(),
        description: editedDescription.trim()
      } : null);
      
      setIsEditing(false);
      Alert.alert('成功', 'グループ情報を更新しました');
    } catch (error) {
      console.error('Error updating group info:', error);
      Alert.alert('エラー', 'グループ情報の更新に失敗しました');
    }
  };

  // メンバー削除
  const handleRemoveMember = (userId: string, userName: string) => {
    Alert.alert(
      'メンバー削除',
      `${userName}をグループから削除しますか？`,
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: async () => {
            try {
              await RemoveGroupMemberApi(groupChatId, userId);
              setMembers(prev => prev.filter(member => member.user._id !== userId));
              setGroupInfo(prev => prev ? { ...prev, memberCount: prev.memberCount - 1 } : null);
              Alert.alert('成功', 'メンバーを削除しました');
            } catch (error) {
              console.error('Error removing member:', error);
              Alert.alert('エラー', 'メンバーの削除に失敗しました');
            }
          }
        }
      ]
    );
  };

  // グループ退出
  const handleLeaveGroup = () => {
    Alert.alert(
      'グループ退出',
      'このグループから退出しますか？',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '退出',
          style: 'destructive',
          onPress: async () => {
            try {
              await LeaveGroupChatApi(groupChatId);
              Alert.alert(
                '退出完了',
                'グループから退出しました',
                [{ text: 'OK', onPress: () => navigation.goBack() }]
              );
            } catch (error) {
              console.error('Error leaving group:', error);
              Alert.alert('エラー', 'グループ退出に失敗しました');
            }
          }
        }
      ]
    );
  };

  // アバター選択処理
  const handleSelectAvatar = () => {
    const options = {
      title: 'グループ画像を選択',
      mediaType: 'photo' as MediaType,
      includeBase64: false,
      maxHeight: 800,    // サイズを制限して圧縮
      maxWidth: 800,     // サイズを制限して圧縮
      quality: 0.8 as any,      // 品質を80%に設定
    };

    ActionSheetIOS.showActionSheetWithOptions(
      {
        options: ['キャンセル', 'フォトライブラリから選択'],
        cancelButtonIndex: 0,
      },
      (buttonIndex) => {
        if (buttonIndex === 1) {
          launchImageLibrary(options, (response: ImagePickerResponse) => {
            if (response.didCancel || response.errorMessage) {
              return;
            }
            
            if (response.assets && response.assets[0]) {
              const asset = response.assets[0];
              console.log('Selected image size:', asset.fileSize, 'bytes');
              setSelectedAvatarUri(asset.uri || null);
            }
          });
        }
      }
    );
  };

  // アバター更新処理
  const handleUpdateAvatar = async () => {
    if (!selectedAvatarUri) {
      return;
    }

    try {
      setIsUploadingAvatar(true);
      
      // FormDataを作成
      const formData = new FormData();
      
      // ファイル名の生成
      const fileName = `group_avatar_${groupChatId}_${Date.now()}.jpg`;
      
      // ファイルオブジェクトを作成
      const fileObject = {
        uri: selectedAvatarUri,
        type: 'image/jpeg',
        name: fileName,
      } as any;
      
      formData.append('avatar', fileObject);
      
      // 現在のグループ情報も追加
      if (groupInfo?.name) {
        formData.append('name', groupInfo.name);
      }
      if (groupInfo?.description) {
        formData.append('description', groupInfo.description);
      }
      
      // グループチャット更新APIを直接使用（画像付き）
      const updateResponse = await axiosClient.put(`/chat/group-chats/${groupChatId}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      const updatedGroupData = updateResponse.data?.data;
      
      if (updatedGroupData) {
        setGroupInfo(prev => prev ? {
          ...prev,
          avatar: updatedGroupData.avatar
        } : null);
      }
      
      setSelectedAvatarUri(null);
      Alert.alert('成功', 'グループ画像を更新しました');
    } catch (error) {
      console.error('Error updating avatar:', error);
      Alert.alert('エラー', 'グループ画像の更新に失敗しました');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // グループを非表示にする
  const handleHideGroup = () => {
    Alert.alert(
      'グループを非表示',
      'このグループをチャット一覧から非表示にしますか？新しいメッセージが届いた場合は再表示されます。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '非表示',
          style: 'destructive',
          onPress: async () => {
            try {
              await hiddenGroupsManager.hideGroup(groupChatId);
              Alert.alert(
                '非表示完了',
                'グループを非表示にしました',
                [{ text: 'OK', onPress: () => navigation.goBack() }]
              );
            } catch (error) {
              console.error('Error hiding group:', error);
              Alert.alert('エラー', 'グループの非表示に失敗しました');
            }
          }
        }
      ]
    );
  };

  // グループ削除（作成者のみ）
  const handleDeleteGroup = () => {
    Alert.alert(
      'グループ削除',
      'このグループを完全に削除しますか？この操作は取り消せません。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: async () => {
            try {
              await DeleteGroupChatApi(groupChatId);
              Alert.alert(
                '削除完了',
                'グループを削除しました',
                [{ text: 'OK', onPress: () => navigation.goBack() }]
              );
            } catch (error) {
              console.error('Error deleting group:', error);
              Alert.alert('エラー', 'グループの削除に失敗しました');
            }
          }
        }
      ]
    );
  };

  // メンバー個別アクション
  const handleMemberAction = (action: string, member: GroupMemberInfo) => {
    switch (action) {
      case 'remove':
        if (userRole === 'creator' || userRole === 'admin') {
          handleRemoveMember(member.user._id, member.user.displayName || `${member.user.firstName || ''} ${member.user.lastName || ''}`.trim() || 'ユーザー');
        }
        break;
      case 'message':
        // 個人メッセージ画面に遷移
        (navigation as any).navigate('chat', {
          chatId: `temp_${member.user._id}`, // 一時的なID
          receiverId: member.user._id,
          receiverName: member.user.displayName || `${member.user.firstName || ''} ${member.user.lastName || ''}`.trim() || 'ユーザー',
          receiverImage: member.user.profilePicture,
          chatType: 'individual'
        });
        break;
    }
  };

  // フィルタリングされたメンバー一覧
  const filteredMembers = members.filter(member => {
    const memberName = member.user.displayName || 
      `${member.user.firstName || ''} ${member.user.lastName || ''}`.trim() || 'ユーザー';
    return memberName
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
  });

  // メンバー追加
  const handleAddMembers = () => {
    console.log('=== メンバー追加ボタンが押されました ===');
    console.log('現在のユーザー権限:', userRole);
    console.log('グループID:', groupChatId);
    console.log('現在のメンバー数:', members.length);
    
    // AddContact 画面に遷移し、選択された連絡先を受け取る
    (navigation as any).navigate('AddChat', {
      mode: 'groupMemberAdd',
      groupChatId: groupChatId,
      currentMembers: members.map(member => member.user._id),
      onClose: () => navigation.goBack(),
      onMembersSelected: (selectedMemberIds: string[]) => {
        console.log('選択されたメンバーID:', selectedMemberIds);
        addMembersToGroup(selectedMemberIds);
      }
    });
  };

  // 選択された連絡先をグループに追加
  const addMembersToGroup = async (memberIds: string[]) => {
    try {
      await AddGroupMembersApi(groupChatId, memberIds);
      // グループ詳細を再読み込み
      await loadGroupDetails();
      Alert.alert('成功', `${memberIds.length}名のメンバーを追加しました`);
    } catch (error) {
      console.error('Error adding members:', error);
      Alert.alert('エラー', 'メンバーの追加に失敗しました');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>読み込み中...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* ヘッダーバー */}
      <View style={styles.headerBar}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icons.Back />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>グループ情報</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        style={styles.scrollContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* ヘッダーセクション */}
        <View style={styles.header}>
          <View style={styles.avatarContainer}>
            {(userRole === 'creator' || userRole === 'admin') ? (
              <TouchableOpacity 
                style={styles.avatarTouchable}
                onPress={handleSelectAvatar}
                disabled={isUploadingAvatar}
                activeOpacity={0.7}
              >
                <Image
                  source={
                    selectedAvatarUri ? { uri: selectedAvatarUri } :
                    groupInfo?.avatar ? { uri: groupInfo.avatar } : 
                    images.personBgGray as any
                  }
                  style={styles.groupAvatar}
                />
                {isUploadingAvatar && (
                  <View style={styles.uploadingOverlay}>
                    <ActivityIndicator size="large" color="white" />
                  </View>
                )}
                <View style={styles.avatarEditIndicator}>
                  <Icons.Camera />
                  <Text style={styles.avatarEditText}>タップして変更</Text>
                </View>
              </TouchableOpacity>
            ) : (
              <Image
                source={
                  selectedAvatarUri ? { uri: selectedAvatarUri } :
                  groupInfo?.avatar ? { uri: groupInfo.avatar } : 
                  images.personBgGray as any
                }
                style={styles.groupAvatar}
              />
            )}
            {selectedAvatarUri && (
              <TouchableOpacity 
                style={styles.avatarSaveButton}
                onPress={handleUpdateAvatar}
                disabled={isUploadingAvatar}
              >
                <Text style={styles.avatarSaveText}>保存</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.headerInfo}>
            {isEditing ? (
              <>
                <TextInput
                  style={styles.editNameInput}
                  value={editedName}
                  onChangeText={setEditedName}
                  placeholder="グループ名"
                  maxLength={50}
                />
                <TextInput
                  style={styles.editDescriptionInput}
                  value={editedDescription}
                  onChangeText={setEditedDescription}
                  placeholder="グループの説明"
                  multiline
                  maxLength={200}
                />
                <View style={styles.editButtons}>
                  <TouchableOpacity 
                    style={styles.cancelButton}
                    onPress={() => setIsEditing(false)}
                  >
                    <Text style={styles.cancelButtonText}>キャンセル</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.saveButton}
                    onPress={handleSaveBasicInfo}
                  >
                    <Text style={styles.saveButtonText}>保存</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <Text style={styles.groupName}>{groupInfo?.name}</Text>
                {groupInfo?.description && (
                  <Text style={styles.groupDescription}>{groupInfo.description}</Text>
                )}
                <Text style={styles.memberCount}>
                  メンバー {groupInfo?.memberCount}人
                </Text>
                <Text style={styles.createdDate}>
                  {groupInfo?.createdAt && new Date(groupInfo.createdAt).toLocaleDateString('ja-JP')}作成
                </Text>
                {(userRole === 'creator' || userRole === 'admin') && (
                  <TouchableOpacity 
                    style={styles.editButton}
                    onPress={() => setIsEditing(true)}
                  >
                    <Icons.Edit />
                    <Text style={styles.editButtonText}>編集</Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        </View>

        {/* メンバーセクション */}
        <View style={styles.membersSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>メンバー ({members.length})</Text>
            {(userRole === 'creator' || userRole === 'admin') && (
              <TouchableOpacity 
                style={styles.addMemberButton}
                onPress={handleAddMembers}
              >
                <Text style={styles.addMemberText}>+ 追加</Text>
              </TouchableOpacity>
            )}
          </View>
          
          <TextInput
            style={styles.searchInput}
            placeholder="メンバーを検索..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          
          <FlatList
            data={filteredMembers}
            keyExtractor={item => item.user._id}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <View style={styles.memberItem}>
                <Image
                  source={item.user.profilePicture ? { uri: item.user.profilePicture } : images.personBgGray as any}
                  style={styles.memberAvatar}
                />
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>
                    {item.user.displayName || `${item.user.firstName || ''} ${item.user.lastName || ''}`.trim() || 'ユーザー'}
                  </Text>
                  <Text style={styles.memberRole}>
                    {item.role === 'admin' ? '管理者' : 'メンバー'}
                  </Text>
                </View>
                
                {item.user._id !== currentUser?._id && (
                  <View style={styles.memberActions}>
                    {/* <TouchableOpacity
                      style={styles.messageButton}
                      onPress={() => handleMemberAction('message', item)}
                    >
                      <Text style={styles.messageButtonText}>メッセージ</Text>
                    </TouchableOpacity> */}
                    
                    {(userRole === 'creator' || userRole === 'admin') && (
                      <TouchableOpacity
                        style={styles.removeButton}
                        onPress={() => handleMemberAction('remove', item)}
                      >
                        <Text style={styles.removeButtonText}>削除</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            )}
          />
        </View>

        {/* アクションセクション */}
        <View style={styles.actionsSection}>
          {/* 非表示ボタン（全てのメンバーに表示） */}
          <TouchableOpacity 
            style={styles.hideButton}
            onPress={handleHideGroup}
          >
            <Text style={styles.hideButtonText}>グループを非表示</Text>
          </TouchableOpacity>

          {userRole !== 'creator' && (
            <TouchableOpacity 
              style={styles.leaveButton}
              onPress={handleLeaveGroup}
            >
              <Text style={styles.leaveButtonText}>グループを退出</Text>
            </TouchableOpacity>
          )}
          
          {userRole === 'creator' && (
            <TouchableOpacity 
              style={styles.deleteButton}
              onPress={handleDeleteGroup}
            >
              <Text style={styles.deleteButtonText}>グループを削除</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: colors.grayAlpha60,
  },
  scrollContainer: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.grayAlpha100,
    marginLeft: 10,
  },
  headerRight: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.grayAlpha20,
  },
  groupAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginRight: 16,
  },
  headerInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  groupName: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.grayAlpha100,
    marginBottom: 4,
  },
  groupDescription: {
    fontSize: 14,
    color: colors.grayAlpha60,
    marginBottom: 8,
  },
  memberCount: {
    fontSize: 14,
    color: colors.grayAlpha80,
    marginBottom: 4,
  },
  createdDate: {
    fontSize: 12,
    color: colors.grayAlpha60,
  },
  editNameInput: {
    fontSize: 18,
    fontWeight: '600',
    borderBottomWidth: 1,
    borderBottomColor: colors.primary,
    paddingBottom: 4,
    marginBottom: 8,
  },
  editDescriptionInput: {
    fontSize: 14,
    borderWidth: 1,
    borderColor: colors.grayAlpha20,
    borderRadius: 8,
    padding: 8,
    marginBottom: 12,
    minHeight: 60,
  },
  editButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  cancelButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.grayAlpha40,
  },
  cancelButtonText: {
    color: colors.grayAlpha80,
    fontSize: 14,
  },
  saveButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: colors.primary,
  },
  saveButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingVertical: 4,
  },
  editButtonText: {
    color: colors.primary,
    fontSize: 14,
    marginLeft: 4,
  },
  membersSection: {
    backgroundColor: colors.white,
    marginTop: 8,
    padding: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.grayAlpha100,
  },
  addMemberButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.primary,
    borderRadius: 6,
  },
  addMemberText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '500',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: colors.grayAlpha20,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 16,
    fontSize: 14,
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.grayAlpha10,
  },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.grayAlpha100,
  },
  memberRole: {
    fontSize: 12,
    color: colors.grayAlpha60,
    marginTop: 2,
  },
  memberActions: {
    flexDirection: 'row',
    gap: 8,
  },
  messageButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: colors.blue5,
    borderRadius: 4,
  },
  messageButtonText: {
    color: colors.primary,
    fontSize: 12,
  },
  removeButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: colors.red,
    borderRadius: 4,
  },
  removeButtonText: {
    color: colors.white,
    fontSize: 12,
  },
  actionsSection: {
    backgroundColor: colors.white,
    marginTop: 8,
    padding: 20,
    gap: 12,
  },
  hideButton: {
    backgroundColor: colors.grayAlpha80,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  hideButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  leaveButton: {
    backgroundColor: colors.red,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  leaveButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: colors.red,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
    marginBottom: 60, // 保存ボタンのスペースを確保
  },
  avatarTouchable: {
    position: 'relative',
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarEditIndicator: {
    position: 'absolute',
    bottom: -25,
    left: 0,
    right: 0,
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  avatarEditText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '500',
    marginTop: 2,
  },
  avatarSaveButton: {
    position: 'absolute',
    bottom: -50,
    left: -10,
    right: -10,
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  avatarSaveText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '500',
  },
});

export default GroupChatInfo; 