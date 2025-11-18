import React, { useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Image,
    StyleSheet,
    Modal,
    Pressable,
    ScrollView,
    Alert,
    ActivityIndicator,
} from 'react-native';
import {
    launchImageLibrary,
    launchCamera,
    ImageLibraryOptions,
    CameraOptions,
    MediaType,
} from 'react-native-image-picker';
import { colors } from '../../constants/colors';
import { Icons } from '../../constants/Icons';

interface SelectedImage {
    uri: string;
    fileName: string;
    fileType: string;
    s3Key?: string;
}

interface ImagePickerProps {
    images: SelectedImage[];
    setImages: (images: SelectedImage[]) => void;
    maxImages?: number;
    onImageUpload?: (fileName: string, fileType: string) => Promise<{ uploadURL: string; key: string }>;
    onImageUploaded?: (imageKey: string) => void;
}

const ImagePickerComponent = ({ 
    images, 
    setImages, 
    maxImages = 5,
    onImageUpload,
    onImageUploaded,
}: ImagePickerProps) => {
    const [modalVisible, setModalVisible] = useState(false);
    const [uploadingImages, setUploadingImages] = useState<Set<string>>(new Set());

    const handleImageSelection = async (fromCamera: boolean) => {
        const options: ImageLibraryOptions & CameraOptions = {
            mediaType: 'photo' as MediaType,
            quality: 0.8,
            includeBase64: false,
            selectionLimit: maxImages - images.length,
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
            const newImages: SelectedImage[] = response.assets.map(asset => ({
                uri: asset.uri || '',
                fileName: asset.fileName || `image_${Date.now()}.jpg`,
                fileType: asset.type || 'image/jpeg',
            }));

            setImages([...images, ...newImages]);

            // Upload images if onImageUpload function is provided
            if (onImageUpload) {
                newImages.forEach(async (image) => {
                    if (image.uri) {
                        setUploadingImages(prev => new Set(prev).add(image.uri));
                        try {
                            const { uploadURL, key } = await onImageUpload(image.fileName, image.fileType);
                            
                            // Upload to S3
                            const response = await fetch(image.uri);
                            const blob = await response.blob();
                            
                            const uploadResponse = await fetch(uploadURL, {
                                method: 'PUT',
                                body: blob,
                                headers: {
                                    'Content-Type': image.fileType,
                                },
                            });

                            if (uploadResponse.ok) {
                                // Update the image with S3 key
                                setImages(prevImages => 
                                    prevImages.map(img => 
                                        img.uri === image.uri 
                                            ? { ...img, s3Key: key }
                                            : img
                                    )
                                );
                                onImageUploaded?.(key);
                            } else {
                                throw new Error('Upload failed');
                            }
                        } catch (error) {
                            console.error('Image upload error:', error);
                            Alert.alert('エラー', '画像のアップロードに失敗しました');
                            // Remove the failed image
                            setImages(prevImages => prevImages.filter(img => img.uri !== image.uri));
                        } finally {
                            setUploadingImages(prev => {
                                const newSet = new Set(prev);
                                newSet.delete(image.uri);
                                return newSet;
                            });
                        }
                    }
                });
            }
        }

        setModalVisible(false);
    };

    const removeImage = (uri: string) => {
        setImages(images.filter(image => image.uri !== uri));
    };

    const canAddMore = images.length < maxImages;

    return (
        <View style={styles.container}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imagesList}>
                {images.map((image, index) => (
                    <View key={index} style={styles.imageContainer}>
                        <Image source={{ uri: image.uri }} style={styles.imagePreview} />
                        {uploadingImages.has(image.uri) && (
                            <View style={styles.uploadingOverlay}>
                                <ActivityIndicator size="small" color={colors.white} />
                            </View>
                        )}
                        <TouchableOpacity
                            style={styles.removeButton}
                            onPress={() => removeImage(image.uri)}
                        >
                            <Icons.Close />
                        </TouchableOpacity>
                    </View>
                ))}
                
                {canAddMore && (
                    <TouchableOpacity
                        style={styles.addButton}
                        onPress={() => setModalVisible(true)}
                        activeOpacity={0.7}
                    >
                        <Icons.Camera />
                        <Text style={styles.addButtonText}>画像を追加</Text>
                    </TouchableOpacity>
                )}
            </ScrollView>

            {/* Image selection modal */}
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

export default ImagePickerComponent;

const styles = StyleSheet.create({
    container: {
        marginVertical: 8,
    },
    imagesList: {
        flexDirection: 'row',
    },
    imageContainer: {
        position: 'relative',
        marginRight: 8,
    },
    imagePreview: {
        width: 80,
        height: 80,
        borderRadius: 8,
        backgroundColor: colors.grayAlpha10,
    },
    uploadingOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 8,
    },
    removeButton: {
        position: 'absolute',
        top: -8,
        right: -8,
        backgroundColor: colors.red,
        borderRadius: 12,
        width: 24,
        height: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    addButton: {
        width: 80,
        height: 80,
        borderRadius: 8,
        borderWidth: 2,
        borderColor: colors.grayAlpha20,
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.grayAlpha5,
    },
    addButtonText: {
        fontSize: 10,
        color: colors.grayAlpha60,
        marginTop: 4,
        textAlign: 'center',
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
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
