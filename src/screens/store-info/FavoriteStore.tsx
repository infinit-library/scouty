import { View, Text, SafeAreaView, TouchableOpacity, StyleSheet, Keyboard, ActivityIndicator } from 'react-native'
import React, { useEffect, useState } from 'react'
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import SearchField from '../../components/fields/SearchField';
import StoreWrapper from '../../components/sections/keyboardSearch/StoreWrapper';
import { colors } from '../../constants/colors';
import { deleteHistoryApi, getBookmarkListApi, getHistoryListApi } from '../../api/StoreSearchApi';
import BackButton from '../../components/buttons/BackButton';

const FavoriteStore = () => {
    const navigation = useNavigation();

    const [search, setSearch] = useState<string>('');
    const [data, setData] = useState<any[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [isfocused, setIsFocused] = useState<boolean>(false);

    const handleSearch = (text: string) => {
        setSearch(text);
    }

    const fetchData = async () => {
        try {
            const res = await getBookmarkListApi({ searchTerm: search });
            setData(res.data);

            console.log("res.data", res.data);

        } catch (error) {
            console.log('Error fetching data:', error);
        }
        finally {
        }
    };

    useFocusEffect(
        React.useCallback(() => {
            fetchData();
        }, [])
    );

    useEffect(() => {
        // usetimeout to delay the search
        const timeout = setTimeout(() => {
            if (search.length > 0 && isfocused) {
                console.log("timeout called");

                fetchData();
            }
        }, 500);
        return () => clearTimeout(timeout);
    }
        , [search]);

    const handleClear = async () => {
        setIsFocused(false);
        setSearch('');
        Keyboard.dismiss();
        try {
            const res = await getBookmarkListApi({ searchTerm: '' });
            setData(res.data);
        } catch (error) {
            console.log('Error clearing search:', error);
        }
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.searchContainer}>
                    <BackButton
                        onPress={() => navigation.goBack()}
                        style={{ backgroundColor: colors.white, marginLeft: 24 }}
                    />
                    <View style={{ width: '78%' }}>
                        <SearchField
                            placeholder='店名、ジャンル、エリアなど'
                            onChangeText={handleSearch}
                            value={search}
                            isfocused={isfocused}
                            setIsFocused={setIsFocused}
                        />
                    </View>
                </View>

                <ActivityIndicator
                    size="large"
                    color={colors.primary} />
            </SafeAreaView>
        )
    }

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.searchContainer}>
                {
                    !isfocused && (
                        <BackButton
                            onPress={() => navigation.goBack()}
                            style={{ backgroundColor: colors.white, marginLeft: 24 }}
                        />
                    )
                }
                <View style={{ width: '78%' }}>
                    <SearchField
                        placeholder='店名、ジャンル、エリアなど'
                        onChangeText={handleSearch}
                        value={search}
                        isfocused={isfocused}
                        setIsFocused={setIsFocused}
                    />
                </View>
                {
                    isfocused &&
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => navigation.goBack()}>
                        <Text style={styles.clearText}>キャンセル</Text>
                    </TouchableOpacity>
                }
            </View>

            <View style={{ flex: 1, backgroundColor: colors.background }}>
                <StoreWrapper
                    data={data}
                    loading={loading}
                    showBookmark={true}
                    setData={setData}
                />
            </View>
        </SafeAreaView >
    )
}

export default FavoriteStore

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
    historyContainer: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 8,
        paddingTop: 24,
    },
    historyText: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.grayAlpha100,
    },
    deleteHistory: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.primary,
    },
})