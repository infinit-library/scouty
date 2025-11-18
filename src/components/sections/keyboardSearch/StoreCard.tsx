import { View, Text, StyleSheet, Image, TouchableOpacity, Keyboard } from 'react-native'
import React, { useState } from 'react'
import { colors } from '../../../constants/colors'
import { Icons } from '../../../constants/Icons'
import { useNavigation } from '@react-navigation/native'
import { LikeBulletinApi } from '../../../api/BulletinApi'
import { addHistoryApi, unBookmarkStoreApi, addKeywordHistoryApi } from '../../../api/StoreSearchApi'


const StoreCard = ({ data, showBookmark, isFocused, wholedata, setWholeData, onKeywordPress, currentSearchKeyword, historyLimit = 20 }) => {
    const navigation = useNavigation();

    const handlePress = async () => {
        // キーワード履歴の場合は検索を実行
        if (data?.type === 'keyword' && onKeywordPress) {
            onKeywordPress(data.name);
            return;
        }

        // 店舗の場合は先にキーボードを閉じてから処理を実行
        if (data?.type !== 'keyword') {
            // キーボードを閉じる
            Keyboard.dismiss();
            
            // 履歴に追加
            if (isFocused && !showBookmark) {
                try {
                    await addHistoryApi({ storeId: data?._id });
                } catch (error) {
                    console.log('Error adding history:', error);
                }
            }

            // 検索キーワードがある場合はキーワード履歴に登録
            if (currentSearchKeyword && currentSearchKeyword.trim().length > 0) {
                try {
                    await addKeywordHistoryApi({ keyword: currentSearchKeyword.trim(), limit: historyLimit });
                } catch (error) {
                    console.log('Error adding keyword to history:', error);
                }
            }
            
            // 少し遅延してからナビゲーション実行（キーボードが完全に閉じてから）
            setTimeout(() => {
                navigation.navigate('StoreDetails', { storeId: data?._id });
            }, 100);
        }
    };

    const handleUnbookmark = async () => {
        try {
            await unBookmarkStoreApi(data?._id);
            const updatedData = wholedata.filter(item => item._id !== data._id);
            setWholeData(updatedData);
        } catch (error) {
            console.log('Error unbookmarking store:', error);
        }
    }


    return (
        <TouchableOpacity style={styles.shadowContainer} activeOpacity={0.9}
            onPress={handlePress}>
            {/* Card Content */}
            <View style={styles.card}>
                {/* Left Section: Profile Image */}
                <Image source={{ uri: showBookmark ? data?.presignedImageUrl : data?.image }} style={styles.profileImage} />

                {/* Right Section: Content */}
                <View style={styles.content}>
                    {/* Title & Description */}
                    <Text style={styles.title} numberOfLines={1}>{showBookmark ? data?.storeName : data?.name}</Text>
                    <View style={styles.label}>
                        <Text style={styles.labelText}>
                            {data?.industryName}
                        </Text>
                    </View>
                </View>
            </View>

            {
                showBookmark &&
                <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={handleUnbookmark}>
                    <Icons.BookmarkActive />
                </TouchableOpacity>
            }
        </TouchableOpacity>
    )
}

export default StoreCard

const styles = StyleSheet.create({
    shadowContainer: {
        position: 'relative',
        marginHorizontal: 24,
        marginBottom: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    card: {
        flex: 1,
        position: 'relative',
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 24,
    },
    profileImage: {
        width: 52,
        height: 52,
        borderRadius: 16,
        marginRight: 12,
    },
    content: {
        flex: 1,
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'flex-start',
        rowGap: 8,
    },
    title: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.grayAlpha100,
        marginTop: 4,
    },
    label: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 100,
        backgroundColor: colors.blue5,
    },
    labelText: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.primary,
    },
});