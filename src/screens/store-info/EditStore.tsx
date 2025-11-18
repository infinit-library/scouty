import { View, Text, SafeAreaView, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity, Keyboard } from 'react-native'
import React, { use, useCallback, useEffect, useMemo, useState } from 'react'
import Header from '../../components/common/Header'
import { colors } from '../../constants/colors'
import TextField, { HashField } from '../../components/fields/TextField'
import { widthPercentageToDP as wp } from 'react-native-responsive-screen'
import { SelectList } from 'react-native-dropdown-select-list'
import { Icons, StarIcons } from '../../constants/Icons'
import RatingField from '../../components/fields/RatingField'
import TextArea from '../../components/fields/TextArea'
import PrimaryButton from '../../components/buttons/primaryButton'
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native'
import { EditStoreRequestApi, getHashtagListApi, getIndustryListApi, getSingleStoreApi } from '../../api/StoreSearchApi'
import { useSelector } from 'react-redux'



const StarRating = ({ rating }) => {
    const filledStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    const emptyStars = 5 - Math.ceil(rating);

    const stars = [];
    for (let i = 0; i < filledStars; i++) {
        stars.push(<StarIcons.LargeFullStar key={`full-${i}`} />);
    }
    if (hasHalfStar) {
        stars.push(<StarIcons.LargeHalfStar key="half" />);
    }
    for (let i = 0; i < emptyStars; i++) {
        stars.push(<StarIcons.LargeEmptyStar key={`empty-${i}`} />);
    }
    return <View style={styles.starContainer}>{stars}</View>;
};

const EditStore = () => {


    const route = useRoute();
    const { store } = route.params as { store: any };


    const [name, setName] = React.useState<string>(store.storeName);

    const [industryList, setIndustryList] = useState<string[]>([]);

    const [selectedIndustryId, setSelectedIndustryId] = useState<string>(store?.Industry?._id || ''); // Store the ID

    const [rank, setRank] = React.useState<string>(store.rating.toString());
    const [SB, setSB] = React.useState<string>(store.SB);
    const [K, setK] = React.useState<string>(store.K);
    const [detail, setDetail] = React.useState<string>(store.Details);

    // State for available hashtags fetched from API
    const [availableHashtags, setAvailableHashtags] = useState<HashtagData[]>([]);
    // State for the user's current input in the hashtag search field
    const [hashtagSearchTerm, setHashtagSearchTerm] = useState('');
    // State for the list of hashtags filtered based on the search term
    const [suggestedHashtags, setSuggestedHashtags] = useState<HashtagData[]>([]);
    // State for the hashtags the user has SELECTED (store full objects or IDs?)
    // Let's store the full HashtagData objects for easier rendering later.
    const [selectedHashtags, setSelectedHashtags] = useState<HashtagData[]>(store?.hashTag || []);

    const [noChange, setNoChange] = useState(false);

    const navigation = useNavigation();

    const initialIndustryOption = store?.Industry
        ? { key: store.Industry._id, value: store.Industry.industryName } // Assumes store.Industry has _id and industryName
        : undefined; // Set to undefined if no initial store industry, so placeholder is shown



    const fetchIndustryList = async () => {
        try {
            const res = await getIndustryListApi();
            setIndustryList(res.data);
        } catch (error) {
            console.error('Error fetching industry list:', error);
        }
    };

    const fetchHashtagList = async () => {
        try {
            const res = await getHashtagListApi();
            setAvailableHashtags(res.data);
        } catch (error) {
            console.error('Error fetching hashtag list:', error);
        }
    };

    useFocusEffect(
        React.useCallback(() => {
            fetchIndustryList();
            fetchHashtagList();
        }, [])
    );

    const filterHashtags = useMemo(() => {
        const term = hashtagSearchTerm.trim().toLowerCase();

        if (!term) {
            // Return empty list if search term is empty
            return [];
        }

        return availableHashtags.filter(hashtag => {
            // Filter hashtags whose name contains the search term (case-insensitive)
            // Ensure the hashtag is NOT already selected
            const isAlreadySelected = selectedHashtags.some(selected => selected._id === hashtag._id);
            return hashtag.name.toLowerCase().includes(term) && !isAlreadySelected;
        });
    }, [hashtagSearchTerm, availableHashtags, selectedHashtags]); // Re-run when search term or available/selected hashtags change

    // Update suggestedHashtags state whenever filterHashtags memo value changes
    useEffect(() => {
        setSuggestedHashtags(filterHashtags);
        // If search term is cleared, dismiss keyboard
        if (hashtagSearchTerm === '') {
            Keyboard.dismiss();
        }
    }, [filterHashtags, hashtagSearchTerm]);


    // --- Handle Hashtag Selection from Suggestions ---
    const handleSelectHashtag = useCallback((hashtag: HashtagData) => {
        // Check if the hashtag is already in the selected list (should be filtered out, but defensive)
        const isAlreadySelected = selectedHashtags.some(selected => selected._id === hashtag._id);

        if (!isAlreadySelected) {
            // Add the selected hashtag object to the list of selected hashtags
            setSelectedHashtags(prevSelected => [...prevSelected, hashtag]);
            // Clear the search input and suggestions after selection
            setHashtagSearchTerm('');
            setSuggestedHashtags([]); // Explicitly clear suggestions
            // Optional: Dismiss keyboard
            Keyboard.dismiss();
        }
    }, [selectedHashtags, setSelectedHashtags, setHashtagSearchTerm, setSuggestedHashtags]); // Dependencies

    // --- Handle Removing a Selected Hashtag ---
    const handleRemoveHashtag = useCallback((tagId: string) => {
        // Filter out the hashtag with the given ID from the selected list
        setSelectedHashtags(prevSelected => prevSelected.filter(tag => tag._id !== tagId));
        // No need to update suggestions here unless the removed tag should immediately reappear as a suggestion
    }, [setSelectedHashtags]); // Dependency

    useEffect(() => {
        // check if any changes have been made
        if (
            name !== store.storeName ||
            selectedIndustryId !== store.Industry._id ||
            rank !== store.rating.toString() ||
            SB !== store.SB ||
            K !== store.K ||
            detail !== store.Details ||
            selectedHashtags.length !== store.hashTag.length
        ) {
            setNoChange(false);
        } else {
            setNoChange(true);
        }
    }, [
        name,
        selectedIndustryId,
        rank,
        SB,
        K,
        detail,
        selectedHashtags,
        store
    ]);

    const handleSubmit = async () => {
        try {
            const res = await EditStoreRequestApi(
                store._id,
                {
                    storeName: name,
                    Industry: selectedIndustryId,
                    hashTag: selectedHashtags.map(tag => tag._id), // Send only the IDs of selected hashtags
                    rating: parseFloat(rank),
                    Details: detail,
                    SB: SB,
                    K: K,
                }
            );
            console.log('Store updated successfully:', res);
            navigation.goBack();
        } catch (error) {
            console.error('Error updating store:', error);
        }
    };



    return (
        <SafeAreaView style={styles.container}>
            <Header
                heading='店舗情報の編集' />
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={4}
            >
                <ScrollView>

                    {/* SB */}
                    <View style={styles.textContainer}>
                        <Text style={styles.labelText}>店名</Text>
                        <TextField
                            placeholder=""
                            onChange={setName}
                            value={name}
                            width={wp(90)}
                        />
                    </View>

                    {/* Industry */}
                    <View style={styles.textContainer}>
                        <Text style={styles.labelText}>業種</Text>
                        <SelectList
                            placeholder="業種選択"
                            // Set the selected ID when the user picks a new item
                            setSelected={(val) => setSelectedIndustryId(val)}
                            data={industryList} // Full list of options
                            search={false}
                            // *** Set the initial selected value using defaultOption ***
                            // Pass the calculated initialIndustryOption object here
                            defaultOption={initialIndustryOption}
                            arrowicon={
                                <View style={styles.dropdownIcon}>
                                    <Icons.Dropdown />
                                </View>
                            }
                            save="key" // Make sure 'save' is set to 'key' if you want to save the ID (_id)
                            dropdownStyles={styles.dropdownStyles}
                            boxStyles={styles.boxStyles}
                            inputStyles={styles.inputStyles}
                            dropdownTextStyles={styles.dropdownTextStyles}
                        />
                    </View>

                    {/* Rating */}
                    <View style={styles.textContainer}>
                        <Text style={styles.labelText}>ランク</Text>
                        <View style={styles.ratingContainer}>
                            <RatingField
                                placeholder="0.0"
                                onChange={setRank}
                                value={rank}
                                width={wp(13)}
                                bgColor={colors.blue5}
                                textColor={colors.primary}
                            />

                            <StarRating rating={rank} />
                        </View>
                    </View>

                    {/* SB */}
                    <View style={styles.textContainer}>
                        <Text style={styles.labelText}>SB</Text>
                        <TextField
                            placeholder="テキストが表示されます"
                            value={SB}
                            onChange={setSB}
                            width={wp(90)}
                        />
                    </View>

                    <View style={styles.textContainer}>
                        <Text style={styles.labelText}>K</Text>
                        <TextField
                            placeholder="テキストが表示されます"
                            value={K}
                            onChange={setK}
                            width={wp(90)}
                        />
                    </View>

                    <View style={styles.textContainer}>
                        <Text style={styles.labelText}>ハッシュタグ</Text>

                        {/* Hashtag Search Input Field */}
                        <HashField
                            placeholder="追加するハッシュタグを検索" // Updated placeholder
                            value={hashtagSearchTerm} // Bind to search term state
                            onChange={setHashtagSearchTerm} // Update search term state on change
                            width={wp(90)}
                        // Removed onSubmit prop
                        />

                        {/* Suggested Hashtags List (appears conditionally) */}
                        {hashtagSearchTerm.length > 0 && suggestedHashtags.length > 0 && (
                            <View style={styles.suggestionsContainer}>
                                {suggestedHashtags.map((hashtag) => (
                                    // Make each suggestion a pressable item
                                    <TouchableOpacity
                                        key={hashtag._id}
                                        style={styles.suggestionButton}
                                        onPress={() => handleSelectHashtag(hashtag)} // Select the hashtag object
                                    >
                                        {/* Display the name of the suggested hashtag */}
                                        <Text style={styles.suggestionText}>{hashtag.name}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}

                        {/* Selected Hashtags List (appears if any selected) */}
                        {selectedHashtags.length > 0 && (
                            <View style={styles.selectedHashtagsContainer}>
                                {selectedHashtags.map((hashtag) => ( // Map over selected HashtagData objects
                                    // Display each selected hashtag
                                    <View style={styles.hashBoxStyle} key={hashtag._id}>
                                        {/* Display the name */}
                                        <Text style={styles.selectedHashText}>
                                            {hashtag.name}
                                        </Text>
                                        {/* Button to remove the hashtag */}
                                        <TouchableOpacity
                                            style={styles.closeIcon}
                                            onPress={() => handleRemoveHashtag(hashtag._id)} // Remove by ID
                                        >
                                            <Icons.Close />
                                        </TouchableOpacity>
                                    </View>
                                ))}
                            </View>
                        )}
                    </View>

                    <View style={styles.textContainer}>
                        <Text style={styles.labelText}>詳細情報</Text>
                        <TextArea
                            placeholder="テキストが表示されます"
                            value={detail}
                            onChange={setDetail}
                            width={wp(90)}
                        />
                    </View>

                </ScrollView>

                <View style={styles.confirmButton}>
                    <PrimaryButton
                        text={'申請する'}
                        onPress={handleSubmit}
                        icon={false}
                        iconSource={null}
                        iconSourceRight={null}
                        backgroundColor={colors.primary}
                        borderColor={colors.primary}
                        textColor={colors.white}
                        disabled={noChange}
                    />
                </View>
            </KeyboardAvoidingView>



        </SafeAreaView>
    )
}

export default EditStore

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: colors.background,
    },
    textContainer: {
        width: '100%',
        flexDirection: 'column',
        paddingHorizontal: 24,
        paddingTop: 24,
    },
    labelText: {
        fontSize: 14,
        fontWeight: '700',
        marginBottom: 4,
        color: colors.grayAlpha100,
    },
    dropdownStyles:
    {
        position: 'absolute',
        top: 32,
        left: 0,
        right: 0,
        zIndex: 9999,
        backgroundColor: colors.blue5,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.blue5,
    },
    boxStyles: {
        backgroundColor: colors.blue5,
        borderColor: colors.blue5,
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    inputStyles: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: '500',
        minWidth: 52,
    },
    dropdownTextStyles: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: '500',
    },
    dropdownIcon: {
        width: 16,
        height: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    ratingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: 12,
    },
    starContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: 4,
    },
    hashtagContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 8,
    },
    hashBoxStyle: {
        borderRadius: 100,
        paddingVertical: 4,
        paddingHorizontal: 8,
        paddingLeft: 16,
        columnGap: 8,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.blue50,
    },
    selectedHashtagsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap', // Allow selected tags to wrap
        marginTop: 15, // Space above selected tags list
        gap: 4, // Space between selected tags
    },
    selectedHashText: {
        fontSize: 14,
        color: colors.primary, // White text color for selected tag
        marginRight: 4, // Space between text and close icon
    },
    suggestionsContainer: {
        marginTop: 5, // Space above suggestion list, below input
        borderWidth: 1,
        borderColor: colors.grayAlpha10,
        borderRadius: 8,
        maxHeight: 200, // Limit height, allow scrolling if many suggestions
        overflow: 'hidden', // Clip suggestions to container
        backgroundColor: colors.white, // White background for suggestions
    },
    suggestionButton: {
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#eee', // Separator between suggestions
    },
    suggestionText: {
        fontSize: 16,
        color: colors.grayAlpha100, // Text color for suggestions
    },

    closeIcon: {
        width: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    confirmButton: {
        width: '100%',
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: colors.grayAlpha10,
        paddingHorizontal: 24,
    },
})
