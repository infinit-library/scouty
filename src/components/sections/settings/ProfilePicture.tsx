import React from 'react';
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
    setImageUri: (file: any) => void;
    needHeading?: boolean;
}

const ProfilePicture = ({ modalVisible, setModalVisible, imageUri, setImageUri }: IDUploadProps) => {
    const openImagePicker = () => setModalVisible(true);

    const handleImageSelection = async (fromCamera: boolean) => {
        const options: ImageLibraryOptions & CameraOptions = {
            mediaType: 'photo',
            quality: 0.8,
            includeBase64: false,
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
            const selectedFile = response.assets[0];
            setImageUri(selectedFile);
        }

        setModalVisible(false);
    };
    
    return (
        <View style={styles.container}>
            <TouchableOpacity
                style={styles.uploadBox}
                onPress={!imageUri ? openImagePicker : undefined}
                activeOpacity={0.9}
            >
                {imageUri ? (
                    <>
                        <Image 
                            source={{ 
                                uri: imageUri,
                                headers: {
                                    Accept: 'image/*',
                                },
                                cache: 'reload'
                            }} 
                            style={styles.imagePreview}
                            onError={(error) => {
                                console.error('Image loading error:', error.nativeEvent);
                                console.log('Failed to load image from URI:', imageUri);
                                
                                // Try to fix the URL if it's using the wrong region
                                if (imageUri.includes('us-east-1')) {
                                    const fixedUri = imageUri.replace('us-east-1', 'eu-north-1');
                                    console.log('Trying fixed URI:', fixedUri);
                                    setImageUri({ uri: fixedUri });
                                } else if (imageUri.includes('ap-northeast-1')) {
                                    const fixedUri = imageUri.replace('ap-northeast-1', 'eu-north-1');
                                    console.log('Trying fixed URI:', fixedUri);
                                    setImageUri({ uri: fixedUri });
                                } else {
                                    // If all region fixes fail, show a fallback image
                                    console.log('All region fixes failed, showing fallback image');
                                    // Don't set to null immediately, let the component handle fallback gracefully
                                }
                            }}
                            onLoad={() => {
                                console.log('Image loaded successfully from URI:', imageUri);
                            }}
                            defaultSource={require('../../../assets/images/person.png')}
                            progressiveRenderingEnabled={true}
                        />
                        <View style={styles.actionButtons}>
                            <TouchableOpacity style={styles.actionBtn} onPress={openImagePicker}>
                                <Icons.Upload />
                            </TouchableOpacity>
                        </View>
                    </>
                ) : (
                    <>
                        <Image 
                            source={require('../../../assets/images/person.png')}
                            style={styles.imagePreview}
                        />
                        <View style={styles.actionButtons}>
                            <TouchableOpacity style={styles.actionBtn} onPress={openImagePicker}>
                                <Icons.Upload />
                            </TouchableOpacity>
                        </View>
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

export default ProfilePicture;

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
        width: 112,
        height: 112,
        borderRadius: 1000,
        backgroundColor: colors.blue5,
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
