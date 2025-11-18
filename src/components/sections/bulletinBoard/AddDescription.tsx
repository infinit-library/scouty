import { View, Text, TextInput, TouchableOpacity, Image, FlatList, StyleSheet, NativeSyntheticEvent, TextInputSelectionChangeEventData } from 'react-native'
import React, { useEffect, useRef, useState } from 'react'
import { colors } from '../../../constants/colors'
import useDebounce from '../../../hooks/useDebounce';
import { GetAllContactsApi } from '../../../api/chatApi';
import { renderDescriptionWithMentions, renderPlainTextDescription } from '../../../utils/renderTextWithMentions';
import { MentionInput } from 'react-native-controlled-mentions';

interface User {
    _id: string;
    firstName: string;
    lastName: string;
    profilePicture?: string;
}

interface MentionDetails {
    query: string;
    mentionStartIndex: number;
}

const getMentionDetails = (text: string, cursorPosition: number): MentionDetails => {
    let query = '';
    let mentionStartIndex = -1;
    console.log('text', text);
    // Search backward from the cursor position
    for (let i = cursorPosition - 1; i >= 0; i--) {
        const char = text[i];
        console.log('char', char);
        if (char === '@') {
            mentionStartIndex = i;
            // The query is the text between '@' and the cursor
            query = text.substring(mentionStartIndex + 1, cursorPosition).trim();
            break; // Found the start of the mention
        }
        if (char === ' ' || char === '\n') {
            // If we hit a space or newline before '@', it's not a valid mention start
            break;
        }
    }

    return { query, mentionStartIndex };
};

interface AddDescriptionProps {
    description: string;
    setDescription: (text: string) => void;
    cursorPosition: { start: number; end: number };
    setCursorPosition: (position: { start: number; end: number }) => void;
    descriptionInputRef: React.RefObject<TextInput>;
    setMentionedUser:any
}

const AddDescription: React.FC<AddDescriptionProps> = ({ 
    description, 
    setDescription, 
    cursorPosition, 
    setCursorPosition, 
    descriptionInputRef ,
    setMentionedUser
}) => {
    // State for mention functionality
    const [suggestedUsers, setSuggestedUsers] = useState<User[]>([]);
    const [loadingSuggestions, setLoadingSuggestions] = useState(false);
    const [mentionKeyword, setMentionKeyword] = useState('');

    const debouncedMentionQuery = useDebounce(description, 200); // Reduced debounce time to 200ms

    // Effect to fetch users for mention suggestions
    useEffect(() => {
        console.log('mentionKeyword', mentionKeyword);
        if (mentionKeyword.length >= 2) {
            setLoadingSuggestions(true);
            GetAllContactsApi('all', mentionKeyword)
                .then(res => setSuggestedUsers(res?.data || []))
                .catch(() => setSuggestedUsers([]))
                .finally(() => setLoadingSuggestions(false));
        } else {
            setSuggestedUsers([]);
        }
    }, [mentionKeyword]);
    console.log('keyword', mentionKeyword);
    const handleDescriptionChange = (text: string) => {
        setDescription(text);
        // Get the current cursor position from the ref if available
        const cursor = descriptionInputRef.current?.props.selection?.start ?? text.length;
        const { query } = getMentionDetails(text, cursor);
        setMentionKeyword(query);
    };

    // Handle cursor position changes and extract mention query
    const handleSelectionChange = (event: NativeSyntheticEvent<TextInputSelectionChangeEventData>) => {
        const { start, end } = event.nativeEvent.selection;
        setCursorPosition({ start, end });
        // Update mention keyword when cursor position changes
        const { query } = getMentionDetails(description, start);
        setMentionKeyword(query);
    };

    const handleUserSelect = (user: User) => {
        const displayName = user.displayName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'ユーザー';
        const mentionString = `@${displayName}`; // Fixed mention form
        const { query, mentionStartIndex } = getMentionDetails(description, cursorPosition.start);

        if (mentionStartIndex === -1) {
            console.warn("Selected user but could not find mention start index.");
            setSuggestedUsers([]);
            return;
        }

        // Create a styled mention string with blue color
        const styledMentionString = `@${displayName}`;

        // Replace the text from '@' to the current cursor position
        const newDescription =
            description.substring(0, mentionStartIndex) + // Text before '@'
            styledMentionString + // The formatted mention string
            description.substring(cursorPosition.start); // Text after the cursor

        setDescription(newDescription);

        // Store the mentioned user
        setMentionedUser((prevUsers: User[]) => {
            // Check if user is already mentioned to avoid duplicates
            const isAlreadyMentioned = prevUsers.some(u => u._id === user._id);
            if (isAlreadyMentioned) {
                return prevUsers;
            }
            return [...prevUsers, user];
        });

        // Calculate the new cursor position: after the inserted mention string
        const newCursorPos = mentionStartIndex + styledMentionString.length;
        setCursorPosition({ start: newCursorPos, end: newCursorPos });

        // Manually set the cursor position in the native input if needed
        if (descriptionInputRef.current) {
            descriptionInputRef.current.setNativeProps({
                selection: { start: newCursorPos, end: newCursorPos },
            });
        }
    };

    const renderUserSuggestion = ({ item }: { item: User }) => (
        <TouchableOpacity
            style={styles.suggestionItem}
            onPress={() => handleUserSelect(item)}
        >
            <Image
                source={{ uri: item?.profilePicture }} // Assuming user object has a profile picture URL
                style={{ width: 25, height: 25, borderRadius: 20, marginRight: 4 }} // Adjust size and style as needed
            />
            {/* Assuming user object has firstName and lastName */}
            <Text style={styles.suggestionText}>{item.displayName || `${item.firstName || ''} ${item.lastName || ''}`.trim() || 'ユーザー'}</Text>
        </TouchableOpacity>
    );


    return (
        <View style={{ flex: 1, position: 'relative' }}>
            <MentionInput
                value={description}
                onChange={(text: string) => {
                    handleDescriptionChange(text);
                }}
                onSelectionChange={handleSelectionChange}
                partTypes={[
                    {
                        trigger: '@',
                        textStyle: { color: colors.primary, fontWeight: 'bold' },
                        renderSuggestions: ({ keyword = '', onSuggestionPress }) => {
                            if (keyword.length < 2) return null;
                            if (loadingSuggestions) {
                                return <Text style={{ padding: 16 }}>Loading...</Text>;
                            }
                            return (
                                <View style={styles.suggestionsContainer}>
                                    <FlatList
                                        data={suggestedUsers}
                                        renderItem={({ item }) => (
                                            <TouchableOpacity
                                                style={styles.suggestionItem}
                                                onPress={() => {
                                                    handleUserSelect(item);
                                                    onSuggestionPress({
                                                        id: item._id,
                                                        name: item.displayName || `${item.firstName || ''} ${item.lastName || ''}`.trim() || 'ユーザー',
                                                    });
                                                }}
                                            >
                                                <Image
                                                    source={{ uri: item?.profilePicture }}
                                                    style={{ width: 25, height: 25, borderRadius: 20, marginRight: 4 }}
                                                />
                                                <Text style={styles.suggestionText}>{item.displayName || `${item.firstName || ''} ${item.lastName || ''}`.trim() || 'ユーザー'}</Text>
                                            </TouchableOpacity>
                                        )}
                                        keyExtractor={item => item._id}
                                        style={styles.suggestionsList}
                                        keyboardShouldPersistTaps="always"
                                    />
                                </View>
                            );
                        },
                    },
                ]}
                style={styles.descriptionInput}
                placeholder="入力してください"
                multiline={true}
                placeholderTextColor={colors.grayAlpha20}
                selectionColor={colors.primary}
                textAlignVertical="top"
                textAlign="left"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="off"
                autoFocus={false}
                maxLength={500}
            />
        </View>
    )
}

export default AddDescription

const styles = StyleSheet.create({
    descriptionInput: {
        flex: 1,
        fontSize: 14,
        fontWeight: '400',
        marginTop: 16,
        minHeight: 100,
    },
    mentionText: {
        color: '#0074FF',
    },
    suggestionsContainer: {
        position: 'absolute',
        top: '100%',
        left: 0,
        right: 0,
        zIndex: 9999,
        backgroundColor: colors.white,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.blue40,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 8,
        maxHeight: 220,
        paddingVertical: 4,
        marginTop: 4,
    },
    suggestionsList: {
        maxHeight: 200,
    },
    suggestionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: colors.grayAlpha10,
        backgroundColor: colors.white,
    },
    suggestionText: {
        fontSize: 15,
        color: colors.grayAlpha100,
        marginLeft: 8,
    },
})
