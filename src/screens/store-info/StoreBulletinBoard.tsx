import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    SafeAreaView,
    StyleSheet,
    TouchableOpacity,
    Image,
    ScrollView,
    ActivityIndicator,
    Pressable,
    Modal,
} from 'react-native';
import Header from '../../components/common/Header';
import { colors } from '../../constants/colors';
import { Icons } from '../../constants/Icons';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { deleteStoreBulletinApi, getSingleStoreBulletinApi } from '../../api/StoreSearchApi';
import { formatDateTime } from '../../components/sections/bulletinBoard/BulletinCard';


interface RouteParams {
    id: string;
    storeid: string;
}

interface RightElementProps {
    canEdit?: boolean;
    setModalVisible: (visible: boolean) => void;
}

const RightElement = ({ canEdit = false, setModalVisible }: RightElementProps) => {

    if (!canEdit) {
        return null;
    }

    return (
        <TouchableOpacity
            style={styles.moreButton}
            onPress={() => setModalVisible(true)}
            activeOpacity={0.7}>
            <Icons.More />
        </TouchableOpacity>
    );
};

const StoreBulletinBoard = () => {
    const navigate = useNavigation();
    const [loading, setLoading] = useState<boolean>(false);
    const [data, setData] = useState<any>({});
    const [modalVisible, setModalVisible] = useState(false);
    const route = useRoute();
    const { storeid, id } = route.params as RouteParams;

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await getSingleStoreBulletinApi(storeid, id);
            setData(res.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(
        React.useCallback(() => {
            fetchData();
        }, [])
    );

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <Header heading='掲示板に投稿' rightElement={<RightElement canEdit={data?.canEdit} setModalVisible={setModalVisible} />} />
                <View style={styles.contentContainer}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <Header heading='掲示板に投稿' rightElement={<RightElement canEdit={data?.canEdit} setModalVisible={setModalVisible} />} />

            <ScrollView style={styles.contentContainer}>

                <View style={styles.rowBetween}>
                    <View style={styles.addedByContainer}>
                        <Image source={{ uri: data.managerProfilePicture }}
                            style={styles.profileImage}
                        />
                        <Text style={styles.nameText}>{data?.createdBy?.displayName || `${data?.createdBy?.firstName || ''} ${data?.createdBy?.lastName || ''}`.trim() || 'ユーザー'}</Text>
                    </View>

                    <Text style={styles.date}>{formatDateTime(data?.createdAt)}</Text>
                </View>

                <Text style={styles.heading}>{data?.title}</Text>

                <Image
                    source={{ uri: data?.presignedImageUrl }}
                    style={{ width: '100%', height: 180 }}
                    resizeMode='cover'
                />

                <Text style={styles.text}>
                    {data?.description}
                </Text>
            </ScrollView>

            {
                modalVisible && (
                    <View style={styles.overlay} />
                )
            }

            <ManageModal
                modalVisible={modalVisible}
                setModalVisible={setModalVisible}
                storeid={storeid}
                data={data}
            />
        </SafeAreaView >
    );
};

const ManageModal = ({ modalVisible, setModalVisible, storeid, data }: any) => {
    const navigate = useNavigation();

    const handleEdit = () => {
        setModalVisible(false);
        navigate.navigate('PostBulletin', { storeId: storeid, bulletin: data });
    }

    const DeleteBulletin = async () => {
        try {
            await deleteStoreBulletinApi(storeid, data._id);
            setModalVisible(false);
            navigate.goBack();
        } catch (error) {
            console.log(error);
        }
    };

    const handleCancel = () => {
        setModalVisible(false);
    }


    return (
        <Modal
            animationType="slide"
            transparent
            visible={modalVisible}
            onRequestClose={() => setModalVisible(false)}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <Pressable
                        style={[styles.modalOption, styles.radiousTop]}
                        onPress={handleEdit}
                    >
                        <Text style={styles.modalText}>編集</Text>
                    </Pressable>
                    <Pressable
                        style={[styles.modalOption, styles.radiousBottom]}
                        onPress={DeleteBulletin}
                    >
                        <Text style={[styles.modalText, { color: colors.red80 }]}>消去</Text>
                    </Pressable>
                    <Pressable
                        style={[styles.modalOption, styles.fullradius]}
                        onPress={handleCancel}
                    >
                        <Text style={[styles.modalText]}>キャンセル</Text>
                    </Pressable>
                </View>
            </View>
        </Modal >
    );
}

export default StoreBulletinBoard;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    moreButton: {
        backgroundColor: colors.blue5,
        height: 40,
        width: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 8,
        marginTop: 16,
    },
    contentContainer: {
        flex: 1,
        backgroundColor: colors.background,
        borderTopWidth: 1,
        borderColor: colors.grayAlpha10,
        paddingHorizontal: 24,
    },
    rowBetween: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 16,
        paddingBottom: 12,
    },
    addedByContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: 8,

    },
    profileImage: {
        width: 24,
        height: 24,
        borderRadius: 100,
    },
    nameText: {
        fontSize: 12,
        fontWeight: '400',
        color: colors.gray100,
    },
    date: {
        fontSize: 11,
        fontWeight: '400',
        color: colors.gray60,
    },
    heading: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.gray100,
        marginBottom: 16,
    },
    text: {
        marginTop: 16,
        fontSize: 12,
        fontWeight: '400',
        color: colors.grayAlpha100,
        lineHeight: 20,
        marginBottom: 16,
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
    modalText: {
        fontSize: 14,
        fontWeight: '400',
        color: colors.grayAlpha100,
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

});
