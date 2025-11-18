import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native'
import React from 'react'
import StoreBulletinCard from './StoreBulletinCard';
import { colors } from '../../../constants/colors';

interface Result {
    image: string;
    title: string;
    industry: string;
}

interface StoreBulletinProps {
    data: Result[];
    loading: boolean;
    storeId: string;
}


const StoreBulletin = ({ data, loading, storeId }: StoreBulletinProps) => {
    return (
        <View style={styles.container}>
            <FlatList
                data={data}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => <StoreBulletinCard data={item} storeId={storeId} />}
                // loading activity indicator
                ListEmptyComponent={
                    loading ? (
                        <ActivityIndicator size="large" color={colors.primary} />
                    ) : data.length === 0 ? (
                        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                            <Text style={{ color: colors.primary }}>投稿がありません</Text>
                        </View>
                    ) : null
                }
            />
        </View>
    )
}

export default StoreBulletin

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: 15,
    },
});
