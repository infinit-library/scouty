import { View, StyleSheet, Text, ActivityIndicator, TouchableOpacity } from 'react-native'
import React, { useEffect, useState, useCallback } from 'react'
import { colors } from '../../../constants/colors'
import ChatCard from './ChatCard';
import GroupChatCard from './GroupChatCard';
import { DeleteChatApi } from '../../../api/chatApi';
import { hiddenGroupsManager } from '../../../utils/hiddenGroupsStorage';
import { SwipeListView, RowMap } from 'react-native-swipe-list-view';
import { Icons } from '../../../constants/Icons';
import { GroupChatInfo, ExtendedMessage } from '../../../types/groupChat';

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
    lastMessage?: ExtendedMessage;
    isGroupChat: boolean;
}

interface ExtendedGroupChatInfo extends GroupChatInfo {
    isGroupChat: boolean;
}

type CombinedChatItem = Chat | ExtendedGroupChatInfo;

interface CombinedChatWrapperProps {
    data: CombinedChatItem[];
    loading: boolean;
    setData: React.Dispatch<React.SetStateAction<CombinedChatItem[]>>;
    newMessage: boolean;
    setNewMessage: React.Dispatch<React.SetStateAction<boolean>>;
    onRefreshHiddenGroups?: () => Promise<void>;
}

const CombinedChatWrapper = ({ data, loading, setData, newMessage, setNewMessage, onRefreshHiddenGroups }: CombinedChatWrapperProps) => {
    const [hasInitialDataLoaded, setHasInitialDataLoaded] = useState(false);

    // 初回データ読み込み完了の監視
    useEffect(() => {
        if (!loading && data.length >= 0) {
            setHasInitialDataLoaded(true);
        }
    }, [loading, data]);

    // 新しいメッセージフラグのリセット
    useEffect(() => {
        if (newMessage) {
            setNewMessage(false);
        }
    }, [newMessage, setNewMessage]);

    const handleDeleteItem = useCallback(async (itemId: string, _rowMap: RowMap<Chat | GroupChatInfo>) => {
        try {
            // アイテムがグループチャットかどうかを判定
            const item = data.find(chat => chat._id === itemId);
            const isGroupChat = item && 'isGroupChat' in item && item.isGroupChat;

            if (isGroupChat) {
                // グループチャットの場合は非表示にする
                console.log(`Attempting to hide group chat: ${itemId}`);
                await hiddenGroupsManager.hideGroup(itemId);
                console.log('Group chat hidden successfully');
                
                // 非表示リストを確認
                const hiddenList = await hiddenGroupsManager.getHiddenGroups();
                console.log('Updated hidden groups list after hide:', hiddenList);
                
                // 非表示リストの更新をコールバック
                if (onRefreshHiddenGroups) {
                    await onRefreshHiddenGroups();
                }
            } else {
                // 個人チャットの場合は従来通り削除
                await DeleteChatApi(itemId);
                console.log('Chat deleted successfully');
            }
            
            // Optimistically remove the item from UI
            setData(prevData => prevData.filter(item => item._id !== itemId));
        } catch (error) {
            console.error('Error handling chat deletion/hiding:', error);
        }
    }, [setData, data, onRefreshHiddenGroups]);

    const renderItem = ({ item }: { item: Chat | GroupChatInfo }) => {
        if (item.isGroupChat) {
            return <GroupChatCard data={item as GroupChatInfo} onRefreshHiddenGroups={onRefreshHiddenGroups} />;
        } else {
            return <ChatCard data={item as Chat} />;
        }
    };

    const renderHiddenItem = (data: any, rowMap: RowMap<Chat | GroupChatInfo>) => (
        <View style={styles.rowBack}>
            <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDeleteItem(data.item._id, rowMap)}
            >
                <Icons.WhiteBin />
            </TouchableOpacity>
        </View>
    );

    // ローディング状態の適切な管理
    const isActuallyLoading = loading || !hasInitialDataLoaded;
    const isDataEmpty = hasInitialDataLoaded && !loading && data.length === 0;
    const hasValidData = hasInitialDataLoaded && !loading && data.length > 0;

    return (
        <View style={styles.container}>
            {/* ローディング表示：統合APIでの読み込み中のみ */}
            {isActuallyLoading && (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={colors.primary} />
                    <Text style={styles.loadingText}>
                        チャットを読み込み中...
                    </Text>
                </View>
            )}

            {/* データが存在する場合：リスト表示 */}
            {hasValidData && (
                <SwipeListView
                    data={data.filter(item => item && item._id)}
                    renderItem={renderItem}
                    renderHiddenItem={renderHiddenItem}
                    keyExtractor={(item, index) => item._id || `chat-${index}`}
                    rightOpenValue={-75}
                    disableRightSwipe={true}
                    contentContainerStyle={styles.listContainer}
                />
            )}

            {/* 実際にデータが空の場合のみ表示 */}
            {isDataEmpty && (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>チャットがありません</Text>
                    <Text style={styles.emptySubText}>会話を始めましょう</Text>
                </View>
            )}
        </View>
    )
}

export default CombinedChatWrapper;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        marginTop: 12,
    },
    listContainer: {
        padding: 8,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    loadingText: {
        marginTop: 10,
        color: colors.primary,
        fontSize: 16,
        fontWeight: '600',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    emptyText: {
        color: colors.primary,
        fontSize: 18,
        fontWeight: '600',
    },
    emptySubText: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: '400',
        marginTop: 8,
        textAlign: 'center',
    },
    rowBack: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
        marginVertical: 8,
        marginHorizontal: 16,
        borderRadius: 24,
        backgroundColor: 'transparent',
        overflow: 'hidden',
        paddingRight: 14,
    },
    deleteButton: {
        width: 35,
        height: 35,
        borderRadius: 1000,
        backgroundColor: colors.red80,
        justifyContent: 'center',
        alignItems: 'center',
    },
}); 