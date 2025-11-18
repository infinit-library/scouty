import React, { useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Image,
    StyleSheet,
    Modal,
    Pressable,
} from 'react-native';
import {
    launchImageLibrary,
    launchCamera,
    ImageLibraryOptions,
    CameraOptions,
} from 'react-native-image-picker';
import { colors } from '../../../constants/colors';
import { Icons } from '../../../constants/Icons';

interface IDUploadProps {
    modalVisible: boolean;
    setModalVisible: (visible: boolean) => void;
    imageUri: string | null;
    setImageUri: (uri: string | null) => void;
    needHeading?: boolean;
}

const IDUpload = ({ modalVisible, setModalVisible, imageUri, setImageUri, needHeading = true }: IDUploadProps) => {


    const openImagePicker = () => setModalVisible(true);

    const handleImageSelection = async (fromCamera: boolean) => {
        const options: ImageLibraryOptions & CameraOptions = {
            mediaType: 'photo',
            quality: 0.6,
            includeBase64: true,
            selectionLimit: 1,
        };

        const response = fromCamera
            ? await launchCamera(options)
            : await launchImageLibrary(options);

        if (
            !response.didCancel &&
            !response.errorCode &&
            response.assets &&
            response.assets.length > 0
        ) {
            setImageUri(response.assets[0] || null);
        }

        setModalVisible(false);
    };

    const handleRemoveImage = () => {
        setImageUri(null);
    };

    return (
        <View style={styles.container}>
            {
                needHeading &&
                <>
                    <Text style={styles.title}>公的身分証の提出</Text>
                    <Text style={styles.subTitle}>運転免許証・健康保険証・パスポートなど。</Text>
                </>
            }

            <TouchableOpacity
                style={styles.uploadBox}
                onPress={!imageUri ? openImagePicker : undefined}
                activeOpacity={0.9}
            >
                {imageUri ? (
                    <>
                        <Image source={{ uri: imageUri.uri }} style={styles.imagePreview} />
                        <View style={styles.actionButtons}>
                            <TouchableOpacity style={styles.actionBtn} onPress={openImagePicker}>
                                <Icons.Upload />
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.actionBtn} onPress={handleRemoveImage}>
                                <Icons.Cross />
                            </TouchableOpacity>
                        </View>
                    </>
                ) : (
                    <>
                        <Icons.ImagePicker />
                        <Text style={styles.uploadText}>ファイルをアップロードする</Text>
                    </>
                )}
            </TouchableOpacity>

            {/* 📱 Bottom Modal */}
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
                            onPress={() => handleImageSelection(false)}
                        >
                            <Icons.Picture />
                            <Text style={styles.modalText}>ギャラリーから選択</Text>
                        </Pressable>
                        <Pressable
                            style={[styles.modalOption, styles.radiousBottom]}
                            onPress={() => handleImageSelection(true)}
                        >
                            <Icons.Camera />
                            <Text style={styles.modalText}>カメラで撮影</Text>
                        </Pressable>
                        <Pressable
                            style={[styles.modalOption, styles.fullradius]}
                            onPress={() => setModalVisible(false)}
                        >
                            <Text style={[styles.modalText]}>キャンセル</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

export default IDUpload;

const styles = StyleSheet.create({
    container: {
        flexDirection: 'column',
    },
    title: {
        fontSize: 16,
        color: colors.grayAlpha100,
        fontWeight: '500',
        marginBottom: 2,
    },
    subTitle: {
        fontSize: 12,
        color: colors.grayAlpha40,
        marginBottom: 8,
    },
    uploadBox: {
        width: '100%',
        height: 160,
        backgroundColor: colors.blue5,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.grayAlpha10,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    uploadText: {
        color: colors.primary,
        fontSize: 12,
        fontWeight: '700',
        marginTop: 10,
    },
    imagePreview: {
        width: '100%',
        height: '100%',
        borderRadius: 16,
        resizeMode: 'cover',
    },
    actionButtons: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',
        gap: 10,
    },
    actionBtn: {
        backgroundColor: colors.grayAlpha80,
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 100,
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
});
