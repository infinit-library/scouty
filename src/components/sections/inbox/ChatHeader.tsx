import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { Icons } from '../../../constants/Icons';
import { FULL_WIDTH } from '../../../constants/gap';
import { colors } from '../../../constants/colors';
import { images } from '../../../constants/images';
import { useUnreadMessage } from '../../../context/UnreadMessage';

interface ChatHeaderProps {
    name: string;
    chatType?: 'individual' | 'group';
    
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

const ChatHeader: React.FC<ChatHeaderProps> = (props) => {
    const navigation = useNavigation();
    const { userCount } = useUnreadMessage();
    
    const handleStartCall = () => {
        if (props.chatType === 'individual' && props.receiverId && props.device_id) {
            console.log("notification props", props);
            (navigation as any).navigate("AgoraCall", {
                receiverImage: props.photo,
                receiverName: props.name,
                receiverId: props.receiverId,
                device_id: props.device_id
            });
        }
    };

    const handleGroupInfoPress = () => {
        if (props.onGroupInfoPress) {
            props.onGroupInfoPress();
        }
    };

    const renderProfileImage = () => {
        const imageSource = props.chatType === 'group' 
            ? (props.groupAvatar ? { uri: props.groupAvatar } : images.personBgGray as any)
            : (props.photo ? { uri: props.photo } : images.personBgGray as any);
            
        return (
            <Image
                source={imageSource}
                style={styles.profileImage}
            />
        );
    };

    const renderProfileInfo = () => {
        if (props.chatType === 'group') {
            return (
                <TouchableOpacity onPress={handleGroupInfoPress} style={styles.profileTouchable}>
                    {renderProfileImage()}
                    <View>
                        <Text style={styles.name}>{props.name}</Text>
                        <Text style={styles.lastSeen}>メンバー {props.memberCount || 0}人</Text>
                    </View>
                </TouchableOpacity>
            );
        } else {
            return (
                <View style={styles.profileContainer}>
                    {renderProfileImage()}
                    <View>
                        <Text style={styles.name}>{props.name}</Text>
                        <Text style={styles.lastSeen}>
                            最終ログイン：{props.lastSeen 
                                ? new Date(props.lastSeen).toLocaleString('ja-JP', {
                                    year: 'numeric', 
                                    month: '2-digit', 
                                    day: '2-digit', 
                                    hour: '2-digit', 
                                    minute: '2-digit' 
                                }) 
                                : '不明'
                            }
                        </Text>
                    </View>
                </View>
            );
        }
    };

    const renderActionButton = () => {
        if (props.chatType === 'group') {
            return (
                <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.groupInfoButton}
                    onPress={handleGroupInfoPress}
                >
                    <Icons.More />
                </TouchableOpacity>
            );
        } else {
            return (
                <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.callButton}
                    onPress={handleStartCall}
                >
                    <Icons.Phone />
                </TouchableOpacity>
            );
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.row}>
                <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={1.5} style={styles.backButton}>
                    <Icons.Back />
                    {userCount > 0 && <Text style={styles.backText}>{userCount}</Text>}
                </TouchableOpacity>

                {renderProfileInfo()}
            </View>
            
            {renderActionButton()}
        </View>
    );
};

export default ChatHeader;

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        width: FULL_WIDTH,
        backgroundColor: "transparent",
        paddingBottom: 10,
        paddingTop: 10,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: 16,
    },
    profileContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: 8,
        justifyContent: 'center',
    },
    profileTouchable: {
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: 8,
        justifyContent: 'center',
    },
    profileImage: {
        width: 36,
        height: 36,
        borderRadius: 25,
    },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: 14,
    },
    backText: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.grayAlpha100,
    },
    name: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.grayAlpha100,
    },
    lastSeen: {
        fontSize: 10,
        fontWeight: '400',
        marginTop: 7,
        color: colors.grayAlpha60,
    },
    callButton: {
        backgroundColor: colors.blue5,
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    groupInfoButton: {
        backgroundColor: colors.grayAlpha10,
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.grayAlpha20,
    },
});