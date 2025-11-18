import { View, Text, StyleSheet, SafeAreaView, ScrollView, TextInput, TouchableOpacity, Animated, ActivityIndicator, Pressable, Alert } from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import { colors } from '../../constants/colors';
import { SelectList } from 'react-native-dropdown-select-list';
import { Icons } from '../../constants/Icons';
import TextField from '../../components/fields/TextField';
import { widthPercentageToDP as wp } from 'react-native-responsive-screen';
import BottomButtons from '../../components/common/BottomButtons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { SearchUsersByNameApi } from '../../api/ProfileApi';
import { getKeywordListApi } from '../../api/StoreSearchApi';
import { createFormRecordApi, getFormRecordByIdApi, updateFormRecordApi, deleteFormRecordApi } from '../../api/FormRecordApi';
import { getFormRecordsApi } from '../../api/FormRecordApi';
import DatePicker from 'react-native-date-picker';
import { getAreaApi } from '../../api/AreaAPis';

interface FormCreationRouteParams {
    form_id?: string;
    data?: {
        _id: string;
        user: {
            _id: string;
            firstName: string;
            lastName: string;
        };
        dateOfEntry: string;
        area: string;
        introduction: {
            _id: string;
            firstName: string;
            lastName: string;
        };
        storeId: {
            _id: string;
            storeName: string;
            storeImage: string;
            storeAddress: string;
            Industry: {
                _id: string;
                industryName: string;
            };
        };
        realName: string;
        minamotoName: string;
        sbContent: string;
        recordType: string;
        status: string;
        collectionMethod: string;
        collectionStatus: string;
        is_full_back: boolean;
        is_unknown: boolean;
    };
}

const data = [
    { key: '1', value: '飲食' },
    { key: '2', value: '美容' },
    { key: '3', value: '小売' },
    { key: '4', value: 'サービス' },
    { key: '5', value: 'その他' },
]

const radioOptions = [
    { key: '1', label: '新規' },
    { key: '2', label: '引継' },
    { key: '3', label: '体入' },
];

interface User {
    _id: string;
    firstName: string;
    lastName: string;
    displayName?: string;
    role: string;
}

interface SubArea {
    id: string;
    name: string;
}

interface Area {
    id: string;
    area: string;
    subAreas: SubArea[];
}

const FormCreation = () => {
    const navigation = useNavigation();
    const route = useRoute<RouteProp<Record<string, FormCreationRouteParams>, string>>();
    const formData = route.params?.data;
    const isEditMode = !!formData;
    console.log("formData", formData)

    const [dateofentry, setDateofEntry] = React.useState<string>(formData?.dateOfEntry || '');
    const [area, setArea] = React.useState<string>(formData?.area || '');
    const [storeName, setStoreName] = React.useState<string>(formData?.storeId?.storeName || '');
    const [realName, setRealName] = React.useState<string>(formData?.realName || '');
    const [minamotoName, setMinamotoName] = React.useState<string>(formData?.minamotoName || '');
    const [sbcontent, setSbContent] = React.useState<string>(formData?.sbContent || '');
    const [selectedOption, setSelectedOption] = useState<string>(() => {
        if (!formData?.recordType) return '';
        const recordTypeMap = {
            '新規': '1',
            '引継': '2',
            '体入': '3'
        };
        return recordTypeMap[formData.recordType as keyof typeof recordTypeMap] || '';
    });
    const [storeId, setStoreId] = useState<string>(formData?.storeId?._id || '');
    const [selectedUser, setSelectedUser] = useState<User | null>(formData?.user ? {
        _id: formData.user._id,
        firstName: formData.user.firstName,
        lastName: formData.user.lastName,
        role: ''
    } : null);
    const [searchQuery, setSearchQuery] = useState<string>(formData?.introduction ? 
        (formData.introduction.displayName || `${formData.introduction.firstName || ''} ${formData.introduction.lastName || ''}`.trim() || 'ユーザー') : '');
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
    const animatedHeight = useRef(new Animated.Value(0)).current;
    const animatedOpacity = useRef(new Animated.Value(0)).current;
    const [storeSearchResults, setStoreSearchResults] = useState<any[]>([]);
    const [isStoreSearching, setIsStoreSearching] = useState(false);
    const [isStoreDropdownOpen, setIsStoreDropdownOpen] = useState(false);
    const animatedStoreHeight = useRef(new Animated.Value(0)).current;
    const animatedStoreOpacity = useRef(new Animated.Value(0)).current;
    const [openDate, setOpenDate] = React.useState<boolean>(false);
    const [tempDate, setTempDate] = useState<Date | null>(null);
    const [subAreas, setSubAreas] = useState<any[]>([]);
    const [isAreaDropdownOpen, setIsAreaDropdownOpen] = useState(false);
    const animatedAreaHeight = useRef(new Animated.Value(0)).current;
    const animatedAreaOpacity = useRef(new Animated.Value(0)).current;
    const [filteredSubAreas, setFilteredSubAreas] = useState<any[]>([]);

    useEffect(() => {
        const fetchArea = async () => {
            try {
                const res = await getAreaApi();
                const areasData = res.data.areas as Area[];
                // Extract all subareas from all areas
                const allSubAreas = areasData.flatMap((area: Area) =>
                    area.subAreas.map((subArea: SubArea) => ({
                        key: subArea.id,
                        value: subArea.name
                    }))
                );
                setSubAreas(allSubAreas);
            } catch (error) {
                console.error('Error fetching areas:', error);
            }
        }
        fetchArea();
    }, []);

    useEffect(() => {
        if (searchQuery) {
            fetchUsers(searchQuery);
        }
    }, [searchQuery]);

    useEffect(() => {
        if (isDropdownOpen) {
            Animated.parallel([
                Animated.timing(animatedHeight, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: false,
                }),
                Animated.timing(animatedOpacity, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: false,
                }),
            ]).start();
        } else {
            Animated.parallel([
                Animated.timing(animatedHeight, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: false,
                }),
                Animated.timing(animatedOpacity, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: false,
                }),
            ]).start();
        }
    }, [isDropdownOpen]);

    const fetchUsers = async (name: string) => {
        try {
            setIsLoading(true);
            const response = await SearchUsersByNameApi(name);
            const nonManagerUsers = response.data.filter((user: User) => user.role !== 'manager');
            setUsers(nonManagerUsers);
        } catch (error) {
            console.error('Error fetching users:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const userData = users.map(user => ({
        key: user._id,
        value: user.displayName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'ユーザー'
    }));

    const handleSubmit = async () => {
        try {
            if (isEditMode && !formData) {
                throw new Error('Form data is required for edit mode');
            }

            // Validate required fields
            if (!dateofentry) {
                Alert.alert('エラー', '入店日を選択してください。');
                return;
            }
            if (!area) {
                Alert.alert('エラー', 'エリアを選択してください。');
                return;
            }
            if (!storeId) {
                Alert.alert('エラー', '店舗を選択してください。');
                return;
            }
            if (!realName.trim()) {
                Alert.alert('エラー', '本名を入力してください。');
                return;
            }
            if (!minamotoName.trim()) {
                Alert.alert('エラー', '源氏名を入力してください。');
                return;
            }
            if (!sbcontent.trim()) {
                Alert.alert('エラー', 'SB内容を入力してください。');
                return;
            }
            if (!selectedOption) {
                Alert.alert('エラー', '記録タイプを選択してください。');
                return;
            }

            // Map selectedOption to recordType
            const recordTypeMap = {
                '1': '新規',
                '2': '引継',
                '3': '体入'
            };

            const submitData = {
                introduction: selectedUser?._id,
                dateOfEntry: dateofentry,
                area,
                storeId: storeId,
                realName,
                minamotoName,
                sbContent: sbcontent,
                recordType: recordTypeMap[selectedOption as keyof typeof recordTypeMap]
            };

            let response;
            if (isEditMode && formData && formData._id) {
                response = await updateFormRecordApi(formData._id, submitData);
            } else {
                response = await createFormRecordApi(submitData);
            }

            if (response.success) {
                Alert.alert('Success', isEditMode ? 'フォームが正常に更新されました。' : 'フォームが正常に作成されました。', [
                    {
                        text: 'OK',
                        onPress: () => {
                            navigation.goBack();
                        }
                    }
                ]);
            }
        } catch (error: any) {
            console.error('Error submitting form:', error);
            Alert.alert(
                'Error',
                error.response?.data?.message || (isEditMode ? 'フォームの更新中にエラーが発生しました。' : 'フォームの作成中にエラーが発生しました。')
            );
        }
    };

    const toggleDropdown = () => {
        setIsDropdownOpen(!isDropdownOpen);
    };

    const handleUserSelect = (user: User) => {
        setSelectedUser(user);
        setSearchQuery(user.displayName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'ユーザー');
        setIsDropdownOpen(false);
    };

    const handleOutsidePress = () => {
        if (isDropdownOpen) {
            setIsDropdownOpen(false);
        }
        if (isStoreDropdownOpen) {
            setIsStoreDropdownOpen(false);
        }
    };

    useEffect(() => {
        const searchStores = async () => {
            if (storeName.length > 0) {
                try {
                    setIsStoreSearching(true);
                    const response = await getKeywordListApi({ searchTerm: storeName });
                    console.log(response.data);
                    setStoreSearchResults(response.data);
                } catch (error) {
                    console.error('Error searching stores:', error);
                } finally {
                    setIsStoreSearching(false);
                }
            } else {
                setStoreSearchResults([]);
            }
        };

        const timeoutId = setTimeout(searchStores, 500);
        return () => clearTimeout(timeoutId);
    }, [storeName]);

    useEffect(() => {
        if (isStoreDropdownOpen) {
            Animated.parallel([
                Animated.timing(animatedStoreHeight, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: false,
                }),
                Animated.timing(animatedStoreOpacity, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: false,
                }),
            ]).start();
        } else {
            Animated.parallel([
                Animated.timing(animatedStoreHeight, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: false,
                }),
                Animated.timing(animatedStoreOpacity, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: false,
                }),
            ]).start();
        }
    }, [isStoreDropdownOpen]);

    const handleStoreSelect = (store: any) => {
        setStoreName(store.name);
        setStoreId(store._id);
        setIsStoreDropdownOpen(false);
    };

    const handleDateConfirm = (selectedDate: Date) => {
        setOpenDate(false);
        setDateofEntry(selectedDate.toISOString());
        setTempDate(selectedDate);
    };

    const handleDateCancel = () => {
        setOpenDate(false);
        setTempDate(null);
    };

    const handleDelete = async () => {
        if (!formData?._id) return;

        Alert.alert(
            '確認',
            'この記録を削除してもよろしいですか？',
            [
                {
                    text: 'キャンセル',
                    style: 'cancel'
                },
                {
                    text: '削除',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const response = await deleteFormRecordApi(formData._id);
                            if (response.success) {
                                Alert.alert('成功', '記録が正常に削除されました。', [
                                    {
                                        text: 'OK',
                                        onPress: () => {
                                            navigation.goBack();
                                        }
                                    }
                                ]);
                            }
                        } catch (error: any) {
                            console.error('Error deleting record:', error);
                            Alert.alert(
                                'エラー',
                                error.response?.data?.message || '記録の削除中にエラーが発生しました。'
                            );
                        }
                    }
                }
            ]
        );
    };

    const RightElement = () => {
        if (!isEditMode) return null;

        return (
            <TouchableOpacity onPress={handleDelete} style={{ padding: 8 }}>
                <Icons.More />
            </TouchableOpacity>
        );
    };

    useEffect(() => {
        if (isAreaDropdownOpen) {
            Animated.parallel([
                Animated.timing(animatedAreaHeight, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: false,
                }),
                Animated.timing(animatedAreaOpacity, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: false,
                }),
            ]).start();
        } else {
            Animated.parallel([
                Animated.timing(animatedAreaHeight, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: false,
                }),
                Animated.timing(animatedAreaOpacity, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: false,
                }),
            ]).start();
        }
    }, [isAreaDropdownOpen]);

    useEffect(() => {
        if (area) {
            const filtered = subAreas.filter(subArea =>
                subArea.value.toLowerCase().includes(area.toLowerCase())
            );
            setFilteredSubAreas(filtered);
            setIsAreaDropdownOpen(true);
        } else {
            setFilteredSubAreas([]);
            setIsAreaDropdownOpen(false);
        }
    }, [area, subAreas]);

    const handleAreaSelect = (selectedArea: any) => {
        console.log("selectedArea", selectedArea.value)
        setArea(selectedArea.value);
        setIsAreaDropdownOpen(false);
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.heading}>依頼表作成</Text>
                <RightElement />
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 24 }}
            >
                <Pressable onPress={handleOutsidePress} style={{ flex: 1 }}>
                    <View style={styles.textContainer}>
                        <View style={styles.searchContainer}>
                            <TextInput
                                style={[styles.boxStyles, { flex: 1, color: colors.primary }]}
                                placeholder="紹介窓口"
                                onChangeText={(text) => {
                                    setSearchQuery(text);
                                    setIsDropdownOpen(true);
                                }}
                                placeholderTextColor={colors.blue40}
                                value={searchQuery}
                            />
                            <TouchableOpacity
                                style={{
                                    position: 'absolute',
                                    right: 16,
                                }}
                                onPress={toggleDropdown}
                            >
                                <Icons.Dropdown />
                            </TouchableOpacity>
                        </View>
                        {(isLoading || users.length > 0) && (
                            <Animated.View
                                style={[
                                    styles.resultsContainer,
                                    {
                                        opacity: animatedOpacity,
                                        maxHeight: animatedHeight.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [0, 200]
                                        }),
                                        transform: [{
                                            translateY: animatedHeight.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: [-20, 0]
                                            })
                                        }]
                                    }
                                ]}
                            >
                                {isLoading ? (
                                    <View style={styles.loadingContainer}>
                                        <ActivityIndicator color={colors.primary} />
                                    </View>
                                ) : (
                                    users.map((user) => (
                                        <TouchableOpacity
                                            key={user._id}
                                            style={styles.userItem}
                                            onPress={() => handleUserSelect(user)}
                                        >
                                            <Text style={styles.userName}>{user.displayName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'ユーザー'}</Text>
                                        </TouchableOpacity>
                                    ))
                                )}
                            </Animated.View>
                        )}
                    </View>

                    <View style={styles.textContainer}>
                        <TouchableOpacity
                            style={[styles.boxStyles, styles.dateButton]}
                            activeOpacity={0.8}
                            onPress={() => setOpenDate(true)}
                        >
                            <Text style={styles.inputStyles}>
                                {dateofentry ? new Intl.DateTimeFormat('ja-JP', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                }).format(new Date(dateofentry)) : '日付を選択'}
                            </Text>
                            <View style={styles.dropdownIcon}>
                                <Icons.Dropdown />
                            </View>
                        </TouchableOpacity>
                        <DatePicker
                            theme='light'
                            modal
                            open={openDate}
                            date={tempDate || new Date()}
                            onConfirm={handleDateConfirm}
                            onCancel={handleDateCancel}
                            mode="date"
                            locale="ja"
                        />
                    </View>

                    <View style={styles.textContainer}>
                        <View style={styles.searchContainer}>
                            <TextInput
                                style={[styles.boxStyles, { flex: 1, color: colors.primary }]}
                                placeholder="エリア"
                                onChangeText={(text) => {
                                    setArea(text);
                                }}
                                placeholderTextColor={colors.blue40}
                                value={area}
                            />
                            <TouchableOpacity
                                style={{
                                    position: 'absolute',
                                    right: 16,
                                }}
                                onPress={() => setIsAreaDropdownOpen(!isAreaDropdownOpen)}
                            >
                                <Icons.Dropdown />
                            </TouchableOpacity>
                        </View>
                        {filteredSubAreas.length > 0 && (
                            <Animated.View
                                style={[
                                    styles.resultsContainer,
                                    {
                                        opacity: animatedAreaOpacity,
                                        maxHeight: animatedAreaHeight.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [0, 200]
                                        }),
                                        transform: [{
                                            translateY: animatedAreaHeight.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: [-20, 0]
                                            })
                                        }]
                                    }
                                ]}
                            >
                                {filteredSubAreas.map((subArea) => (
                                    <TouchableOpacity
                                        key={subArea.key}
                                        style={styles.userItem}
                                        onPress={() => handleAreaSelect(subArea)}
                                    >
                                        <Text style={styles.userName}>{subArea.value}</Text>
                                    </TouchableOpacity>
                                ))}
                            </Animated.View>
                        )}
                    </View>

                    <View style={styles.textContainer}>
                        <View style={styles.searchContainer}>
                            <TextInput
                                style={[styles.boxStyles, { flex: 1, color: colors.primary }]}
                                placeholder="店舗名"
                                onChangeText={(text) => {
                                    setStoreName(text);
                                    setIsStoreDropdownOpen(true);
                                }}
                                placeholderTextColor={colors.blue40}
                                value={storeName}
                            />
                            <TouchableOpacity
                                style={{
                                    position: 'absolute',
                                    right: 16,
                                }}
                                onPress={() => setIsStoreDropdownOpen(!isStoreDropdownOpen)}
                            >
                                <Icons.Dropdown />
                            </TouchableOpacity>
                        </View>
                        {(isStoreSearching || storeSearchResults.length > 0) && (
                            <Animated.View
                                style={[
                                    styles.resultsContainer,
                                    {
                                        opacity: animatedStoreOpacity,
                                        maxHeight: animatedStoreHeight.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [0, 200]
                                        }),
                                        transform: [{
                                            translateY: animatedStoreHeight.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: [-20, 0]
                                            })
                                        }]
                                    }
                                ]}
                            >
                                {isStoreSearching ? (
                                    <View style={styles.loadingContainer}>
                                        <ActivityIndicator color={colors.primary} />
                                    </View>
                                ) : (
                                    storeSearchResults.map((store) => (
                                        <TouchableOpacity
                                            key={store._id}
                                            style={styles.userItem}
                                            onPress={() => handleStoreSelect(store)}
                                        >
                                            <Text style={styles.userName}>{store.name}</Text>
                                        </TouchableOpacity>
                                    ))
                                )}
                            </Animated.View>
                        )}
                    </View>

                    <View style={styles.textContainer}>
                        <TextField
                            placeholder="本名"
                            onChange={setRealName}
                            width={wp(90)}
                            value={realName}
                        />
                    </View>

                    <View style={styles.textContainer}>
                        <TextField
                            placeholder="源氏名"
                            onChange={setMinamotoName}
                            width={wp(90)}
                            value={minamotoName}
                        />
                    </View>

                    <View style={styles.textContainer}>
                        <TextField
                            value={sbcontent}
                            placeholder="SB内容"
                            onChange={setSbContent}
                            width={wp(90)}
                        />
                    </View>

                    <View style={styles.textContainer}>
                        {radioOptions.map((option) => (
                            <TouchableOpacity
                                key={option.key}
                                style={styles.radioContainer}
                                onPress={() => setSelectedOption(option.key)}
                            >
                                <View
                                    style={[
                                        styles.radioButton,
                                        selectedOption === option.key && styles.radioButtonSelected,
                                    ]}
                                >
                                    <View style={{ backgroundColor: selectedOption === option.key ? colors.primary : 'transparent', width: 10, height: 10, borderRadius: 6 }} />
                                </View>
                                <Text style={styles.radioLabel}>{option.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </Pressable>

                <BottomButtons
                    primaryPress={handleSubmit}
                    isScrolledToBottom={true}
                    style={{ paddingBottom: 0, backgroundColor: colors.background }}
                    text="確定"
                    isBackButton={true}
                    backPress={() => navigation.goBack()}
                />
            </ScrollView>
        </SafeAreaView>
    );
};

export default FormCreation;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        marginBottom: 32,
    },
    heading: {
        fontSize: 20,
        fontWeight: '600',
        paddingHorizontal: 24,
        marginBottom: 32,
    },
    textContainer: {
        width: '100%',
        flexDirection: 'column',
        paddingHorizontal: 24,
        paddingTop: 24,
    },
    labelText: {
        fontSize: 14,
        fontWeight: '700',
        marginBottom: 4,
        color: colors.grayAlpha100,
    },
    dropdownStyles:
    {
        position: 'absolute',
        top: 32,
        left: 0,
        right: 0,
        zIndex: 9999,
        backgroundColor: colors.blue5,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.blue5,
    },
    boxStyles: {
        backgroundColor: colors.blue5,
        borderColor: colors.blue5,
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    inputStyles: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: '500',
        minWidth: 52,
    },
    dropdownTextStyles: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: '500',
    },
    dropdownIcon: {
        width: 16,
        height: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    radioContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    radioButton: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: 'rgba(24, 23, 26, 0.3)',
        marginRight: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    radioButtonSelected: {
        borderColor: colors.primary,
    },
    radioLabel: {
        fontSize: 14,
        color: colors.grayAlpha100,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        position: 'relative',
    },
    resultsContainer: {
        position: 'absolute',
        top: '130%',
        left: 25,
        right: 0,
        backgroundColor: colors.blue5,
        borderBottomEndRadius: 12,
        borderWidth: 1,
        borderColor: colors.blue5,
        width: '99%',
        zIndex: 1000,
        overflow: 'hidden',
    },
    loadingContainer: {
        padding: 12,
    },
    userItem: {
        padding: 12,
    },
    userName: {
        fontSize: 14,
        color: colors.primary,
        fontWeight: '500',
    },
    dateButton: {
        columnGap: 8,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
});
