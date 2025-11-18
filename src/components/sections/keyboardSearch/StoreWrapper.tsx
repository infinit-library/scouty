import { View, StyleSheet, FlatList, Text, ActivityIndicator } from 'react-native'
import React from 'react'
import { colors } from '../../../constants/colors'
import StoreCard from './StoreCard';


interface Result {
    image: string;
    title: string;
    industry: string;
}

interface BulletinWrapperProps {
    data: Result[];
    loading: boolean;
    showBookmark?: boolean;
    isFocused?: boolean;
    setData: React.Dispatch<React.SetStateAction<Result[]>>;
    onKeywordPress?: (keyword: string) => void;
    currentSearchKeyword?: string;
    historyLimit?: number;
    flatListRef?: React.RefObject<any>;
    onScroll?: (offset: number) => void;
    shouldRestoreScroll?: boolean;
    scrollOffset?: number;
    onScrollRestored?: () => void;
}

const StoreWrapper = ({ 
    data, 
    loading, 
    showBookmark, 
    isFocused, 
    setData, 
    onKeywordPress, 
    currentSearchKeyword, 
    historyLimit,
    flatListRef,
    onScroll,
    shouldRestoreScroll,
    scrollOffset,
    onScrollRestored
}: BulletinWrapperProps) => {

    // スクロール位置を復元
    React.useEffect(() => {
        if (shouldRestoreScroll && scrollOffset && scrollOffset > 0 && data.length > 0 && flatListRef?.current) {
            // 少し遅延させてからスクロール位置を復元
            setTimeout(() => {
                flatListRef.current?.scrollToOffset({ offset: scrollOffset, animated: false });
                if (onScrollRestored) {
                    onScrollRestored();
                }
            }, 100);
        }
    }, [shouldRestoreScroll, scrollOffset, data.length]);

    const handleScroll = (event: any) => {
        const offset = event.nativeEvent.contentOffset.y;
        if (onScroll) {
            onScroll(offset);
        }
    };

    return (
        <View style={styles.container}>
            <FlatList
                ref={flatListRef}
                data={data}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => <StoreCard data={item} showBookmark={showBookmark} isFocused={isFocused} wholedata={data} setWholeData={setData} onKeywordPress={onKeywordPress} currentSearchKeyword={currentSearchKeyword} historyLimit={historyLimit} />}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                // loading activity indicator
                ListEmptyComponent={
                    loading ? (
                        <ActivityIndicator size="large" color={colors.primary} />
                    ) : data.length === 0 ? (
                        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                            <Text style={{ color: colors.primary }}>検索結果がありません</Text>
                        </View>
                    ) : null
                }
            />
        </View>
    )
}

export default StoreWrapper;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: 15,
    },
});
