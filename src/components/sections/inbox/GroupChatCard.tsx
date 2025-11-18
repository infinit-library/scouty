import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native'
import React from 'react'
import { colors } from '../../../constants/colors'
import { useNavigation } from '@react-navigation/native'
import { images } from '../../../constants/images'
import { GroupChatInfo } from '../../../types/groupChat'
import { formatJapaneseDate } from '../../../utils/dateUtils'
import { useSelector } from 'react-redux'

interface GroupChatCardProps {
    data: GroupChatInfo;
    onRefreshHiddenGroups?: () => Promise<void>;
}

const GroupChatCard = ({ data, onRefreshHiddenGroups }: GroupChatCardProps) => {
    const navigation = useNavigation();
    const currentUser = useSelector((state: any) => state?.user?.user);
    
    // デバッグ用ログ
    // console.log('GroupChatCard data:', JSON.stringify(data, null, 2));
    
    if (!data || !data._id) {
        // console.log('GroupChatCard: Invalid data detected');
        return (
            <View style={styles.card}>
                <Text style={styles.title}>無効なグループデータ</Text>
            </View>
        );
    }
    
    // データの安全性チェック - 各プロパティを検証
    const safeName = typeof data.name === 'string' && data.name.length > 0 ? data.name : 'グループ';
    const safeMemberCount = typeof data.memberCount === 'number' ? data.memberCount : 0;
    const safeLastMessage = data.lastMessage || null;
    
    // デバッグログ
    // console.log('GroupChatCard - safeName:', safeName);
    // console.log('GroupChatCard - safeMemberCount:', safeMemberCount);
    // console.log('GroupChatCard - safeLastMessage:', safeLastMessage);
    
    // 画像メッセージかどうかを判定する関数
    const isImageMessage = (content: string) => {
        return (
            typeof content === 'string' &&
            content.match(/\.(jpeg|jpg|png|gif|webp)$/i)
        );
    };
    
    const formatTime = (dateString: any) => {
        const date = new Date(dateString);
        
        // 日本語フォーマット関数を使用
        return formatJapaneseDate(date, 'chat');
    };
    
    const formatDuration = (seconds?: number) => {
        if (!seconds || seconds <= 0) return '';
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${String(s).padStart(2, '0')}`;
    };
    
    // 最後のメッセージの表示内容を決定する関数
    const getDisplayMessage = (lastMessage: any) => {
        if (!lastMessage?.content) {
            return '';
        }
        
        // contentが文字列かどうかを確認
        const content = typeof lastMessage.content === 'string' ? lastMessage.content : '';
        
        // 通話履歴メッセージの場合（利用者視点で表記）
        if (lastMessage.messageType === 'call') {
            const status = lastMessage?.callData?.status;
            const duration = lastMessage?.callData?.duration as number | undefined;
            const isOutgoing = lastMessage?.sender?._id === currentUser?._id;
            if (status === 'completed') {
                return `${isOutgoing ? '発信' : '着信'} ${formatDuration(duration)}`;
            }
            if (status === 'missed') {
                return '不在着信';
            }
            if (status === 'cancelled') {
                return 'キャンセル';
            }
            return '通話';
        }
        
        if (isImageMessage(content)) {
            return '画像が送信されました';
        }
        
        return content;
    };

    // メンバー数の表示を決定する関数
    const getMemberCountText = () => {
        const count = typeof safeMemberCount === 'number' && safeMemberCount > 0 ? safeMemberCount : 0;
        return `${count}人`;
    };

    // 安全な時刻フォーマット
    const getSafeTimeDisplay = () => {
        if (!safeLastMessage?.createdAt) {
            return '';
        }
        try {
            return formatTime(safeLastMessage.createdAt);
        } catch (error) {
            return '';
        }
    };



    // グループアイコンの表示（複数の画像を組み合わせるか、デフォルトのグループアイコン）
    const getGroupIcon = () => {
        // グループアバターがある場合はそれを使用、なければデフォルト画像
        if (data.avatar) {
            return { uri: data.avatar };
        }
        // グループ用のデフォルト画像を使用
        return images.personBgGray; // 必要に応じてグループ専用のアイコンに変更
    };



    const renderTimeDisplay = () => {
        const timeDisplay = getSafeTimeDisplay();
        if (timeDisplay && timeDisplay.length > 0) {
            return (
                <Text style={styles.date}>
                    {timeDisplay}
                </Text>
            );
        }
        return null;
    };

    const renderNotificationBadge = () => {
        if (data.unreadCount && data.unreadCount > 0) {
            return (
                <View style={styles.notificationBadge}>
                    <Text style={styles.notificationText}>
                        {typeof data.unreadCount === 'number' ? data.unreadCount.toString() : '0'}
                    </Text>
                </View>
            );
        }
        return null;
    };

    return (
        <TouchableOpacity 
            style={styles.card} 
            activeOpacity={1}
            onPress={async () => {
                // グループチャットに入る時に非表示リストを更新
                if (onRefreshHiddenGroups) {
                    await onRefreshHiddenGroups();
                }
                (navigation as any).navigate('chat', { 
                    chatType: 'group',
                    groupInfo: data,
                    chatId: data._id
                });
            }}
        >
            {/* Left Section: Group Icon */}
            <Image 
                source={getGroupIcon() as any} 
                style={styles.profileImage} 
            />

            {/* Right Section: Content */}
            <View style={styles.content}>
                {/* Group Name with Member Count */}
                <View style={styles.titleContainer}>
                    <Text style={styles.title} numberOfLines={1}>
                        {(() => {
                            const title = `${safeName}(${getMemberCountText()})`;
                            // console.log('GroupChatCard final title display:', title);
                            return title;
                        })()}
                    </Text>
                </View>
                
                {/* Last Message Only */}
                <View style={styles.messageContainer}>
                    <Text style={styles.description} numberOfLines={2}>
                        {(() => {
                            const message = safeLastMessage ? getDisplayMessage(safeLastMessage) : 'メッセージがありません';
                            //  console.log('GroupChatCard final message display:', message);
                            return message;
                        })()}
                    </Text>
                </View>
            </View>

            {/* Date & Notification */}
            <View style={styles.dateNotification}>
                {renderTimeDisplay()}
                {renderNotificationBadge()}
            </View>
        </TouchableOpacity>
    )
}

export default GroupChatCard

const styles = StyleSheet.create({
    card: {
        flex: 1,
        position: 'relative',
        flexDirection: 'row',
        backgroundColor: '#fff',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 24,
    },
    profileImage: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
        marginVertical: 'auto',
        alignSelf: 'center',
        display: 'flex',
    },
    content: {
        flex: 1,
    },
    title: {
        fontSize: 14,
        fontWeight: '700',
        color: '#000000', // 一時的にハードコード
        marginTop: 0,
        flex: 1,
    },
    titleContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 0,
    },
    memberCountInTitle: {
        fontSize: 12,
        color: colors.grayAlpha60,
        fontWeight: '500',
        marginLeft: 4,
    },
    messageContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 2,
    },
    memberCount: {
        fontSize: 11,
        color: colors.grayAlpha60,
        fontWeight: '500',
    },
    description: {
        fontSize: 11,
        color: '#333333', // 一時的にハードコード
        marginTop: 0,
    },
    notificationBadge: {
        backgroundColor: '#007AFF',
        borderRadius: 12,
        width: 24,
        height: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    notificationText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 12,
    },
    date: {
        fontSize: 12,
        color: colors.grayAlpha40,
    },
    dateNotification: {
        flexDirection: 'column',
        rowGap: 4,
        alignItems: 'center',
        marginLeft: 'auto',
    },
}); 