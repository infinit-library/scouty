import { View, Text, StyleSheet, Image, TouchableOpacity, Modal } from 'react-native'
import React, { useState, useCallback } from 'react'
import { colors } from '../../../constants/colors'
import Tag from './Tag'
import { Icons } from '../../../constants/Icons';
import { StartChatApi } from '../../../api/chatApi';
import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { images } from '../../../constants/images';

interface ContactCardProps {
    data: {
        _id: number;
        firstName: string;
        lastName: string;
        profilePicture: string;
        role: 'user' | 'manager' | 'admin' | 'group';
        device_id: string;
        lastSeen?: string;
        isGroup?: boolean;
        memberCount?: number;
        name?: string;
    };
    visible: boolean;
    setVisible: (visible: boolean) => void;
    isTransfer?: boolean;
    onContactSelect?: (contact: any) => void;
    isMultiSelect?: boolean;
    isSelected?: boolean;
    onSelectToggle?: (contact: any) => void;
}

const ContactCard = ({ data, visible: _visible, isTransfer, setVisible, onContactSelect, isMultiSelect, isSelected, onSelectToggle }: ContactCardProps) => {
    const navigate = useNavigation() as any;
    const [modalVisible, setModalVisible] = useState(false);
    const user = useSelector((state: any) => state.user);

    const handleOpenModal = useCallback(async () => {
        console.log("=== Debug Navigation ===");
        console.log("isTransfer value:", isTransfer);
        console.log("isMultiSelect value:", isMultiSelect);
        console.log("onSelectToggle exists:", !!onSelectToggle);
        console.log("Contact data:", JSON.stringify(data, null, 2));
        
        // グループチャットの場合の処理
        if (data.role === 'group' || data.isGroup) {
            console.log("Group contact detected");
            
            // 複数選択モードの場合
            if (isMultiSelect && onSelectToggle) {
                console.log("Executing onSelectToggle for group");
                onSelectToggle(data);
                return;
            }
            
            if (isTransfer) {
                if (onContactSelect) {
                    onContactSelect(data);
                }
            } else {
                // 通常モードでグループがクリックされた場合、グループチャット画面に直接遷移
                console.log("Navigating to group chat");
                navigate.navigate('chat', { 
                    chatType: 'group',
                    groupInfo: {
                        _id: data._id.toString(),
                        name: data.name || data.firstName,
                        memberCount: data.memberCount || 0
                    },
                    chatId: data._id.toString()
                });
            }
            return;
        }
        
        // 個人コンタクトの場合の処理
        // 複数選択モードの場合
        if (isMultiSelect && onSelectToggle) {
            console.log("Executing onSelectToggle");
            onSelectToggle(data);
            return;
        }
        
        if (isTransfer) {
            if (onContactSelect) {
                onContactSelect(data);
            }
        } else {
            console.log("Opening modal for non-transfer case");
            setVisible(true);
            setModalVisible(true);
        }
    }, [isMultiSelect, isTransfer, onSelectToggle, onContactSelect, data, setVisible, navigate]);

    const CloseModal = useCallback(() => {
        setVisible(false);
        setModalVisible(false);
    }, [setVisible]);

    const handleStartCall = useCallback(() => {
        console.log("user", user);
        setModalVisible(false);
        navigate.navigate("AgoraCall", {
            receiverImage: data.profilePicture,
            receiverName: data.displayName || `${data.firstName || ''} ${data.lastName || ''}`.trim() || 'ユーザー',
            receiverId: data._id,
            device_id: data.device_id
        });
    }, [navigate, data, user]);

    const handleStartChat = useCallback(async () => {
        try {
            const res = await StartChatApi({ receiverId: data._id });
            setModalVisible(false);
            setVisible(false);
            navigate.navigate("chat", { 
                chatId: res?.data?._id, 
                receiverId: data._id, 
                receiverName: data?.displayName || `${data?.firstName || ''} ${data?.lastName || ''}`.trim() || 'ユーザー', 
                receiverImage: data?.profilePicture, 
                device_id: data?.device_id, 
                lastSeen: data?.lastSeen || ''
            });
        } catch (error) {
            console.error("Error starting chat:", error);
        }
    }, [data, navigate, setVisible]);

    return (
        <View>
            <TouchableOpacity 
                style={styles.card} 
                activeOpacity={isMultiSelect ? 0.6 : 0.9} 
                onPress={handleOpenModal}
            >
                <Image source={data?.profilePicture ? { uri: data?.profilePicture } : images.personBgGray as any} style={styles.profileImage} />
                <View style={styles.content}>
                    <Text style={styles.title} numberOfLines={1}>{data?.displayName || `${data?.firstName || ''} ${data?.lastName || ''}`.trim() || 'ユーザー'}</Text>
                </View>
                
                {/* 複数選択モードの場合はチェックボックスを表示 */}
                {isMultiSelect ? (
                    <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                        {isSelected && <Text style={styles.checkmark}>✓</Text>}
                    </View>
                ) : (
                    <Tag text={data?.role} type={data?.role} />
                )}
            </TouchableOpacity>

            <Modal
                animationType="slide"
                transparent
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <TouchableOpacity
                            style={[styles.modalOption, styles.radiousTop]}
                            onPress={handleStartCall}
                        >
                            <Icons.Phone />
                            <Text style={styles.modalText}>電話</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.modalOption, styles.radiousBottom]}
                            onPress={handleStartChat}
                        >
                            <Icons.Message />
                            <Text style={styles.modalText}>チャット</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.modalOption, styles.fullradius]}
                            onPress={CloseModal}
                        >
                            <Text style={[styles.modalText]}>キャンセル</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    )
}

export default ContactCard

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        backgroundColor: colors.background,
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 6,
        borderRadius: 24,
        marginVertical: 6,
    },
    profileImage: {
        width: 48,
        height: 48,
        borderRadius: 25,
        marginRight: 12,
    },
    content: {
        flex: 1,
    },
    title: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.grayAlpha100,
        marginTop: 4,
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.comment,
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        padding: 24,
    },
    modalOption: {
        flexDirection: 'row',
        paddingVertical: 16,
        paddingHorizontal: 16,
        columnGap: 16,
        backgroundColor: colors.background,
        alignItems: 'center',
    },
    radiousTop: {
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        borderBottomWidth: 1,
        borderColor: colors.grayAlpha20,
    },
    radiousBottom: {
        borderBottomLeftRadius: 16,
        borderBottomRightRadius: 16,
    },
    fullradius: {
        borderRadius: 12,
        marginTop: 20,
        marginBottom: 32,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalText: {
        fontSize: 14,
        fontWeight: '400',
        color: colors.grayAlpha100,
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: colors.grayAlpha40,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkboxSelected: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    checkmark: {
        color: colors.white,
        fontSize: 14,
        fontWeight: 'bold',
    },
});
