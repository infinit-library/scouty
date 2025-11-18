import React, { useEffect, useState, useCallback } from 'react';
import {
    View,
    Text,
    SafeAreaView,
    StyleSheet,
    TouchableOpacity,
    Image,
    TextInput,
    ActivityIndicator,
    Modal,
    Pressable,
    KeyboardAvoidingView,
    Platform,
    ScrollView
} from 'react-native';
import Header from '../../components/common/Header';
import { colors } from '../../constants/colors';
import { Icons } from '../../constants/Icons';
import CommentCard from '../../components/sections/singleBulletin/CommentCard';
import { AddCommentApi, DeleteBulletinApi, DeleteCommentApi, EditCommentApi, GetSingleBulletinApi, LikeBulletinApi, SearchCommentsApi, GetCommentImagePresignedUrlApi } from '../../api/BulletinApi';
import ImagePickerComponent from '../../components/common/ImagePicker';
import { useNavigation, useRoute } from '@react-navigation/native';

import { useSelector } from 'react-redux';
import { getNotificationApi } from '../../api/NotificationAPi';
import { processProfileImageUrl, logImageLoadError, logImageLoadSuccess } from '../../utils/cleanImageUrl';
import ImageViewing from 'react-native-image-viewing';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import RNFS from 'react-native-fs';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { images as appImages } from '../../constants/images';
import { SafeAreaView as RNSafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Alert, Linking } from 'react-native';


interface RouteParams {
    id: string;
}

interface RightElementProps {
    userId?: string;
    setModalVisible: (visible: boolean) => void;
}
export const formatDateTime = (isoString: string): string => {
    const date = new Date(isoString);
    return date.toLocaleString('ja-JP', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    });
};

export const formatDateAndTime = (dateString: string, timeString: string): string => {
    // Get date part from publishDate
    const date = new Date(dateString);
    // Get time part from publishTime
    const time = new Date(timeString);

    // Format date (e.g., 2024年5月29日)
    const formattedDate = date.toLocaleDateString('ja-JP', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });

    // Format time (e.g., 15:37)
    const formattedTime = time.toLocaleTimeString('ja-JP', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    });

    return `${formattedDate} ${formattedTime}`;
};

const RightElement = ({ userId, setModalVisible }: RightElementProps) => {
    const currentUser = useSelector((state: any) => state.user.user);

    if (currentUser._id !== userId && currentUser.role !== 'admin') {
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

const SingleBulletin = () => {
    const [loading, setLoading] = useState<boolean>(false);
    const [bulletin, setBulletin] = useState<any>(null);
    const [likesCount, setLikesCount] = useState(0); // Initialize with data.likesCount
    const [likedByUser, setLikedByUser] = useState(false); // Initialize with data.likedByUser
    const [comment, setComment] = useState('');
    const [showSendButton, setShowSendButton] = useState<boolean>(false);
    const [isSending, setIsSending] = useState<boolean>(false); // 送信中状態を管理
    const [modalVisible, setModalVisible] = useState(false);
    const [pressedComment, setPressedComment] = useState<any>({});
    const [commentSearch, setCommentSearch] = useState<string>(''); // コメント検索クエリ
    const [showSearchBar, setShowSearchBar] = useState<boolean>(false); // 検索バーの表示状態
    const [commentImages, setCommentImages] = useState<any[]>([]);
    const [uploadedCommentImageKeys, setUploadedCommentImageKeys] = useState<string[]>([]);
    const [filteredComments, setFilteredComments] = useState<any[]>([]); // フィルタリングされたコメント
    const [isImageViewerVisible, setIsImageViewerVisible] = useState(false);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [viewerImages, setViewerImages] = useState<string[]>([]);
    const viewerInsets = useSafeAreaInsets();
    const route = useRoute();
    const { id } = route.params as RouteParams;
    const currentUser = useSelector((state: any) => state.user.user);



    const getData = useCallback(async () => {
        try {
            setLoading(true);
            const res = await GetSingleBulletinApi(id);
            setBulletin(res.bulletin);
            setFilteredComments(res.bulletin.comments || []);
            console.log("res.bulletin", res.bulletin);
            setLikesCount(res.bulletin.likes);
            setLikedByUser(res.bulletin.likedByUser);
            setLoading(false);
        } catch (error) {
            console.log(error);
            setLoading(false);
        }
    }, [id]);

    const handleCommentSearch = async (searchText: string) => {
        setCommentSearch(searchText);
        
        if (searchText.trim() === '') {
            setFilteredComments(bulletin?.comments || []);
        } else {
            try {
                const res = await SearchCommentsApi(id, searchText);
                setFilteredComments(res.data);
            } catch (error) {
                console.log(error);
                // If API fails, fallback to local filtering
                const filtered = bulletin?.comments?.filter((comment: any) => {
                    const textMatch = comment.text && comment.text.toLowerCase().includes(searchText.toLowerCase());
                    const userNameMatch = comment.user && 
                        ((comment.user.displayName || `${comment.user.firstName || ''} ${comment.user.lastName || ''}`.trim() || 'ユーザー').toLowerCase().includes(searchText.toLowerCase()));
                    return textMatch || userNameMatch;
                }) || [];
                setFilteredComments(filtered);
            }
        }
    };

    const likeBulletin = async () => {
        try {
            const res = await LikeBulletinApi(bulletin._id);

            // Update the state to trigger a re-render
            setLikesCount(res.likesCount);
            setLikedByUser(res.liked);
            if (res.liked) {
                console.log("bulletin.user.device_id", bulletin.user.device_id);
                await getNotificationApi({
                    device_id: bulletin.user.device_id,
                    text: bulletin.title,
                    userName: `${currentUser.firstName}`,
                    heading: `${currentUser.firstName} Liked your Bulletin`,
                    user_id: bulletin.user._id,
                    setting_key: "likesAndCommentsNotification",
                    userImage: currentUser.profilePicture || '',
                    isCall: false
                });
            }
        } catch (error) {
            console.log(error);
        }
    };

    useEffect(() => {
        getData();
    }, [getData]);

    useEffect(() => {
        if (comment.length > 0 || uploadedCommentImageKeys.length > 0) {
            setShowSendButton(true);
        } else {
            setShowSendButton(false);
        }
    }, [comment, uploadedCommentImageKeys]);

    const handleCommentChange = (text: string) => {
        setComment(text);
    }
console.log(bulletin);
    const handleSendComment = async () => {
        if (isSending) return; // 送信中の場合は処理を中断
        
        try {
            setIsSending(true); // 送信開始
            await AddCommentApi(bulletin._id, { 
                text: comment, 
                images: uploadedCommentImageKeys 
            });
            setComment('');
            setCommentImages([]);
            setUploadedCommentImageKeys([]);
            setPressedComment({});
            console.log(bulletin?.user?._id, currentUser._id,bulletin?.user?.device_id);
            // Send notification to bulletin owner
            if (bulletin?.user?._id !== currentUser._id) {
                await getNotificationApi({
                    device_id: bulletin?.user?.device_id,
                    text: comment,
                    userName: `${currentUser.firstName}`,
                    heading: `${currentUser.firstName} commented on your Bulletin`,
                    user_id: bulletin?.user?._id,
                    setting_key: "likesAndCommentsNotification",
                    userImage: currentUser.profilePicture || '',
                    isCall: false
                });
            }

            // Refresh the bulletin data after adding a comment
            const res = await GetSingleBulletinApi(id);
            setBulletin(res.bulletin);
            setFilteredComments(res.bulletin.comments || []);
            setLikesCount(res.bulletin.likes);
            setLikedByUser(res.bulletin.likedByUser);

            setShowSendButton(false);
        } catch (error) {
            console.log(error);
        } finally {
            setIsSending(false); // 送信完了（成功・失敗に関わらず）
        }
    };

    const handleCommentImageUpload = async (fileName: string, fileType: string) => {
        try {
            const response = await GetCommentImagePresignedUrlApi(fileName, fileType);
            return response;
        } catch (error) {
            console.error('Error getting presigned URL for comment image:', error);
            throw error;
        }
    };

    const handleCommentImageUploaded = (imageKey: string) => {
        setUploadedCommentImageKeys(prev => [...prev, imageKey]);
    };

    const handleImagePress = (images: string[], index: number) => {
        setViewerImages(images);
        setCurrentImageIndex(index);
        setIsImageViewerVisible(true);
    };

    const ensurePhotoLibraryPermission = async () => {
        console.log('🔐 [SingleBulletin Permission] 権限チェック開始');
        
        let permission;
        if (Platform.OS === 'ios') {
            const iosVersion = parseInt(Platform.Version as string, 10);
            console.log('🔐 [SingleBulletin Permission] iOSバージョン:', iosVersion);
            
            if (iosVersion >= 14) {
                permission = PERMISSIONS.IOS.PHOTO_LIBRARY_ADD_ONLY;
                console.log('🔐 [SingleBulletin Permission] iOS 14+ 用権限:', permission);
            } else {
                permission = PERMISSIONS.IOS.PHOTO_LIBRARY;
                console.log('🔐 [SingleBulletin Permission] iOS 13以前用権限:', permission);
            }
        } else {
            permission = Platform.Version >= 33
                ? PERMISSIONS.ANDROID.READ_MEDIA_IMAGES
                : PERMISSIONS.ANDROID.WRITE_EXTERNAL_STORAGE;
            console.log('🔐 [SingleBulletin Permission] Android用権限:', permission);
        }

        let permissionStatus = await check(permission);
        console.log('🔐 [SingleBulletin Permission] 初回チェック結果:', permissionStatus);

        // unavailableの場合、iOS 14以前の権限を試す
        if (permissionStatus === RESULTS.UNAVAILABLE && Platform.OS === 'ios') {
            console.log('🔐 [SingleBulletin Permission] unavailableのため、PHOTO_LIBRARYにフォールバック');
            permission = PERMISSIONS.IOS.PHOTO_LIBRARY;
            permissionStatus = await check(permission);
            console.log('🔐 [SingleBulletin Permission] フォールバック後の結果:', permissionStatus);
        }

        // 権限が未確認または拒否されている場合は、権限をリクエスト
        if (permissionStatus === RESULTS.DENIED || permissionStatus === RESULTS.UNAVAILABLE) {
            console.log('🔐 [SingleBulletin Permission] 権限リクエストを表示');
            permissionStatus = await request(permission);
            console.log('🔐 [SingleBulletin Permission] リクエスト後の結果:', permissionStatus);
        }

        // 権限がブロックされている場合は設定アプリへ誘導
        if (permissionStatus === RESULTS.BLOCKED) {
            console.log('🔐 [SingleBulletin Permission] 権限がブロックされています');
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
        console.log('🔐 [SingleBulletin Permission] 最終結果 - 許可:', granted, 'ステータス:', permissionStatus);

        if (!granted) {
            console.log('🔐 [SingleBulletin Permission] 権限が拒否されました');
            Alert.alert(
                '権限が拒否されました',
                '画像を保存するには写真ライブラリへのアクセス権限が必要です。',
            );
        }

        return granted;
    };

    const handleDownloadImage = async () => {
        if (viewerImages.length === 0) return;
        
        const hasPermission = await ensurePhotoLibraryPermission();
        if (!hasPermission) {
            return;
        }

        const imageUrl = viewerImages[currentImageIndex];
        const fileName = `image_${Date.now()}.jpg`;
        const localPath = `${RNFS.TemporaryDirectoryPath}${fileName}`;

        try {
            const downloadResult = await RNFS.downloadFile({
                fromUrl: imageUrl,
                toFile: localPath,
            }).promise;

            if (downloadResult.statusCode === 200) {
                await CameraRoll.save(localPath, { type: 'photo' });
                Alert.alert('成功', '画像を保存しました');
            } else {
                Alert.alert('エラー', '画像のダウンロードに失敗しました');
            }
        } catch (error) {
            console.error('Error downloading image:', error);
            Alert.alert('エラー', '画像の保存に失敗しました');
        } finally {
            try {
                const exists = await RNFS.exists(localPath);
                if (exists) {
                    await RNFS.unlink(localPath);
                }
            } catch (cleanupError) {
                console.log('一時ファイルの削除に失敗しました:', cleanupError);
            }
        }
    };

    const handleEditComment = async () => {
        if (isSending) return; // 送信中の場合は処理を中断
        
        try {
            setIsSending(true); // 送信開始
            const res = await EditCommentApi(bulletin._id, pressedComment?._id, { 
                text: comment,
                images: uploadedCommentImageKeys 
            });
            // the res will only return the updated comment
            const updatedComment = res.comment;
            const updatedComments = bulletin?.comments.map((comment: any) => {
                if (comment._id === updatedComment._id) {
                    return updatedComment;
                }
                return comment;
            }
            );
            setBulletin({ ...bulletin, comments: updatedComments });
            setFilteredComments(updatedComments);
            setComment('');
            setCommentImages([]);
            setUploadedCommentImageKeys([]);
            setPressedComment({});
            setShowSendButton(false);

        } catch (error) {
            console.log(error);
        } finally {
            setIsSending(false); // 送信完了（成功・失敗に関わらず）
        }
    }


    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <Header heading='掲示板に投稿' rightElement={<RightElement setModalVisible={setModalVisible} />} />
                <View style={[styles.contentContainer, { paddingTop: 16 }]}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            </SafeAreaView>
        );
    }
    console.log('=== 掲示板詳細画面 プロフィール画像デバッグ ===');
    console.log('bulletin?.user?.profilePicture:', bulletin?.user?.profilePicture);
    
    // プロフィール画像URLの処理
    const processedImageUrl = processProfileImageUrl(bulletin?.user?.profilePicture, `掲示板詳細_${bulletin?._id}`);
    console.log('詳細画面 処理後のURL:', processedImageUrl);

    return (
        <SafeAreaView style={styles.container}>
            <Header heading='掲示板に投稿' rightElement={<RightElement userId={bulletin?.user?._id} setModalVisible={setModalVisible} />} />
            
            <KeyboardAvoidingView 
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={0}
            >
                <ScrollView 
                    style={styles.contentContainer}
                    contentContainerStyle={{ flexGrow: 1 }}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Post Section */}
                    <View style={styles.postContainer}>
                        <View style={styles.userRow}>
                            <View style={styles.userInfo}>
                                <Image 
                                  source={processedImageUrl ? { uri: processedImageUrl } : require('../../assets/images/person-bg-gray.png')} 
                                  style={styles.profileImage}
                                  onLoad={() => logImageLoadSuccess(processedImageUrl, `掲示板詳細_${bulletin?._id}`)}
                                  onError={(error) => {
                                    console.log('詳細画面 画像読み込みエラーの詳細:', error);
                                    logImageLoadError(processedImageUrl, `掲示板詳細_${bulletin?._id}`);
                                  }}
                                />
                                <Text style={styles.userName}>{bulletin?.user?.displayName || `${bulletin?.user?.firstName || ''} ${bulletin?.user?.lastName || ''}`.trim() || 'ユーザー'}</Text>
                            </View>
                            <Text style={styles.date}>
                                {
                                    bulletin?.publishDate && bulletin?.publishTime &&
                            formatDateTime(bulletin?.createdAt)}
                            </Text>
                        </View>

                        <Text style={styles.postTitle}>{bulletin?.title}</Text>
                        <TextInput
                            style={[styles.postDescription, { backgroundColor: 'transparent', textAlignVertical: 'top' }]}
                            value={bulletin?.description || ''}
                            editable={false}
                            multiline={true}
                            scrollEnabled={false}
                            showSoftInputOnFocus={false}
                            caretHidden={true}
                            selectTextOnFocus={false}
                            selectionColor="rgba(0, 116, 255, 0.3)"
                            contextMenuHidden={false}
                        />

                        {/* Images */}
                        {bulletin?.images && bulletin?.images.length > 0 && (
                            <ScrollView 
                                horizontal 
                                showsHorizontalScrollIndicator={false}
                                style={styles.imagesContainer}
                            >
                                {bulletin.images.map((imageUrl: string, index: number) => (
                                    <TouchableOpacity
                                        key={index}
                                        activeOpacity={0.8}
                                        onPress={() => handleImagePress(bulletin.images, index)}
                                    >
                                        <Image
                                            source={{ uri: imageUrl }}
                                            style={styles.bulletinImage}
                                        />
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        )}

                        {/* Likes & Comments */}
                        <View style={styles.likeCommentRow}>
                            <TouchableOpacity style={[styles.iconRow, { backgroundColor: likedByUser ? colors.primary : colors.grayAlpha5 }]} onPress={likeBulletin}>
                                {
                                    likedByUser ? <Icons.HeartWhite /> : <Icons.HeartGray />
                                }
                                <Text style={[styles.likeText, { color: likedByUser ? colors.white : colors.gray50 }]}>{likesCount}</Text>
                            </TouchableOpacity>
                            <View style={styles.iconRow}>
                                <Icons.Comment />
                                <Text style={styles.commentText}>{bulletin?.commentCount}</Text>
                            </View>
                        </View>

                        {/* Time */}
                        <Text style={styles.postDate}>掲載期間：
                            {
                                bulletin?.status === "no-expire" ? "" :
                                bulletin?.publishDate && bulletin?.publishTime &&
                                formatDateAndTime(bulletin?.publishDate, bulletin?.publishTime)
                            }
                        </Text>
                    </View>

                    {/* Comments Section */}
                    <View style={styles.commentsSection}>
                        {/* Comments Header with Search */}
                        <View style={styles.commentsHeader}>
                            <Text style={styles.commentsHeaderText}>
                                コメント ({filteredComments.length})
                            </Text>
                            <TouchableOpacity 
                                style={styles.searchToggleButton}
                                onPress={() => setShowSearchBar(!showSearchBar)}
                            >
                                <Icons.SearchIcon />
                            </TouchableOpacity>
                        </View>

                        {/* Search Bar */}
                        {showSearchBar && (
                            <View style={styles.searchContainer}>
                                <TextInput
                                    style={styles.searchInput}
                                    placeholder="コメントを検索"
                                    value={commentSearch}
                                    onChangeText={handleCommentSearch}
                                    placeholderTextColor={colors.grayAlpha40}
                                />
                                {commentSearch.length > 0 && (
                                    <TouchableOpacity
                                        style={styles.clearSearchButton}
                                        onPress={() => handleCommentSearch('')}
                                    >
                                        <Icons.Close />
                                    </TouchableOpacity>
                                )}
                            </View>
                        )}

                        {/* Comments List */}
                        {filteredComments.map((item: any) => (
                            <CommentCard 
                                key={item._id} 
                                item={item} 
                                bulletinId={bulletin._id} 
                                setPressedComment={setPressedComment} 
                                setModalVisible={setModalVisible} 
                                onImagePress={handleImagePress}
                            />
                        ))}
                    </View>
                </ScrollView>

                {/* Comment Input - Fixed at bottom */}
                <View style={styles.commentInputContainer}>
                    <View style={styles.commentInputSection}>
                        {
                            pressedComment?._id ? (
                                <TouchableOpacity onPress={() => {
                                    setPressedComment({});
                                    setComment('');
                                    setCommentImages([]);
                                    setUploadedCommentImageKeys([]);
                                }} activeOpacity={0.8} style={styles.sendButton}>
                                    <Icons.Close />
                                </TouchableOpacity>
                            ) : (null)
                        }
                        <View style={styles.inputWrapper}>
                            <TextInput
                                style={[
                                    styles.commentInput,
                                    { minHeight: 40, maxHeight: 100 }
                                ]}
                                placeholder="コメントを入力してください"
                                value={comment}
                                onChangeText={handleCommentChange}
                                placeholderTextColor={colors.grayAlpha40}
                                multiline={true}
                                textAlignVertical="top"
                            />
                            {/* Comment Image picker */}
                            <ImagePickerComponent
                                images={commentImages}
                                setImages={setCommentImages}
                                maxImages={3}
                                onImageUpload={handleCommentImageUpload}
                                onImageUploaded={handleCommentImageUploaded}
                            />
                        </View>
                    </View>
                    {
                        showSendButton ? (
                            <TouchableOpacity
                                onPress={pressedComment?._id ? handleEditComment : handleSendComment}
                                activeOpacity={isSending ? 1 : 0.8}
                                disabled={isSending}
                                style={[styles.sendButton, { opacity: isSending ? 0.5 : 1 }]}>
                                {isSending ? (
                                    <ActivityIndicator size="small" color={colors.primary} />
                                ) : (
                                    <Icons.Send />
                                )}
                            </TouchableOpacity>
                        ) : (null)
                    }
                </View>
            </KeyboardAvoidingView>

            {
                modalVisible && (
                    <View style={styles.overlay} />
                )
            }

            <ManageModal
                modalVisible={modalVisible}
                setModalVisible={setModalVisible}
                id={bulletin?._id}
                bulletin={bulletin}
                pressedComment={pressedComment}
                setPressedComment={setPressedComment}
                setComment={setComment}
                setBulletin={setBulletin}
                setCommentImages={setCommentImages}
                setUploadedCommentImageKeys={setUploadedCommentImageKeys}
                setFilteredComments={setFilteredComments}
            />

            <ImageViewing
                images={viewerImages.map(uri => ({ uri }))}
                imageIndex={currentImageIndex}
                visible={isImageViewerVisible}
                onRequestClose={() => setIsImageViewerVisible(false)}
                swipeToCloseEnabled
                doubleTapToZoomEnabled
                HeaderComponent={() => (
                    <RNSafeAreaView
                        style={[styles.imageViewerHeader, { paddingTop: viewerInsets.top + 8 }]}
                        edges={['top', 'left', 'right']}
                    >
                        <TouchableOpacity 
                            style={styles.imageViewerButton}
                            onPress={() => setIsImageViewerVisible(false)}
                        >
                            <Text style={styles.imageViewerButtonText}>✕</Text>
                        </TouchableOpacity>
                    </RNSafeAreaView>
                )}
                FooterComponent={() => (
                    <RNSafeAreaView
                        style={[styles.imageViewerFooter, { paddingBottom: viewerInsets.bottom + 16 }]}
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
                    </RNSafeAreaView>
                )}
            />

        </SafeAreaView >
    );
};

export default SingleBulletin;

const ManageModal = ({ modalVisible, setModalVisible, id, bulletin, pressedComment = {}, setPressedComment, setComment, setBulletin, setCommentImages, setUploadedCommentImageKeys, setFilteredComments }: any) => {
    const navigate = useNavigation() as any;

    const handleEdit = () => {
        setModalVisible(false);
        navigate.navigate('AddBulletin', { bulletin: bulletin });
    }

    const DeleteBulletin = async () => {
        try {
            await DeleteBulletinApi(id);
            setModalVisible(false);
            navigate.goBack();
        } catch (error) {
            console.log(error);
        }
    };

    const handleCancel = () => {
        setPressedComment([]);
        setModalVisible(false);
    }

    const handleEditComment = () => {
        setComment(pressedComment?.text);
        
        // Load existing comment images if any
        if (pressedComment?.images && pressedComment.images.length > 0) {
            const existingImages = pressedComment.images.map((imageUrl: string, index: number) => ({
                uri: imageUrl,
                fileName: `existing_comment_image_${index}.jpg`,
                fileType: 'image/jpeg',
                s3Key: imageUrl.split('/').pop() || '', // Extract key from URL
            }));
            setCommentImages(existingImages);
            // For editing, we assume images are already uploaded
            setUploadedCommentImageKeys(pressedComment.images.map((url: string) => url.split('/').pop() || ''));
        } else {
            setCommentImages([]);
            setUploadedCommentImageKeys([]);
        }
        
        setModalVisible(false);
    };

    const handleDeleteComment = async () => {
        try {
            await DeleteCommentApi(bulletin?._id, pressedComment?._id);
            setModalVisible(false);
            const updatedComments = bulletin?.comments.filter((comment: any) => comment._id !== pressedComment?._id);
            // decrease the comment count
            const updatedBulletin = { ...bulletin, comments: updatedComments, commentCount: bulletin?.commentCount - 1 };
            setBulletin(updatedBulletin);
            setFilteredComments(updatedComments);
            setPressedComment({});
        } catch (error) {
            console.log(error);
        }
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
                        onPress={pressedComment?._id ? handleEditComment : handleEdit}
                    >
                        <Text style={styles.modalText}>編集</Text>
                    </Pressable>
                    <Pressable
                        style={[styles.modalOption, styles.radiousBottom]}
                        onPress={pressedComment?._id ? handleDeleteComment : DeleteBulletin}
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

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    commentText: {
        color: colors.grayAlpha60,
        fontSize: 12,
        fontWeight: '500',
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
        backgroundColor: colors.comment,
    },
    postContainer: {
        backgroundColor: colors.white,
        paddingHorizontal: 24,
        borderTopWidth: 1,
        borderColor: colors.grayAlpha10,
        paddingVertical: 16,
    },
    userRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    profileImage: {
        width: 24,
        height: 24,
        borderRadius: 20,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: 8,
    },
    userName: {
        fontWeight: '400',
        fontSize: 12,
        color: colors.grayAlpha100,
    },
    date: {
        color: colors.grayAlpha60,
        fontSize: 11,

    },
    postTitle: {
        fontSize: 18,
        fontWeight: '700',
        marginTop: 16,
        color: colors.grayAlpha100,
    },
    postDescription: {
        marginTop: 16,
        color: colors.grayAlpha100,
        fontSize: 12,
        fontWeight: '400',
        lineHeight: 20,
    },
    likeCommentRow: {
        flexDirection: 'row',
        marginTop: 16,
        columnGap: 8,
    },
    iconRow: {
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 100,
    },
    postDate: {
        marginTop: 12,
        color: colors.grayAlpha60,
        fontSize: 11,
        fontWeight: '400',
    },
    likeText: {
        fontWeight: '500',
        fontSize: 12,
    },
    commentInputContainer: {
        backgroundColor: colors.comment,
        padding: 20,
        borderTopWidth: 1,
        borderColor: colors.grayAlpha10,
        minHeight: 100,
    },
    commentInputSection: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        columnGap: 8,
    },
    inputWrapper: {
        flex: 1,
    },
    commentInput: {
        flex: 1,
        fontSize: 14,
        backgroundColor: colors.white,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 20,
        color: colors.grayAlpha100,
    },
    sendButton: {
        backgroundColor: colors.blue5,
        height: 40,
        width: 40,
        borderRadius: 100,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 8,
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
    commentsSection: {
        marginTop: 16,
    },
    commentsHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: colors.white,
        borderBottomWidth: 1,
        borderBottomColor: colors.grayAlpha10,
    },
    commentsHeaderText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
    },
    searchToggleButton: {
        padding: 8,
        backgroundColor: colors.grayAlpha5,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: colors.white,
        borderBottomWidth: 1,
        borderBottomColor: colors.grayAlpha10,
    },
    searchInput: {
        flex: 1,
        height: 40,
        borderWidth: 1,
        borderColor: colors.grayAlpha20,
        borderRadius: 8,
        paddingHorizontal: 12,
        fontSize: 14,
        color: colors.text,
        backgroundColor: colors.white,
    },
    clearSearchButton: {
        padding: 8,
        marginLeft: 8,
        backgroundColor: colors.grayAlpha10,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    imagesContainer: {
        marginTop: 12,
        marginBottom: 8,
    },
    bulletinImage: {
        width: 120,
        height: 120,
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
