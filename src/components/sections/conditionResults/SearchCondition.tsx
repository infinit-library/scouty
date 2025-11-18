import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import React from 'react'
import { colors } from '../../../constants/colors'
import { useNavigation } from '@react-navigation/native';

interface Condition {
    industry: string;
    selectedTagIds: string[];
    selectedRanks: number[];
    hashtagList: {
        _id: string;
        name: string;
        createdAt: string;
        __v: number;
    }[];
    selectedAreas: Record<string, boolean>;
}

const SearchCondition = ({ industry, selectedTagIds, selectedRanks, hashtagList, selectedAreas }: Condition) => {
    const navigation = useNavigation();
    // Get selected hashtag names
    const selectedHashtags = hashtagList?.filter(tag => selectedTagIds.includes(tag._id))?.map(tag => tag.name)?.join(', ');

    return (
        <View style={styles.container}>
            <View style={styles.cardContainer}>
                <View style={styles.cardHeader}>
                    <Text style={styles.heading}>検索条件</Text>
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => navigation.goBack()}
                    >
                        <Text style={styles.change}>条件変更</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.content}>
                    <Text style={styles.contentText}>{industry}</Text>
                    {selectedHashtags && (
                        <>
                            <Text style={styles.contentText}>|</Text>
                            <Text style={styles.contentText}>{selectedHashtags}</Text>
                        </>
                    )}
                    {selectedRanks?.length > 0 && (
                        <>
                            <Text style={styles.contentText}>|</Text>
                            <Text style={styles.contentText}>ランク{selectedRanks.join(',')}</Text>
                        </>
                    )}
                    {selectedAreas && (
                        <>
                            <Text style={styles.contentText}>|</Text>
                            <Text style={styles.contentText}>{Object.keys(selectedAreas).map(key => selectedAreas[key] ? key : '').join(', ')}</Text>
                        </>
                    )}
                </View>
            </View>
        </View>
    )
}

export default SearchCondition

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 24,
    },
    cardContainer: {
        flexDirection: 'column',
        backgroundColor: colors.blue5,
        paddingVertical: 16,
        paddingHorizontal: 16,
        borderRadius: 12,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    heading: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.grayAlpha100,
    },
    change: {
        fontSize: 12,
        fontWeight: '500',
        color: colors.primary,
    },

    content: {
        flexDirection: 'row',
        columnGap: 8,
        alignItems: 'center',
        flexWrap: 'wrap',
    },
    contentText: {
        fontSize: 13,
        fontWeight: '400',
        color: colors.gray100,
    },

})