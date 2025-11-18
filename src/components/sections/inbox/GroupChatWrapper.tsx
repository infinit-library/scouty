import { View, StyleSheet, Text, ActivityIndicator, TouchableOpacity } from 'react-native'
import React, { useEffect, useState, useCallback } from 'react'
import { colors } from '../../../constants/colors'
import GroupChatCard from './GroupChatCard';
import { GroupChatInfo } from '../../../types/groupChat';
import { hiddenGroupsManager } from '../../../utils/hiddenGroupsStorage';
import { SwipeListView, RowMap } from 'react-native-swipe-list-view';
import { Icons } from '../../../constants/Icons';

interface GroupChatWrapperProps {
    data: GroupChatInfo[];
    loading: boolean;
    setData: React.Dispatch<React.SetStateAction<GroupChatInfo[]>>;
    newMessage: boolean;
    setNewMessage: React.Dispatch<React.SetStateAction<boolean>>;
    onRefreshHiddenGroups?: () => Promise<void>;
}

const GroupChatWrapper = ({ data, loading, setData, newMessage, setNewMessage, onRefreshHiddenGroups }: GroupChatWrapperProps) => {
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

    // グループ非表示処理
    const handleHideGroup = useCallback(async (groupId: string, _rowMap: RowMap<GroupChatInfo>) => {
        try {
            console.log(`Attempting to hide group: ${groupId}`);
            await hiddenGroupsManager.hideGroup(groupId);
            console.log('Group chat hidden successfully');
            
            // 非表示リストを確認
            const hiddenList = await hiddenGroupsManager.getHiddenGroups();
            console.log('Updated hidden groups list:', hiddenList);
            
            // 非表示リストの更新をコールバック
            if (onRefreshHiddenGroups) {
                await onRefreshHiddenGroups();
            }
            
            // Optimistically remove the item from UI
            setData(prevData => prevData.filter(item => item._id !== groupId));
        } catch (error) {
            console.error('Error hiding group chat:', error);
        }
    }, [setData, onRefreshHiddenGroups]);

    const renderItem = ({ item }: { item: GroupChatInfo }) => {
        return <GroupChatCard data={item} onRefreshHiddenGroups={onRefreshHiddenGroups} />;
    };

    const renderHiddenItem = (data: any, rowMap: RowMap<GroupChatInfo>) => (
        <View style={styles.rowBack}>
            <TouchableOpacity
                style={styles.hideButton}
                onPress={() => handleHideGroup(data.item._id, rowMap)}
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
                        グループチャットを読み込み中...
                    </Text>
                </View>
            )}

            {/* データが存在する場合：リスト表示 */}
            {hasValidData && (
                <SwipeListView
                    data={data.filter(item => item && item._id)}
                    renderItem={renderItem}
                    renderHiddenItem={renderHiddenItem}
                    keyExtractor={(item, index) => item._id || `group-chat-${index}`}
                    rightOpenValue={-75}
                    disableRightSwipe={true}
                    contentContainerStyle={styles.listContainer}
                />
            )}

            {/* 実際にデータが空の場合のみ表示 */}
            {isDataEmpty && (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>グループチャットがありません</Text>
                    <Text style={styles.emptySubText}>グループチャットを作成しましょう</Text>
                </View>
            )}
        </View>
    )
}

export default GroupChatWrapper;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        marginTop: 12,
    },
    listContainer: {
        paddingHorizontal: 16,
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
        alignItems: 'center',
        backgroundColor: colors.background,
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'flex-end',
        paddingRight: 15,
        marginBottom: 8,
        borderRadius: 24,
    },
    hideButton: {
        backgroundColor: colors.red,
        justifyContent: 'center',
        alignItems: 'center',
        width: 60,
        height: 60,
        borderRadius: 30,
    },
}); 