import { View, StyleSheet, TouchableOpacity, ActivityIndicator, Platform } from 'react-native'
import React from 'react'
import { SafeAreaView } from 'react-native-safe-area-context';
import Header from '../../components/common/Header';
import { colors } from '../../constants/colors';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { Icons } from '../../constants/Icons';
import SubSections from '../../components/sections/bulletinBoard/SubSections';
import StoreTop from '../../components/sections/storeDetails/StoreTop';
import PrimaryButton from '../../components/buttons/primaryButton';
import { widthPercentageToDP as wp } from 'react-native-responsive-screen';
import StoreBulletin from '../../components/sections/storeDetails/StoreBulletin';
import AddBulletin from '../../components/sections/bulletinBoard/AddBulletin';
import { bookmarkStoreApi, getSingleStoreApi, getStoreBulletinApi, getUserByStoreIdApi, unBookmarkStoreApi } from '../../api/StoreSearchApi';
import { StartChatApi } from '../../api/chatApi';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';

type RootStackParamList = {
    chat: {
        chatId: string;
        receiverId: string;
        receiverName: string;
        receiverImage: string;
        device_id: string;
        lastSeen: string;
    };
    AgoraCall: {
        receiverImage: string;
        receiverName: string;
        receiverId: string;
        device_id: string;
    };
    EditStore: {
        store: any;
    };
    PostBulletin: {
        storeId: string;
    };
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const RightElement = ({ isBookmarked, bookmarkStore, unBookmarkStore, }: any) => {
    return (
        <View style={styles.rightContainer}>
            {
                isBookmarked ? (
                    <TouchableOpacity onPress={unBookmarkStore} activeOpacity={0.7}>
                        <Icons.BookmarkActive />
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity onPress={bookmarkStore} activeOpacity={0.7}>
                        <Icons.BookmarkGray />
                    </TouchableOpacity>
                )
            }
        </View >
    );
};


const options = [
    {
        id: 0,
        title: 'トップ',
    },
    {
        id: 1,
        title: '店舗掲示板',
    },
];

const StoreDetails = () => {
    const route = useRoute();
    const { storeId } = route.params;
    const navigation = useNavigation<NavigationProp>();
    const [selectedOption, setSelectedOption] = React.useState<any>(options[0]);
    const [loading, setLoading] = React.useState(false);
    const [data, setData] = React.useState<any>([]);
    const [bulletinData, setBulletinData] = React.useState<any>([]);
    const [isBookmarked, setIsBookmarked] = React.useState(data?.isBookmarked || false);
    const user = useSelector((state: any) => state.user.user);

    const fetchData = React.useCallback(async () => {
        setLoading(true);
        try {
            const res = await getSingleStoreApi(storeId);
            setData(res.data);
            console.log('res.data:', res.data);
            setIsBookmarked(res.data.isBookmarked);
        } catch (error) {
            console.log('Error fetching store data:', error);
        }
        setLoading(false);
    }, [storeId]);

    const fetchBulletin = React.useCallback(async () => {
        try {
            const res = await getStoreBulletinApi(storeId);
            setBulletinData(res.data);
        } catch (error) {
            console.log('Error fetching bulletin data:', error);
        }
    }, [storeId]);

    useFocusEffect(
        React.useCallback(() => {
            fetchData();
            fetchBulletin();

        }, [fetchData, fetchBulletin])
    );

    const bookmarkStore = async () => {
        try {
            await bookmarkStoreApi({ storeId });
            setIsBookmarked(!isBookmarked);
        } catch (error) {
            console.log('Error bookmarking store:', error);
        }
    };

    const unBookmarkStore = async () => {
        try {
            await unBookmarkStoreApi(storeId);
            setIsBookmarked(!isBookmarked);
        } catch (error) {
            console.log('Error unbookmarking store:', error);
        }
    };

    const handleStartChat = async () => {
        try {
            const res2 = await getUserByStoreIdApi(storeId);
            console.log('res2:', res2);
            const res = await StartChatApi({ receiverId: res2.data?.[0]?._id });
            console.log('res chat:', res);
            navigation.navigate('chat', {
                chatId: res?.data?._id,
                receiverId: res2.data?.[0]?._id,
                receiverName: res2.data?.[0]?.displayName || `${res2.data?.[0]?.firstName || ''} ${res2.data?.[0]?.lastName || ''}`.trim() || 'ユーザー',
                receiverImage: res2.data?.[0]?.profilePicture,
                    device_id: res2.data?.[0]?.device_id,
                    lastSeen: res2.data?.[0]?.lastSeen
            });
        } catch (error) {
            console.error('Error starting chat:', error);
        }
    };

    const handleStartCall = async () => {
        try {
            const res2 = await getUserByStoreIdApi(storeId);
            console.log('res2:', res2);
        navigation.navigate('AgoraCall', {
            receiverImage: res2.data?.[0]?.profilePicture,
            receiverName: res2.data?.[0]?.displayName || `${res2.data?.[0]?.firstName || ''} ${res2.data?.[0]?.lastName || ''}`.trim() || 'ユーザー',
            receiverId: res2.data?.[0]?._id,
                device_id: res2.data?.[0]?.device_id
            });
        } catch (error) {
            console.error('Error starting call:', error);
        }
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <Header
                    heading={data?.name}
                    rightElement={<RightElement isBookmarked={isBookmarked} bookmarkStore={bookmarkStore} unBookmarkStore={unBookmarkStore} />}
                    onBackPress={() => {
                        navigation.goBack();
                    }}
                />

                <ActivityIndicator size="large" color={colors.primary} />
            </SafeAreaView>
        )
    }

    return (
        <SafeAreaView style={styles.container}>
            <Header
                heading={data?.name}
                rightElement={<RightElement isBookmarked={isBookmarked} bookmarkStore={bookmarkStore} unBookmarkStore={unBookmarkStore} />}

                onBackPress={() => {
                    navigation.goBack();
                }}
            />

            <SubSections options={options} selected={selectedOption} setSelected={setSelectedOption} />


            {
                selectedOption.id === 0 ? (
                    <StoreTop
                        data={data}
                    />
                ) : (
                    <StoreBulletin loading={loading} data={bulletinData} storeId={data?._id} />
                )
            }

            {/* Button Buttons */}
            <View style={styles.buttons}>
                <View style={[styles.shadow, styles.shadow1]} />
                <View style={[styles.shadow, styles.shadow2]} />
                <PrimaryButton
                    text={"電話"}
                    backgroundColor={colors.blue5}
                    width={wp(42)}
                    borderColor={colors.blue5}
                    textColor={colors.primary}
                    onPress={handleStartCall}
                    icon={true}
                    iconSource={<Icons.Phone />}
                    iconSourceRight={null}
                    disabled={false}
                />
                <PrimaryButton
                    text={"チャット"}
                    width={wp(42)}
                    backgroundColor={colors.blue5}
                    borderColor={colors.blue5}
                    textColor={colors.primary}
                    onPress={handleStartChat}
                    icon={true}
                    iconSource={<Icons.Message />}
                    iconSourceRight={null}
                    disabled={false}
                />
            </View>

            {
                data?.canEdit ?

                    selectedOption.id === 0 ?
                        (
                            <AddBulletin onPress={() => navigation.navigate('EditStore', { store: data })} top={Platform.OS === 'ios' ? 180 : 200} />
                        )
                        :
                        (
                            <AddBulletin onPress={() => navigation.navigate('PostBulletin', { storeId: data?._id })} top={Platform.OS === 'ios' ? 180 : 200} />
                        )
                    :
                    null
            }

            {/* 店舗掲示板の投稿ボタン - メンバー(user)と管理者(admin)のみ表示 */}
            {selectedOption.id === 1 && (user?.role === 'user' || user?.role === 'admin') && !data?.canEdit && (
                <AddBulletin onPress={() => navigation.navigate('PostBulletin', { storeId: data?._id })} top={Platform.OS === 'ios' ? 180 : 200} />
            )}
        </SafeAreaView>
    )
}

export default StoreDetails;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: colors.background,
    },
    rightContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        columnGap: 24,
    },
    iconContainer: {
        width: 24,
        height: 24,
        borderRadius: 100,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.primary,
    },
    buttonsContainer: {
        backgroundColor: colors.background,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 16,
    },
    buttons: {
        width: "100%",
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingVertical: 16,
        alignItems: 'center',
        flexDirection: 'row',
        backgroundColor: colors.white,
    },

    shadow: {
        ...StyleSheet.absoluteFillObject, // Makes the shadow cover the card,
    },
    shadow1: {
        shadowColor: 'rgba(0, 0, 0, 0.05)',
        backgroundColor: colors.white,
        shadowOpacity: 0.5,
        shadowOffset: { width: 0, height: -20 },
        shadowRadius: 10,
        elevation: -2, // For Android shadow
    },
    shadow2: {
        shadowColor: 'rgba(0, 0, 0, 0.1)',
        shadowOpacity: 0.5,
        backgroundColor: colors.white,
        shadowOffset: { width: 0, height: -20 },
        shadowRadius: 25,
        elevation: -3, // For Android shadow
    },
})
