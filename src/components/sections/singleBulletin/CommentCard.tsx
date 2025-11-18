import { View, Text, StyleSheet, Image, TouchableOpacity, TextInput, ScrollView } from 'react-native'
import React from 'react'
import { colors } from '../../../constants/colors';
import { Icons } from '../../../constants/Icons';
import { formatJapaneseDate } from '../../../utils/dateUtils';
import { LikeCommentApi } from '../../../api/BulletinApi';
import { useSelector } from 'react-redux';

interface CommentCardProps {
    item: {
        _id: string;
        text: string;
        images?: string[];
        likes: number;
        likedByUser: boolean;
        createdAt: string;
        user: {
            _id: string;
            profilePicture: string;
            name: string;
            firstName?: string;
            lastName?: string;
            displayName?: string;
        };
    };
    bulletinId: string;
    setPressedComment: any;
    setModalVisible: (value: boolean) => void;
    onImagePress?: (images: string[], index: number) => void;
}
const CommentCard = ({ item, bulletinId, setPressedComment, setModalVisible, onImagePress }: CommentCardProps) => {
    const [likedByUser, setLikedByUser] = React.useState(item.likedByUser);
    const [likesCount, setLikesCount] = React.useState(item.likes);
    const currentUser = useSelector((state: any) => state.user.user);

    const getData = async () => {
        try {
            const res = await LikeCommentApi(bulletinId, item?._id);

            setLikesCount(res.likesCount);
            setLikedByUser(res.liked);
        } catch (error) {
            console.log(error);
        }
    }

    return (
        <View style={styles.commentContainer}>
            <View style={[styles.userRow, { justifyContent: 'space-between' }]}>
                <View style={styles.userRow}>
                    <Image source={{ uri: item?.user?.profilePicture }} style={styles.profileImage} />
                    <View style={styles.userInfo}>
                        <Text style={styles.userName}>{item?.user?.name}</Text>
                        <Text style={styles.date}>{formatJapaneseDate(new Date(item?.createdAt))}</Text>
                    </View>
                </View>

                {
                    (currentUser?.role === 'admin' || item?.user?._id === currentUser?._id) &&

                    <TouchableOpacity style={styles.iconRow} onPress={() => {
                        setPressedComment(item);
                        setModalVisible(true);
                    }
                    }>
                        <Icons.CommentMore />
                    </TouchableOpacity>
                }
            </View>
            <TextInput
                style={[styles.commentText, { backgroundColor: 'transparent', textAlignVertical: 'top' }]}
                value={item?.text || ''}
                editable={false}
                multiline={true}
                scrollEnabled={false}
                showSoftInputOnFocus={false}
                caretHidden={true}
                selectTextOnFocus={false}
                selectionColor="rgba(0, 116, 255, 0.3)"
                contextMenuHidden={false}
            />

            {/* Comment Images */}
            {item.images && item.images.length > 0 && (
                <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    style={styles.imagesContainer}
                >
                    {item.images.map((imageUrl, index) => (
                        <TouchableOpacity
                            key={index}
                            activeOpacity={0.8}
                            onPress={() => onImagePress && onImagePress(item.images!, index)}
                        >
                            <Image
                                source={{ uri: imageUrl }}
                                style={styles.commentImage}
                            />
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            )}

            {/* Comment Like Button */}
            <View style={[styles.userRow, { justifyContent: 'space-between', marginTop: 8 }]}>
                <TouchableOpacity style={[styles.iconRow, { backgroundColor: likedByUser ? colors.primary : colors.grayAlpha5 }]} onPress={getData}>
                    {
                        likedByUser ? <Icons.HeartWhite /> : <Icons.HeartGray />
                    }
                    <Text style={[styles.likeText, { color: likedByUser ? colors.white : colors.gray50 }]}>{likesCount}</Text>
                </TouchableOpacity>
            </View>
        </View>
    )
}

export default CommentCard

const styles = StyleSheet.create({
    commentText: {
        color: colors.grayAlpha60,
        fontSize: 12,
        fontWeight: '500',
        lineHeight: 20,
        marginTop: 8,
    },
    commentContainer: {
        backgroundColor: colors.comment,
        padding: 12,
        borderRadius: 8,
        borderTopWidth: 1,
        borderColor: colors.grayAlpha10,
    },

    userRow: {
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: 12,
    },
    profileImage: {
        width: 40,
        height: 40,
        borderRadius: 20,
    },
    userInfo: {
        flexDirection: 'column',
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
    iconRow: {
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 100,
    },
    likeText: {
        fontWeight: '500',
        fontSize: 12,
    },
    imagesContainer: {
        marginTop: 8,
        marginBottom: 8,
    },
    commentImage: {
        width: 80,
        height: 80,
        borderRadius: 8,
        marginRight: 8,
        backgroundColor: colors.grayAlpha10,
    },
})