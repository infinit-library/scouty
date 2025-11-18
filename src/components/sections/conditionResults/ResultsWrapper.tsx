import { View, StyleSheet, FlatList, Text, ActivityIndicator } from 'react-native'
import React from 'react'
import { colors } from '../../../constants/colors'
import ResultCard from './ResultCard';


interface Result {
    image: string;
    title: string;
    industry: string;
}

interface BulletinWrapperProps {
    data: Result[];
    loading: boolean;
}

const ResultsWrapper = ({ data, loading }: BulletinWrapperProps) => {

    return (
        <View style={styles.container}>
            <FlatList
                data={data}
                keyExtractor={(item) => item?._id}
                renderItem={({ item }) => <ResultCard data={item} />}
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

export default ResultsWrapper;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: 15,
    },
});
