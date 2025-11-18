import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import Header from '../../components/common/Header'
import { colors } from '../../constants/colors'
import SearchField from '../../components/fields/SearchField'
import SubSections from '../../components/sections/bulletinBoard/SubSections'
import ContactWrapper from '../../components/sections/inbox/ContactWrapper'
import { GetAllContactsApi, GetAllGroupChatsApi } from '../../api/chatApi'
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native'

interface AddContactProps {
  onContactSelect?: (contact: any) => void;
  onMultiContactSelect?: (contacts: any[]) => void;
  onClose?: () => void;
  isTransfer?: boolean;
}

const baseOptions = [
    {
        id: 0,
        title: 'すべて',
        value: 'all',
    },
    {
        id: 1,
        title: 'メンバー',
        value: 'user',
    },
    {
        id: 2,
        title: '店舗',
        value: 'manager',
    },
    {
        id: 3,
        title: 'グループ',
        value: 'group',
    },
];

const transferOptions = [
    {
        id: 0,
        title: 'すべて',
        value: 'all',
    },
    {
        id: 1,
        title: 'メンバー',
        value: 'user',
    },
    {
        id: 2,
        title: '店舗',
        value: 'manager',
    },
    {
        id: 3,
        title: 'グループ',
        value: 'group',
    },
];

export const getTitleByValue = (value: string) => {
    // Admin権限の場合は「メンバー」として表示
    if (value === 'admin') {
        return 'メンバー';
    }
    const allOptions = [...baseOptions, ...transferOptions];
    const option = allOptions.find((option) => option.value === value);
    return option ? option.title : '';
}

export const getValueByTitle = (title: string) => {
    const allOptions = [...baseOptions, ...transferOptions];
    const option = allOptions.find((option) => option.title === title);
    return option ? option.value : '';
}

const AddContact = ({ onContactSelect, onMultiContactSelect, onClose, isTransfer=false }: AddContactProps) => {
    const navigation = useNavigation();
    const route = useRoute();
    const [search, setSearch] = React.useState<string>('');
    const [loading, setLoading] = React.useState<boolean>(false);
    
    // 転送モードの場合はグループタブを含むオプション、通常モードは基本オプション
    const options = isTransfer ? transferOptions : baseOptions;
    const [selectedOption, setSelectedOption] = React.useState<any>(options[0]);
    
    const [modalVisible, setModalVisible] = React.useState<boolean>(false);
    const [contacts, setContacts] = React.useState<any>([]);
    const [groups, setGroups] = React.useState<any>([]);
    const [isFocused, setIsFocused] = React.useState(false);
    const [isMultiSelect, setIsMultiSelect] = useState(isTransfer);
    const [selectedContacts, setSelectedContacts] = useState<any[]>([]);

    // ルートパラメータを取得
    const routeParams = route.params as any;
    const isGroupMemberAdd = routeParams?.mode === 'groupMemberAdd';
    const onMembersSelected = routeParams?.onMembersSelected;

    // currentMembersをメモ化して無限ループを防ぐ
    const currentMembers = useMemo(() => {
        const rawCurrentMembers = routeParams?.currentMembers || [];
        return Array.isArray(rawCurrentMembers) ? rawCurrentMembers : [];
    }, [routeParams?.currentMembers]);

    // デバウンス用のref
    const fetchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const lastFetchTimeRef = useRef<number>(0);
    const isFetchingRef = useRef<boolean>(false);

    const fetchContacts = useCallback(async () => {
        const now = Date.now();
        
        // 500ms以内の重複呼び出しを防ぐ
        if (now - lastFetchTimeRef.current < 500) {
            console.log('🚫 AddContact: API呼び出しが頻繁すぎるため、スキップします');
            return;
        }

        // 現在処理中の場合はスキップ
        if (isFetchingRef.current) {
            console.log('🚫 AddContact: 既に処理中のため、スキップします');
            return;
        }

        isFetchingRef.current = true;
        lastFetchTimeRef.current = now;

        try {
            setLoading(true);
            
            if (selectedOption.value === 'group') {
                // グループタブが選択された場合
                const res = await GetAllGroupChatsApi(search);
                setGroups(res.data);
                setContacts([]); // 個人コンタクトをクリア
            } else if (selectedOption.value === 'all' && isTransfer) {
                // 転送モードの「すべて」タブの場合、個人とグループの両方を表示
                const [contactsRes, groupsRes] = await Promise.all([
                    // メンバータブと同様の処理で個人コンタクトを取得
                    Promise.all([
                        GetAllContactsApi('user', search),
                        GetAllContactsApi('admin', search),
                        GetAllContactsApi('manager', search)
                    ]),
                    GetAllGroupChatsApi(search)
                ]);
                
                const allContacts = contactsRes.reduce((acc, res) => [...acc, ...res.data], []);
                setContacts(allContacts);
                setGroups(groupsRes.data);
            } else {
                // 通常の個人コンタクト取得
                if (selectedOption.value === 'user') {
                    const [userRes, adminRes] = await Promise.all([
                        GetAllContactsApi('user', search),
                        GetAllContactsApi('admin', search)
                    ]);
                    let combinedData = [...userRes.data, ...adminRes.data];
                    
                    // グループメンバー追加モードの場合、現在のメンバーを除外
                    if (isGroupMemberAdd && currentMembers.length > 0) {
                        combinedData = combinedData.filter((contact: any) => 
                            !currentMembers.includes(contact._id)
                        );
                    }
                    
                    setContacts(combinedData);
                } else {
                    const res = await GetAllContactsApi(selectedOption.value, search);
                    let filteredData = res.data;
                    
                    // グループメンバー追加モードの場合、現在のメンバーを除外
                    if (isGroupMemberAdd && currentMembers.length > 0) {
                        filteredData = filteredData.filter((contact: any) => 
                            !currentMembers.includes(contact._id)
                        );
                    }
                    
                    setContacts(filteredData);
                }
                setGroups([]); // グループをクリア
            }
        } catch (error) {
            console.error('Error fetching contacts:', error);
        } finally {
            setLoading(false);
            isFetchingRef.current = false;
        }
    }, [selectedOption.value, search, isTransfer, isGroupMemberAdd, currentMembers]);

    // 初期状態でグループメンバー追加モードの場合は複数選択を有効化
    useEffect(() => {
        if (isGroupMemberAdd) {
            setIsMultiSelect(true);
        }
    }, [isGroupMemberAdd]);

    // デバウンス付きfetchContacts呼び出し
    useEffect(() => {
        // タイムアウトをクリア
        if (fetchTimeoutRef.current) {
            clearTimeout(fetchTimeoutRef.current);
        }

        // 800ms遅延してfetchを実行（より安全なデバウンス時間）
        fetchTimeoutRef.current = setTimeout(() => {
            console.log('🔔 AddContact: fetchContacts をトリガー');
            fetchContacts();
        }, 800);

        // クリーンアップ
        return () => {
            if (fetchTimeoutRef.current) {
                clearTimeout(fetchTimeoutRef.current);
            }
        };
    }, [selectedOption.value, search, isTransfer, isGroupMemberAdd, fetchContacts]);

    // グループタブが選択された時に複数選択モードを無効にする
    useEffect(() => {
        if (selectedOption.value === 'group' && isMultiSelect) {
            setIsMultiSelect(false);
            setSelectedContacts([]);
        }
    }, [selectedOption.value, isMultiSelect]);

    // フォーカス時の初回ロード（デバウンスなし）
    useFocusEffect(
        useCallback(() => {
            // 初回ロードのみ、デバウンスをスキップ
            if (fetchTimeoutRef.current) {
                clearTimeout(fetchTimeoutRef.current);
            }
            fetchContacts();
        }, [fetchContacts])
    );

    const handleSearch = (text: string) => {
        setSearch(text);
    };

    const handleContactSelect = (contact: any) => {
        if (onContactSelect) {
            onContactSelect(contact);
        }
    };

    const handleSelectToggle = (contact: any) => {
        console.log("=== handleSelectToggle実行 ===");
        console.log("Contact ID:", contact._id);
        
        setSelectedContacts((prev) => {
            const isSelected = prev.some((c: any) => c._id === contact._id);
            console.log("Contact already selected:", isSelected);
            console.log("Previous selectedContacts:", prev);
            
            let newSelected;
            if (isSelected) {
                newSelected = prev.filter((c: any) => c._id !== contact._id);
                console.log("Removing contact, new list:", newSelected);
            } else {
                newSelected = [...prev, contact];
                console.log("Adding contact, new list:", newSelected);
            }
            
            return newSelected;
        });
    };

    const enableMultiSelect = () => {
        console.log("=== enableMultiSelect called ===");
        console.log("Current isMultiSelect:", isMultiSelect);
        console.log("Setting isMultiSelect to true");
        setIsMultiSelect(true);
        console.log("enableMultiSelect completed");
    };



    const handleCreateGroup = () => {
        console.log("=== handleCreateGroup実行 ===");
        console.log("selectedContacts.length:", selectedContacts.length);
        console.log("selectedContacts:", selectedContacts);
        
        if (selectedContacts.length > 0) {
            console.log("Navigating to CreateGroupChat with preSelectedContacts");
            (navigation as any).navigate('CreateGroupChat', { 
                preSelectedContacts: selectedContacts 
            });
        } else {
            console.log("selectedContacts is empty, not navigating");
        }
    };

    const handleAddToGroup = () => {
        if (selectedContacts.length > 0 && onMembersSelected) {
            const memberIds = selectedContacts.map(contact => contact._id);
            onMembersSelected(memberIds);
            navigation.goBack();
        }
    };

    const handleTransfer = () => {
        if (selectedContacts.length > 0) {
            if (selectedContacts.length === 1 && onContactSelect) {
                // 単一選択の場合は既存の処理
                onContactSelect(selectedContacts[0]);
            } else if (selectedContacts.length > 1 && onMultiContactSelect) {
                // 複数選択の場合は新しい処理
                onMultiContactSelect(selectedContacts);
            }
        }
    };

    // 選択項目のカウント表示を生成する関数
    const getSelectionDisplayText = () => {
        const groupCount = selectedContacts.filter(item => item.isGroup).length;
        const personalCount = selectedContacts.filter(item => !item.isGroup).length;
        
        if (groupCount > 0 && personalCount > 0) {
            return `${personalCount}人+${groupCount}グループ選択`;
        } else if (groupCount > 0) {
            return `${groupCount}グループ選択`;
        } else {
            return `${personalCount}人選択`;
        }
    };

    // 全選択機能
    const handleSelectAll = () => {
        console.log("=== handleSelectAll called ===");
        console.log("Current selectedOption:", selectedOption);
        console.log("Current contacts:", contacts.length);
        console.log("Current groups:", groups.length);
        
        let allItems: any[] = [];
        
        if (selectedOption.value === 'group') {
            // グループタブの場合はグループのみ全選択
            allItems = groups.map((group: any) => ({
                ...group,
                isGroup: true
            }));
        } else if (selectedOption.value === 'all' && isTransfer) {
            // 転送モードの「すべて」タブの場合は個人とグループを全選択
            const individualContacts = contacts.map((contact: any) => ({
                ...contact,
                isGroup: false
            }));
            const groupContacts = groups.map((group: any) => ({
                ...group,
                isGroup: true
            }));
            allItems = [...individualContacts, ...groupContacts];
        } else {
            // 個人コンタクトのみ全選択
            allItems = contacts.map((contact: any) => ({
                ...contact,
                isGroup: false
            }));
        }
        
        console.log("Setting selectedContacts to:", allItems.length, "items");
        setSelectedContacts(allItems);
    };

    // 戻るボタンの処理 - どんな場合でも画面を閉じる
    const handleBackPress = () => {
        console.log('=== handleBackPress called ===');
        console.log('isTransfer:', isTransfer);
        console.log('isMultiSelect:', isMultiSelect);
        console.log('onClose exists:', !!onClose);
        console.log('Always closing screen');
        
        if (onClose) {
            onClose();
        } else {
            console.log('onClose is not provided, using navigation.goBack()');
            navigation.goBack();
        }
    };

    const ContainerComponent = isTransfer ? View : SafeAreaView;

    return (
        <ContainerComponent style={styles.container}>
            {/* header */}
            <View style={styles.headerContainer}>
                <Header 
                    heading={
                        isGroupMemberAdd 
                            ? getSelectionDisplayText()
                            : isMultiSelect 
                                ? getSelectionDisplayText()
                                : 'コンタクト'
                    } 
                    onBackPress={handleBackPress}
                />
                
                {/* 複数選択ボタンまたは完了ボタン */}
                {isGroupMemberAdd ? (
                    <TouchableOpacity 
                        style={[styles.createGroupButton, selectedContacts.length === 0 && styles.buttonDisabled]} 
                        onPress={handleAddToGroup}
                        disabled={selectedContacts.length === 0}
                    >
                        <Text style={[styles.createGroupText, selectedContacts.length === 0 && styles.textDisabled]}>
                            追加
                        </Text>
                    </TouchableOpacity>
                ) : isTransfer ? (
                    <TouchableOpacity 
                        style={[styles.createGroupButton, selectedContacts.length === 0 && styles.buttonDisabled]} 
                        onPress={handleTransfer}
                        disabled={selectedContacts.length === 0}
                    >
                        <Text style={[styles.createGroupText, selectedContacts.length === 0 && styles.textDisabled]}>
                            転送
                        </Text>
                    </TouchableOpacity>
                ) : !isMultiSelect && selectedOption.value !== 'group' ? (
                    <TouchableOpacity style={styles.multiSelectButton} onPress={enableMultiSelect}>
                        <Text style={styles.multiSelectText}>複数選択</Text>
                    </TouchableOpacity>
                ) : selectedOption.value !== 'group' ? (
                    <TouchableOpacity 
                        style={[styles.createGroupButton, selectedContacts.length === 0 && styles.buttonDisabled]} 
                        onPress={handleCreateGroup}
                        disabled={selectedContacts.length === 0}
                    >
                        <Text style={[styles.createGroupText, selectedContacts.length === 0 && styles.textDisabled]}>
                            グループ作成
                        </Text>
                    </TouchableOpacity>
                ) : null}
            </View>

            {/* searchbar */}
            <SearchField
                placeholder='検索'
                onChangeText={handleSearch}
                value={search}
                isfocused={isFocused}
                setIsFocused={setIsFocused}
            />

            <SubSections 
                options={options} 
                selected={selectedOption} 
                setSelected={setSelectedOption} 
                showSelectAllButton={isTransfer}
                onSelectAll={handleSelectAll}
            />

            <ContactWrapper 
                isTransfer={isTransfer} 
                data={contacts} 
                groups={groups}
                loading={loading} 
                modalVisible={modalVisible} 
                setModalVisible={setModalVisible}
                onContactSelect={handleContactSelect}
                isMultiSelect={isMultiSelect}
                selectedContacts={selectedContacts}
                onSelectToggle={handleSelectToggle}
                selectedTab={selectedOption.value}
            />

            {modalVisible && <View style={styles.overlay} />}
        </ContainerComponent>
    )
}

export default AddContact

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: colors.background,
    },
    overlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        zIndex: 1,
    },
    headerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
    },
    multiSelectButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: colors.primary,
        borderRadius: 8,
    },
    multiSelectText: {
        color: colors.white,
        fontSize: 14,
        fontWeight: '600',
    },
    createGroupButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: colors.primary,
        borderRadius: 8,
    },
    createGroupText: {
        color: colors.white,
        fontSize: 14,
        fontWeight: '600',
    },
    buttonDisabled: {
        backgroundColor: colors.grayAlpha40,
    },
    textDisabled: {
        color: colors.grayAlpha60,
    },
})
