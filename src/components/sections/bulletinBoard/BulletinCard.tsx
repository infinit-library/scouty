import { View, Text, StyleSheet, Image, TouchableOpacity, TextInput, ScrollView, Alert, Platform, Linking } from 'react-native'
import React, { useState, type FC } from 'react'
import { colors } from '../../../constants/colors'
import Tag from './Tag'
import { Icons } from '../../../constants/Icons'
import { useNavigation } from '@react-navigation/native'
import { LikeBulletinApi } from '../../../api/BulletinApi'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { getNotificationApi } from '../../../api/NotificationAPi'
import { useSelector } from 'react-redux'
import { processProfileImageUrl, logImageLoadError, logImageLoadSuccess } from '../../../utils/cleanImageUrl'
import { formatJapaneseDate } from '../../../utils/dateUtils'
import ImageViewing from 'react-native-image-viewing'
import { CameraRoll } from '@react-native-camera-roll/camera-roll'
import RNFS from 'react-native-fs'
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions'
import { images as appImages } from '../../../constants/images'

interface BulletinCardProps {
  data: {
    _id: string;
    profilePicture?: string;
    bulletinType: string;
    title: string;
    description: string;
    images?: string[];
    likesCount: number;
    likedByUser: boolean;
    commentsCount: number;
    publishDate: string;
    publishTime: string;
    createdAt: string;
    unreadCount?: number;
    user: {
        _id: string;
        firstName: string;
        lastName?: string;
        displayName?: string;
        device_id: string;
    };
  };
}

const BulletinCard: FC<BulletinCardProps> = ({ data }) => {

    const [likesCount, setLikesCount] = useState(data.likesCount); // Initialize with data.likesCount
    const [likedByUser, setLikedByUser] = useState(data.likedByUser); // Initialize with data.likedByUser
    const [isImageViewerVisible, setIsImageViewerVisible] = useState(false);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    const insets = useSafeAreaInsets();
    const userData = useSelector((state: any) => state.user.user);

console.log(data);
    const likeBulletin = async () => {
        try {
            const res = await LikeBulletinApi(data._id);
            console.log(res);

            // Update the state to trigger a re-render
            setLikesCount(res.likesCount);
            setLikedByUser(res.liked);
            
            // Only send notification when liking the post
            if (res.liked) {
                await getNotificationApi({
                    device_id: data.user.device_id,
                    text: data.title,
                    userName: `${userData.firstName}`,
                    heading: `${userData.firstName} Liked your Bulletin`,
                    user_id: data.user._id,
                    setting_key: "likesAndCommentsNotification",
                    userImage: userData.profilePicture || '',
                    isCall: false
                });
            }
        } catch (error) {
            console.log(error);
        }
    };

    const handleImagePress = (index: number) => {
        setCurrentImageIndex(index);
        setIsImageViewerVisible(true);
    };

    const ensurePhotoLibraryPermission = async () => {
        console.log('🔐 [BulletinCard Permission] 権限チェック開始');
        
        let permission;
        if (Platform.OS === 'ios') {
            const iosVersion = parseInt(Platform.Version as string, 10);
            console.log('🔐 [BulletinCard Permission] iOSバージョン:', iosVersion);
            
            if (iosVersion >= 14) {
                permission = PERMISSIONS.IOS.PHOTO_LIBRARY_ADD_ONLY;
                console.log('🔐 [BulletinCard Permission] iOS 14+ 用権限:', permission);
            } else {
                permission = PERMISSIONS.IOS.PHOTO_LIBRARY;
                console.log('🔐 [BulletinCard Permission] iOS 13以前用権限:', permission);
            }
        } else {
            permission = Platform.Version >= 33
                ? PERMISSIONS.ANDROID.READ_MEDIA_IMAGES
                : PERMISSIONS.ANDROID.WRITE_EXTERNAL_STORAGE;
            console.log('🔐 [BulletinCard Permission] Android用権限:', permission);
        }

        let permissionStatus = await check(permission);
        console.log('🔐 [BulletinCard Permission] 初回チェック結果:', permissionStatus);

        // unavailableの場合、iOS 14以前の権限を試す
        if (permissionStatus === RESULTS.UNAVAILABLE && Platform.OS === 'ios') {
            console.log('🔐 [BulletinCard Permission] unavailableのため、PHOTO_LIBRARYにフォールバック');
            permission = PERMISSIONS.IOS.PHOTO_LIBRARY;
            permissionStatus = await check(permission);
            console.log('🔐 [BulletinCard Permission] フォールバック後の結果:', permissionStatus);
        }

        // 権限が未確認または拒否されている場合は、権限をリクエスト
        if (permissionStatus === RESULTS.DENIED || permissionStatus === RESULTS.UNAVAILABLE) {
            console.log('🔐 [BulletinCard Permission] 権限リクエストを表示');
            permissionStatus = await request(permission);
            console.log('🔐 [BulletinCard Permission] リクエスト後の結果:', permissionStatus);
        }

        // 権限がブロックされている場合は設定アプリへ誘導
        if (permissionStatus === RESULTS.BLOCKED) {
            console.log('🔐 [BulletinCard Permission] 権限がブロックされています');
            Alert.alert(
                '権限が必要です',
                '画像を保存するには写真ライブラリへのアクセスを許可してください。設定アプリで「Scouty > 写真」から「追加のみ許可」または「すべての写真」を選択してください。',
                [
                    { text: 'キャンセル', style: 'cancel' },
                    { text: '設定を開く', onPress: () => Linking.openSettings() },
                ],
            );
            return false;
        }

        const granted = permissionStatus === RESULTS.GRANTED || permissionStatus === RESULTS.LIMITED;
        console.log('🔐 [BulletinCard Permission] 最終結果 - 許可:', granted, 'ステータス:', permissionStatus);

        if (!granted) {
            console.log('🔐 [BulletinCard Permission] 権限が拒否されました');
            Alert.alert(
                '権限が拒否されました',
                '画像を保存するには写真ライブラリへのアクセス権限が必要です。',
            );
        }

        return granted;
    };

    const handleDownloadImage = async () => {
        console.log('💾 [BulletinCard Save] 画像保存処理開始');
        console.log('💾 [BulletinCard Save] images:', data.images);
        console.log('💾 [BulletinCard Save] currentImageIndex:', currentImageIndex);
        
        if (!data.images || data.images.length === 0) {
            console.log('💾 [BulletinCard Save] 画像が存在しません');
            return;
        }
        
        console.log('💾 [BulletinCard Save] 権限チェック開始');
        const hasPermission = await ensurePhotoLibraryPermission();
        console.log('💾 [BulletinCard Save] 権限チェック結果:', hasPermission);
        
        if (!hasPermission) {
            console.log('💾 [BulletinCard Save] 権限がないため処理を中断');
            return;
        }

        const imageUrl = data.images[currentImageIndex];
        const fileName = `image_${Date.now()}.jpg`;
        const localPath = `${RNFS.TemporaryDirectoryPath}${fileName}`;
        console.log('💾 [BulletinCard Save] imageUrl:', imageUrl);
        console.log('💾 [BulletinCard Save] 保存先パス:', localPath);

        try {
            console.log('💾 [BulletinCard Save] 画像ダウンロード開始');
            const downloadResult = await RNFS.downloadFile({
                fromUrl: imageUrl,
                toFile: localPath,
            }).promise;

            console.log('💾 [BulletinCard Save] ダウンロード結果:', downloadResult);

            if (downloadResult.statusCode === 200) {
                console.log('💾 [BulletinCard Save] カメラロールに保存開始');
                await CameraRoll.save(localPath, { type: 'photo' });
                console.log('💾 [BulletinCard Save] 保存成功');
                Alert.alert('成功', '画像を保存しました');
            } else {
                Alert.alert('エラー', '画像のダウンロードに失敗しました');
            }
        } catch (error) {
            console.error('💾 [BulletinCard Save] エラー発生:', error);
            Alert.alert('エラー', '画像の保存に失敗しました');
        } finally {
            try {
                const exists = await RNFS.exists(localPath);
                if (exists) {
                    await RNFS.unlink(localPath);
                    console.log('💾 [BulletinCard Save] 一時ファイル削除完了');
                }
            } catch (cleanupError) {
                console.log('💾 [BulletinCard Save] 一時ファイルの削除に失敗しました:', cleanupError);
            }
        }
    };
console.log('=== 掲示板カード プロフィール画像デバッグ ===');
    console.log('元データ:', data);
    console.log('data.profilePicture:', data.profilePicture);
    console.log('data.user:', data.user);
    
    // プロフィール画像URLの処理
    const processedImageUrl = processProfileImageUrl(data?.profilePicture, `掲示板_${data._id}`);
    console.log('処理後のURL:', processedImageUrl);
    
    const navigation = useNavigation() as any;
    return (
        <TouchableOpacity style={styles.shadowContainer} activeOpacity={0.9}
            onPress={() => navigation.navigate('SingleBulletin', { id: data._id })}>
            {/* Background Shadows */}
            <View style={[styles.shadow, styles.shadow1]} />
            <View style={[styles.shadow, styles.shadow2]} />

            {/* Card Content */}
            <View style={styles.card}>
                {/* Left Section: Profile Image */}
                <Image
                  source={processedImageUrl ? { uri: processedImageUrl } : require('../../../assets/images/person-bg-gray.png')}
                  style={styles.profileImage}
                  onLoad={() => logImageLoadSuccess(processedImageUrl, `掲示板_${data._id}`)}
                  onError={(error) => {
                    console.log('画像読み込みエラーの詳細:', error);
                    logImageLoadError(processedImageUrl, `掲示板_${data._id}`);
                  }}
                />

                {/* Right Section: Content */}
                <View style={styles.content}>
                    {/* User Name */}
                    <Text style={styles.userName}>
                        {data.user?.displayName || 
                         `${data.user?.firstName || ''} ${data.user?.lastName || ''}`.trim() || 
                         'ユーザー'}
                    </Text>

                    {/* Label & Notification Count */}
                    <View style={styles.header}>
                        <Tag
                            text={data.bulletinType}
                            type={data.bulletinType}
                        />
                    </View>

                    {/* Title & Description */}
                    <Text style={styles.title} numberOfLines={1}>{data.title}</Text>
                    <TextInput
                        style={[styles.description, { backgroundColor: 'transparent', textAlignVertical: 'top' }]}
                        value={data.description || ''}
                        editable={false}
                        multiline={false}
                        scrollEnabled={false}
                        showSoftInputOnFocus={false}
                        caretHidden={true}
                        selectTextOnFocus={false}
                        selectionColor="rgba(0, 116, 255, 0.3)"
                        contextMenuHidden={false}
                        numberOfLines={1}
                    />

                    {/* Images */}
                    {data.images && data.images.length > 0 && (
                        <ScrollView 
                            horizontal 
                            showsHorizontalScrollIndicator={false}
                            style={styles.imagesContainer}
                        >
                            {data.images.map((imageUrl, index) => (
                                <TouchableOpacity
                                    key={index}
                                    activeOpacity={0.8}
                                    onPress={(e) => {
                                        e.stopPropagation();
                                        handleImagePress(index);
                                    }}
                                >
                                    <Image
                                        source={{ uri: imageUrl }}
                                        style={styles.bulletinImage}
                                    />
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    )}

                    {/* Footer: Likes, Comments, Date */}
                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.interactionContainer} activeOpacity={0.7} onPress={likeBulletin}>
                            {
                                likedByUser ? (
                                    <Icons.HeartFilled />) : (
                                    <Icons.HeartOutline />
                                )
                            }
                            <Text style={styles.iconText}>{likesCount}</Text>
                        </TouchableOpacity>
                        <View style={styles.interactionContainer}>
                            <Icons.Comment />
                            <Text style={styles.iconText}>{data?.commentsCount}</Text>
                        </View>
                        <Text style={styles.date}>{formatJapaneseDate(new Date(data.createdAt))}</Text>
                    </View>
                </View>

                {(data.unreadCount ?? 0) > 0 && (
                    <View style={styles.notificationBadge}>
                        <Text style={styles.notificationText}>{data.unreadCount}</Text>
                    </View>
                )}
            </View>
            <ImageViewing
                images={(data.images || []).map(uri => ({ uri }))}
                imageIndex={currentImageIndex}
                visible={isImageViewerVisible}
                onRequestClose={() => setIsImageViewerVisible(false)}
                swipeToCloseEnabled
                doubleTapToZoomEnabled
                HeaderComponent={() => (
                    <SafeAreaView
                        style={[styles.imageViewerHeader, { paddingTop: insets.top + 8 }]}
                        edges={['top', 'left', 'right']}
                    >
                        <TouchableOpacity 
                            style={styles.imageViewerButton}
                            onPress={() => setIsImageViewerVisible(false)}
                        >
                            <Text style={styles.imageViewerButtonText}>✕</Text>
                        </TouchableOpacity>
                    </SafeAreaView>
                )}
                FooterComponent={() => (
                    <SafeAreaView
                        style={[styles.imageViewerFooter, { paddingBottom: insets.bottom + 16 }]}
                        edges={['bottom', 'left', 'right']}
                    >
                        <TouchableOpacity 
                            style={styles.imageViewerSaveButton}
                            onPress={handleDownloadImage}
                        >
                            <Image 
                                source={appImages.download as any} 
                                style={styles.downloadIcon}
                            />
                            <Text style={styles.imageViewerSaveButtonText}>保存</Text>
                        </TouchableOpacity>
                    </SafeAreaView>
                )}
            />
        </TouchableOpacity>
    )
}

export default BulletinCard

const styles = StyleSheet.create({
    shadowContainer: {
        position: 'relative',
        marginVertical: 8,
        marginHorizontal: 24,
    },
    shadow: {
        ...StyleSheet.absoluteFillObject, // Makes the shadow cover the card
        borderRadius: 24,
    },
    shadow1: {
        shadowColor: 'rgba(0, 0, 0, 0.08)',
        backgroundColor: '#fff',
        shadowOpacity: 1,
        shadowOffset: { width: 0, height: 0 },
        shadowRadius: 10,
        elevation: 5, // For Android shadow
    },
    shadow2: {
        shadowColor: 'rgba(0, 116, 255, 0.05)',
        backgroundColor: '#fff',
        shadowOpacity: 1,
        shadowOffset: { width: 0, height: 0 },
        shadowRadius: 25,
        elevation: 5, // For Android shadow
    },
    card: {
        flex: 1,
        position: 'relative',
        flexDirection: 'row',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 24,
    },
    profileImage: {
        width: 40,
        height: 40,
        borderRadius: 25,
        marginRight: 12,
    },
    content: {
        flex: 1,
    },
    userName: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.grayAlpha80,
        marginBottom: 4,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    notificationBadge: {
        backgroundColor: '#007AFF',
        borderRadius: 12,
        width: 24,
        height: 24,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'absolute',
        top: -4,
        right: -4,
        zIndex: 1,
    },
    notificationText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 12,
    },
    title: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.grayAlpha100,
        marginTop: 4,
    },
    description: {
        fontSize: 11,
        color: colors.grayAlpha80,
        marginTop: 4,
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
    },
    interactionContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: 2,
    },
    iconText: {
        fontSize: 14,
        marginRight: 10,
        color: '#666',
    },
    date: {
        fontSize: 12,
        color: colors.grayAlpha60,
        fontWeight: '500',
        marginLeft: 'auto',
    },
    imagesContainer: {
        marginTop: 8,
        marginBottom: 8,
    },
    bulletinImage: {
        width: 60,
        height: 60,
        borderRadius: 8,
        marginRight: 8,
        backgroundColor: colors.grayAlpha10,
    },
    imageViewerHeader: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1,
        paddingHorizontal: 20,
        paddingTop: 0,
    },
    imageViewerButton: {
        alignSelf: 'flex-end',
        padding: 10,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        borderRadius: 20,
    },
    imageViewerButtonText: {
        fontSize: 24,
        fontWeight: 'bold',
        color: 'white',
    },
    imageViewerFooter: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 1,
        paddingHorizontal: 20,
        paddingBottom: 0,
    },
    imageViewerSaveButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 15,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        borderRadius: 30,
        columnGap: 8,
    },
    imageViewerSaveButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: 'white',
    },
    downloadIcon: {
        width: 24,
        height: 24,
        tintColor: 'white',
    },
});
