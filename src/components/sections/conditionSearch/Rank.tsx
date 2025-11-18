import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Icons } from '../../../constants/Icons';
import { colors } from '../../../constants/colors';

interface HashtagProps {
    tags: string[];
    selectedRanks: string[];
    setSelectedRanks: (ranks: string[]) => void;
}

const Rank = ({ tags = [], selectedRanks, setSelectedRanks }: HashtagProps) => {

    const toggleTagSelection = (tag) => {
        if (selectedRanks.includes(tag)) {
            setSelectedRanks(selectedRanks.filter(selectedTag => selectedTag !== tag));
        } else {
            setSelectedRanks([...selectedRanks, tag]);
        }
    };

    const isTagSelected = (tag) => selectedRanks.includes(tag);

    return (

        <View style={styles.tagsContainer}>
            {tags.map((tag, index) => (
                <TouchableOpacity
                    key={index}
                    style={[
                        styles.tagButton,
                        isTagSelected(tag) ? styles.tagButtonSelected : styles.tagButtonUnselected
                    ]}
                    onPress={() => toggleTagSelection(tag)}
                >
                    <View style={[styles.checkIconContainer, isTagSelected(tag) ? styles.checkIconSelected : null]}>
                        {isTagSelected(tag) && <Icons.Tic />}
                    </View>
                    <Text style={styles.tagText}>{tag.toString()}</Text>
                </TouchableOpacity>
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    tagsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'flex-start',
        marginBottom: 24,
    },
    tagButton: {
        paddingVertical: 7,
        paddingHorizontal: 6,
        paddingRight: 12,
        borderRadius: 20, // Rounded corners
        borderWidth: 1,
        borderColor: colors.gray10,
        marginRight: 8,
        marginBottom: 8,
        flexDirection: 'row', // For icon and text alignment
        alignItems: 'center',
    },
    tagButtonSelected: {
        backgroundColor: colors.blue5, // Background color when selected
        borderColor: colors.primary, // Border color when selected
    },
    tagButtonUnselected: {
        backgroundColor: 'transparent', // Transparent background when unselected
    },
    tagText: {
        color: colors.grayAlpha100, // Default text color
        fontSize: 14,
        fontWeight: '500',
    },
    checkIconContainer: {
        width: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.grayAlpha20,
        borderRadius: 10000,
        marginRight: 8,
    },
    checkIconSelected: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
});

export default Rank;