import { View, Text, SafeAreaView, StyleSheet, TouchableOpacity, Keyboard, ActivityIndicator, Alert } from 'react-native'
import React, { useEffect, useState } from 'react'
import { colors } from '../../constants/colors'
import SearchField from '../../components/fields/SearchField'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import StoreWrapper from '../../components/sections/keyboardSearch/StoreWrapper'
import BackButton from '../../components/buttons/BackButton'
import { getKeywordApi, getKeywordListApi, addKeywordHistoryApi, getKeywordHistoryApi, deleteKeywordHistoryApi } from '../../api/StoreSearchApi'


const KeywordSearch = () => {

    const navigation = useNavigation();

    const [search, setSearch] = useState<string>('');
    const [keywordHistory, setKeywordHistory] = useState<string[]>([]);
    const [data, setData] = useState<any[]>([]);
    // 検索結果のローディング
    const [isfocused, setIsFocused] = useState<boolean>(false);
    const [searchLoading, setSearchLoading] = useState<boolean>(false);
    // 履歴のローディング（UIは最小限で、全画面ブロックはしない）
    const [historyLoading, setHistoryLoading] = useState<boolean>(false);
    const [historyLimit, setHistoryLimit] = useState<number>(10);
    const [showHistorySettings, setShowHistorySettings] = useState<boolean>(false);
    const [scrollOffset, setScrollOffset] = useState<number>(0);
    const [shouldRestoreScroll, setShouldRestoreScroll] = useState<boolean>(false);
    const flatListRef = React.useRef<any>(null);
    const hasInitialData = React.useRef<boolean>(false);
    const cachedData = React.useRef<any[]>([]);

    const handleSearch = (text: string) => {
        setSearch(text);
    }

    const fetchData = React.useCallback(async () => {
        try {
            setSearchLoading(true);
            console.log('[KeywordSearch] fetchData called with search term:', search);

            const res = await getKeywordApi({ searchTerm: search });
            setData(res.data);
            cachedData.current = res.data; // キャッシュに保存
            console.log('[KeywordSearch] fetchData completed, got', res.data.length, 'results, cached');
        } catch (error) {
            console.log('[KeywordSearch] Error fetching data:', error);
        }
        finally {
            setSearchLoading(false);
        }
    }, [search]);

    const fetchKeywordHistory = React.useCallback(async () => {
        try {
            setHistoryLoading(true);
            const res = await getKeywordHistoryApi(historyLimit);
            setKeywordHistory(res.data);
        } catch (error) {
            console.log('Error fetching keyword history:', error);
        } finally {
            setHistoryLoading(false);
        }
    }, [historyLimit]);

    useFocusEffect(
        React.useCallback(() => {
            console.log('[KeywordSearch] ========== useFocusEffect START ==========');
            console.log('[KeywordSearch] hasInitialData.current:', hasInitialData.current);
            console.log('[KeywordSearch] current search:', search);
            console.log('[KeywordSearch] current data length:', data.length);
            console.log('[KeywordSearch] cached data length:', cachedData.current.length);
            
            // 初回のみデータを取得
            if (!hasInitialData.current) {
                console.log('[KeywordSearch] >>> First time load, fetching initial data');
                hasInitialData.current = true;
                fetchData();
            } else {
                // 2回目以降（戻ってきた時）は、キーワード履歴のみ更新してスクロール位置を復元
                console.log('[KeywordSearch] >>> Returning to screen, restoring scroll and data from cache');
                
                // キャッシュされたデータを復元
                if (cachedData.current.length > 0) {
                    console.log('[KeywordSearch] Restoring', cachedData.current.length, 'items from cache');
                    setData(cachedData.current);
                }
                
                setShouldRestoreScroll(true);
            }
            
            console.log('[KeywordSearch] ========== useFocusEffect END ==========');
            
            return () => {
                console.log('[KeywordSearch] useFocusEffect cleanup');
            };
        }, [])
    );

    useEffect(() => {
        // usetimeout to delay the search
        // 検索フィールドにフォーカスがあり、検索テキストがある場合のみ実行
        const timeout = setTimeout(() => {
            if (search.length > 0 && isfocused) {
                console.log("[KeywordSearch] Debounced search triggered for:", search);
                fetchData();
            }
        }, 500);
        return () => clearTimeout(timeout);
    }, [search, isfocused, fetchData]);

    // 履歴は「検索欄にフォーカス かつ 検索文字なし」のときのみ取得
    useEffect(() => {
        if (isfocused && search.length === 0) {
            fetchKeywordHistory();
        }
    }, [isfocused, search, fetchKeywordHistory]);

    // キーボード検索時の処理
    const handleKeyboardSearch = async () => {
        if (search.trim().length > 0) {
            try {
                await addKeywordHistoryApi({ keyword: search.trim(), limit: historyLimit });
                fetchKeywordHistory(); // 履歴を更新
            } catch (error) {
                console.log('Error adding keyword to history:', error);
            }
        }
    };

    // キーワード履歴クリック時の処理
    const handleKeywordPress = async (keyword: string) => {
        // キーボードを閉じる
        Keyboard.dismiss();
        
        setSearch(keyword);
        setIsFocused(false);
        try {
            await addKeywordHistoryApi({ keyword, limit: historyLimit });
            fetchKeywordHistory();
            // 検索を実行
            const res = await getKeywordApi({ searchTerm: keyword });
            setData(res.data);
            cachedData.current = res.data; // キャッシュに保存
        } catch (error) {
            console.log('Error handling keyword press:', error);
        }
    };

    // 検索結果は常にdataを返す（フォーカス状態に関係なく）
    const getData = () => {
        return data;
    }

    const handleClear = async () => {
        setIsFocused(false);
        setSearch('');
        Keyboard.dismiss();
        try {
            const res = await getKeywordListApi({ searchTerm: '' });
            setData(res.data);
            cachedData.current = res.data; // キャッシュに保存
        } catch (error) {
            console.log('Error clearing search:', error);
        }
    };

    const showDeleteConfirmation = () => {
        Alert.alert(
            '履歴削除',
            'すべての検索履歴を削除しますか？',
            [
                {
                    text: 'キャンセル',
                    style: 'cancel',
                },
                {
                    text: '削除',
                    style: 'destructive',
                    onPress: deleteHistory,
                },
            ]
        );
    };

    const deleteHistory = async () => {
        try {
            await deleteKeywordHistoryApi();
            setKeywordHistory([]);
        } catch (error) {
            console.log('Error deleting history:', error);
        }
    }


    // 全画面ローディングは行わない（リロード感を出さないため）

    console.log("data", data);

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.searchContainer}>
                {!isfocused && (
                    <BackButton
                        onPress={() => navigation.goBack()}
                        style={{ backgroundColor: colors.white, marginLeft: 24 }}
                    />
                )}
                <View style={{ flex: 1, marginRight: isfocused ? 8 : 16, marginHorizontal: 24 }}>
                    <SearchField
                        placeholder='店名、ジャンル、エリアなど'
                        onChangeText={handleSearch}
                        value={search}
                        isfocused={isfocused}
                        setIsFocused={setIsFocused}
                        onSubmitEditing={handleKeyboardSearch}
                    />
                </View>
                {
                    isfocused &&
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={handleClear}
                        style={styles.cancelButton}>
                        <Text style={styles.clearText}>キャンセル</Text>
                    </TouchableOpacity>
                }
            </View>

            <View style={{ flex: 1, backgroundColor: colors.background }}>

                {/* キーワード履歴表示（フォーカス時のみ） */}
                {isfocused && search.length === 0 && (
                    <View style={styles.keywordHistorySection}>
                        <View style={styles.historyContainer}>
                            <Text style={styles.historyText}>検索履歴</Text>
                            <View style={styles.historyActions}>
                                <TouchableOpacity
                                    activeOpacity={0.8}
                                    onPress={() => setShowHistorySettings(!showHistorySettings)}>
                                    <Text style={styles.settingsText}>設定</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    activeOpacity={0.8}
                                    onPress={showDeleteConfirmation}>
                                    <Text style={styles.deleteHistory}>すべて削除</Text>
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* 履歴件数設定 */}
                        {showHistorySettings && (
                            <View style={styles.historySettings}>
                                <Text style={styles.settingsLabel}>表示件数: {historyLimit}件</Text>
                                <View style={styles.limitButtons}>
                                    {[5, 10, 15, 20].map((limit) => (
                                        <TouchableOpacity
                                            key={limit}
                                            style={[
                                                styles.limitButton,
                                                historyLimit === limit && styles.limitButtonActive
                                            ]}
                                            onPress={() => setHistoryLimit(limit)}>
                                            <Text style={[
                                                styles.limitButtonText,
                                                historyLimit === limit && styles.limitButtonTextActive
                                            ]}>{limit}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        )}

                        {/* キーワード履歴リスト */}
                        {keywordHistory.length > 0 ? (
                            <View style={styles.keywordList}>
                                {keywordHistory.map((keyword, index) => (
                                    <TouchableOpacity
                                        key={`keyword_${index}`}
                                        style={styles.keywordItem}
                                        onPress={() => handleKeywordPress(keyword)}>
                                        <Text style={styles.keywordText}>{keyword}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        ) : (
                            <View style={styles.emptyHistory}>
                                <Text style={styles.emptyHistoryText}>検索履歴がありません</Text>
                            </View>
                        )}
                    </View>
                )}

                {/* 検索結果表示 */}
                {(!isfocused || search.length > 0) && (
                    <>
                        {searchLoading ? (
                            <View style={{ marginTop: 24 }}>
                                <ActivityIndicator size="large" color={colors.primary} />
                            </View>
                        ) : (
                            <StoreWrapper
                                isFocused={isfocused}
                                data={getData()}
                                loading={searchLoading}
                                setData={setData}
                                onKeywordPress={handleKeywordPress}
                                currentSearchKeyword={search}
                                historyLimit={historyLimit}
                                flatListRef={flatListRef}
                                onScroll={(offset) => setScrollOffset(offset)}
                                shouldRestoreScroll={shouldRestoreScroll}
                                scrollOffset={scrollOffset}
                                onScrollRestored={() => setShouldRestoreScroll(false)}
                            />
                        )}
                    </>
                )}
            </View>
        </SafeAreaView >
    )
}

export default KeywordSearch

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: colors.background,
    },
    searchContainer: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.white,
    },
    clearText: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.primary,
    },
    cancelButton: {
        paddingHorizontal: 8,
        paddingVertical: 8,
        marginRight: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    keywordHistorySection: {
        flex: 1,
        backgroundColor: colors.white,
        paddingTop: 16,
    },
    historyContainer: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 8,
    },
    historyActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    historyText: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.grayAlpha100,
    },
    settingsText: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.primary,
    },
    deleteHistory: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.primary,
    },
    historySettings: {
        paddingHorizontal: 24,
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: colors.grayAlpha10,
    },
    settingsLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.grayAlpha100,
        marginBottom: 12,
    },
    limitButtons: {
        flexDirection: 'row',
        gap: 8,
    },
    limitButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: colors.blue5,
        borderWidth: 1,
        borderColor: colors.blue5,
    },
    limitButtonActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    limitButtonText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.primary,
    },
    limitButtonTextActive: {
        color: colors.white,
    },
    keywordList: {
        paddingHorizontal: 24,
        paddingTop: 16,
    },
    keywordItem: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: colors.blue5,
        borderRadius: 12,
        marginBottom: 8,
    },
    keywordText: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.primary,
    },
    emptyHistory: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 40,
    },
    emptyHistoryText: {
        fontSize: 14,
        color: colors.grayAlpha50,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
})