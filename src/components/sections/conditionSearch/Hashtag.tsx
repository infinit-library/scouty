import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Icons } from '../../../constants/Icons';
import { colors } from '../../../constants/colors';

interface HashtagProps {
    tags: string[];
    setSelectedTagIds: (ids: string[]) => void;
    selectedTagIds: string[];
}

const Hashtag = ({ tags = [], setSelectedTagIds, selectedTagIds }: HashtagProps) => {


    // Function to toggle selection for a given tag ID
    const toggleTagSelection = (tagId: string) => {
        let newSelectedTagIds: string[];
        if (selectedTagIds.includes(tagId)) {
            // Tag is already selected, remove it
            newSelectedTagIds = selectedTagIds.filter(selectedId => selectedId !== tagId);
        } else {
            // Tag is not selected, add it
            newSelectedTagIds = [...selectedTagIds, tagId];
        }
        setSelectedTagIds(newSelectedTagIds);

        // Optional: Call onSelectionChange prop if it exists
        // onSelectionChange?.(newSelectedTagIds);
    };

    // Function to check if a tag ID is selected
    const isTagSelected = (tagId: string) => selectedTagIds.includes(tagId);

    return (

        <View style={styles.tagsContainer}>
            {/* Map over the array of tag objects */}
            {tags.map((tag /* { _id, name, ...rest } */) => ( // Each 'tag' is now an object
                <TouchableOpacity
                    // Use the unique _id for the key
                    key={tag._id}
                    style={[
                        styles.tagButton,
                        // Check selection using the tag's _id
                        isTagSelected(tag._id) ? styles.tagButtonSelected : styles.tagButtonUnselected
                    ]}
                    // Toggle selection using the tag's _id
                    onPress={() => toggleTagSelection(tag._id)}
                >
                    {/* Check selection using the tag's _id for displaying the icon */}
                    <View style={[styles.checkIconContainer, isTagSelected(tag._id) ? styles.checkIconSelected : null]}>
                        {isTagSelected(tag._id) && <Icons.Tic />}
                    </View>
                    {/* Display the tag's name property */}
                    <Text style={styles.tagText}>{tag.name}</Text>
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

export default Hashtag;