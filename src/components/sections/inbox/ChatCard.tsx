import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native'
import React from 'react'
import { colors } from '../../../constants/colors'
import { useNavigation } from '@react-navigation/native'
import { images } from '../../../constants/images'
import { formatJapaneseDate } from '../../../utils/dateUtils'
import { useSelector } from 'react-redux'


const ChatCard = ({ data }: { data: any }) => {
    const navigation = useNavigation();
    const currentUser = useSelector((state: any) => state?.user?.user);
    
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
        
        // 通話履歴メッセージの場合は利用者視点で表記を組み立てる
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
        
        if (isImageMessage(lastMessage.content)) {
            return '画像が送信されました';
        }
        
        return lastMessage.content;
    };
    

    return (
        <TouchableOpacity style={styles.card} activeOpacity={1}
            onPress={() => navigation.navigate('chat', { chatId: data?._id, receiverId: data?.users[0]?._id, receiverName: data?.users[0]?.displayName || `${data?.users[0]?.firstName || ''} ${data?.users[0]?.lastName || ''}`.trim() || 'ユーザー', receiverImage: data?.users[0]?.profilePicture,device_id: data?.users[0]?.device_id, lastSeen: data?.users[0]?.lastSeen })}>

            {/* Left Section: Profile Image */}
            <Image source={data?.users[0]?.profilePicture ? { uri: data?.users[0]?.profilePicture } : images.personBgGray} style={styles.profileImage} />

            {/* Right Section: Content */}
            <View style={styles.content}>
                {/* Title Container */}
                <View style={styles.titleContainer}>
                    <Text style={styles.title} numberOfLines={1}>{data?.users[0]?.displayName || `${data?.users[0]?.firstName || ''} ${data?.users[0]?.lastName || ''}`.trim() || 'ユーザー'}</Text>
                </View>
                
                {/* Message Container */}
                <View style={styles.messageContainer}>
                    <Text style={styles.description} numberOfLines={2}>{getDisplayMessage(data?.lastMessage)}</Text>
                </View>
            </View>

            {/* {data.notificationCount > 0 && ( */}
            <View style={styles.dateNotification}>

                <Text style={styles.date}>{data?.lastMessage ?
                    formatTime(data?.lastMessage?.createdAt) : null
                }</Text>
                {/* Notification Badge */}
                {
                    data?.unReadMessageCount > 0 &&
                    <View style={styles.notificationBadge}>
                        <Text style={styles.notificationText}>{data?.unReadMessageCount}</Text>
                    </View>
                }
            </View>
            {/* )} */}
        </TouchableOpacity>
    )
}

export default ChatCard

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
    titleContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 0,
    },
    messageContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 2,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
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
    title: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.grayAlpha100,
        marginTop: 0,
    },
    description: {
        fontSize: 11,
        color: colors.grayAlpha80,
        marginTop: 0,
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
    },
    interactionContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: 2,
    },
    iconText: {
        fontSize: 14,
        marginRight: 10,
        color: '#666',
    },
    date: {
        fontSize: 12,
        color: colors.grayAlpha40,
        fontWeight: '500',
        marginLeft: 'auto',
    },
    dateNotification: {
        flexDirection: 'column',
        rowGap: 4,
        alignItems: 'center',
        marginLeft: 'auto',
    },
});
