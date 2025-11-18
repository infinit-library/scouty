import { View, StyleSheet, FlatList, Text, ActivityIndicator } from 'react-native'
import React, { useCallback } from 'react'
import { colors } from '../../../constants/colors'
import ContactCard from './ContactCard';

interface Contact {
    _id: number;
    firstName: string;
    lastName: string;
    profilePicture: string;
    role: 'user' | 'manager' | 'admin';
    device_id: string;
}

interface GroupChat {
    _id: string;
    name: string;
    description?: string;
    memberCount: number;
    avatar?: string;
    isGroupChat: true;
}

interface ContactWrapperProps {
    data: Contact[];
    groups?: GroupChat[];
    loading: boolean;
    modalVisible: boolean;
    setModalVisible: (visible: boolean) => void;
    onContactSelect?: (contact: any) => void;
    isTransfer?: boolean;
    isMultiSelect?: boolean;
    selectedContacts?: any[];
    onSelectToggle?: (contact: any) => void;
    selectedTab?: string;
}

const ContactWrapper = ({ 
    data, 
    groups = [], 
    loading, 
    modalVisible, 
    setModalVisible, 
    onContactSelect, 
    isTransfer, 
    isMultiSelect, 
    selectedContacts, 
    onSelectToggle,
    selectedTab 
}: ContactWrapperProps) => {
    
    // データを統合（転送モードの「すべて」タブまたは「グループ」タブの場合）
    const renderData = React.useMemo(() => {
        if (selectedTab === 'group') {
            // グループタブの場合はグループのみ表示
            return groups.map(group => ({
                ...group,
                isGroup: true
            }));
        } else if (selectedTab === 'all' && isTransfer) {
            // 転送モードの「すべて」タブの場合は個人とグループを統合
            const individualContacts = data.map(contact => ({
                ...contact,
                isGroup: false
            }));
            const groupContacts = groups.map(group => ({
                ...group,
                isGroup: true
            }));
            return [...individualContacts, ...groupContacts];
        } else {
            // 個人コンタクトのみ表示
            return data.map(contact => ({
                ...contact,
                isGroup: false
            }));
        }
    }, [data, groups, selectedTab, isTransfer]);

    const renderItem = useCallback(({ item }: { item: any }) => {
        if (item.isGroup) {
            // グループチャットカード（後で実装）
            return (
                <ContactCard 
                    data={{
                        ...item,
                        firstName: item.name,
                        lastName: `(${item.memberCount}人)`,
                        profilePicture: item.avatar || '',
                        role: 'group' as any
                    }}
                    visible={modalVisible} 
                    setVisible={setModalVisible}
                    onContactSelect={onContactSelect}
                    isTransfer={isTransfer}
                    isMultiSelect={isMultiSelect}
                    isSelected={selectedContacts?.some(contact => contact._id === item._id)}
                    onSelectToggle={onSelectToggle}
                />
            );
        } else {
            // 個人コンタクトカード
            return (
                <ContactCard 
                    data={item} 
                    visible={modalVisible} 
                    setVisible={setModalVisible}
                    onContactSelect={onContactSelect}
                    isTransfer={isTransfer}
                    isMultiSelect={isMultiSelect}
                    isSelected={selectedContacts?.some(contact => contact._id === item._id)}
                    onSelectToggle={onSelectToggle}
                />
            );
        }
    }, [modalVisible, setModalVisible, onContactSelect, isTransfer, isMultiSelect, selectedContacts, onSelectToggle]);

    const keyExtractor = useCallback((item: any) => item._id.toString(), []);

    const getItemLayout = useCallback((data: any, index: number) => ({
        length: 70, // カードの高さ
        offset: 70 * index,
        index,
    }), []);

    return (
        <View style={styles.container}>
            <FlatList
                data={renderData}
                keyExtractor={keyExtractor}
                renderItem={renderItem}
                getItemLayout={getItemLayout}
                removeClippedSubviews={true}
                maxToRenderPerBatch={10}
                updateCellsBatchingPeriod={50}
                initialNumToRender={15}
                windowSize={10}
                // loading activity indicator
                ListEmptyComponent={
                    loading ? (
                        <ActivityIndicator size="large" color={colors.primary} />
                    ) : renderData?.length === 0 ? (
                        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                            <Text style={{ color: colors.primary }}>
                                {selectedTab === 'group' ? 'グループがありません' : '連絡先がありません'}
                            </Text>
                        </View>
                    ) : null
                }
            />
        </View>
    )
}

export default ContactWrapper;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        marginTop: 12,
    },
});
