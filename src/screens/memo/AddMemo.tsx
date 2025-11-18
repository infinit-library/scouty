import { View, Text, SafeAreaView, StyleSheet, TouchableOpacity, TextInput, Image, ScrollView, Alert } from 'react-native'
import React, { useEffect, useMemo, useState } from 'react'
import Header from '../../components/common/Header'
import { colors } from '../../constants/colors'
import { Icons } from '../../constants/Icons';
import { launchImageLibrary } from 'react-native-image-picker';
import { AddMemoApi, GetSingleMemoApi, UpdateMemoApi } from '../../api/MemoApi';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useNavigationState } from '@react-navigation/native';
import { getLocalMemo, saveLocalMemo, updateLocalMemo } from '../../utils/localStorage';


interface MemoContentItem {
    type: 'text' | 'image';
    content: string;
}

// Define the structure for a history snapshot
interface MemoSnapshot {
    heading: string;
    content: MemoContentItem[];
}


// Define the props for the RightElement
interface RightElementProps {
    onAttachImage: () => void;
    undo: () => void;
    redo: () => void;
    canUndo: boolean; // Prop to indicate if undo is possible
    canRedo: boolean; // Prop to indicate if redo is possible
}

// RightElement component with undo/redo buttons enabled/disabled state
const RightElement = ({ onAttachImage, undo, redo, canUndo, canRedo }: RightElementProps) => {
    return (
        <View style={styles.rightContainer}>
            <TouchableOpacity
                style={[styles.iconContainer, !canUndo && styles.disabledIcon]} // Apply disabled style
                onPress={undo}
                activeOpacity={canUndo ? 0.7 : 1} // Change active opacity when disabled
                disabled={!canUndo} // Disable the button
            >
                {/* Optional: change icon color based on state */}
                <Icons.Undo color={canUndo ? colors.primary : colors.grayAlpha60} />
            </TouchableOpacity>
            <TouchableOpacity
                style={[styles.iconContainer, !canRedo && styles.disabledIcon]} // Apply disabled style
                onPress={redo}
                activeOpacity={canRedo ? 0.7 : 1} // Change active opacity when disabled
                disabled={!canRedo} // Disable the button
            >
                {/* Optional: change icon color based on state */}
                <Icons.Redo color={canRedo ? colors.primary : colors.grayAlpha60} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onAttachImage} activeOpacity={0.7}>
                {/* Assumption: Attachment icon color doesn't change state */}
                <Icons.Attachment />
            </TouchableOpacity>
        </View>
    );
};


const AddMemo = () => {
    // State to manage the history of memo changes
    const [history, setHistory] = useState<MemoSnapshot[]>([]);
    // State to manage the current position in the history stack
    const [currentIndex, setCurrentIndex] = useState<number>(-1); // -1 indicates initial state before loading/creating

    const navigation = useNavigation();
    const route = useRoute();
    const { data, login } = route.params || {}; // `data` contains id for existing memo
    console.log('data:', data);
    console.log('loginasdas:', login);
    // --- Derived State ---
    // Use useMemo to efficiently get the current heading and content
    const currentSnapshot = useMemo(() => {
        console.log('useMemo called - History length:', history.length);
        console.log('Current index:', currentIndex);

        // If history is empty, return initial empty state
        if (history.length === 0) {
            console.log('History is empty, returning initial state');
            return { heading: '', content: [{ type: 'text', content: '' }] };
        }

        // Ensure currentIndex is within bounds
        const safeIndex = Math.max(0, Math.min(currentIndex, history.length - 1));

        // Get the current snapshot
        const snapshot = history[safeIndex];
        console.log('Returning snapshot at index', safeIndex, ':', snapshot);

        // If snapshot is invalid, return the last valid snapshot
        if (!snapshot || !snapshot.heading || !Array.isArray(snapshot.content)) {
            console.log('Invalid snapshot, returning last valid state');
            return history[history.length - 1] || { heading: '', content: [{ type: 'text', content: '' }] };
        }

        return snapshot;
    }, [history, currentIndex]);

    // Destructure the current heading and content from the derived snapshot
    const { heading, content } = currentSnapshot;
    // --- End Derived State ---


    // --- History Management ---
    // Function to add a new state snapshot to the history
    const saveSnapshot = (newHeading: string, newContent: MemoContentItem[]) => {
        console.log('saveSnapshot called with heading:', newHeading);
        console.log('Content length:', newContent.length);

        // Use functional updates to ensure we're working with the latest state
        setHistory(prevHistory => {
            console.log('Previous history length:', prevHistory.length);
            // Create a new array to avoid mutating the previous state
            const newHistory = [...prevHistory.slice(0, currentIndex + 1)];

            // Create the new snapshot with proper typing
            const newSnapshot = {
                heading: newHeading,
                content: newContent.map(item => ({
                    type: item.type === 'image' ? 'image' : 'text',
                    content: item.content
                }))
            };

            // Add the new state snapshot
            newHistory.push(newSnapshot);
            console.log('New history length:', newHistory.length);
            return newHistory;
        });

        // Use functional update for index as well
        setCurrentIndex(prevIndex => {
            const newIndex = prevIndex + 1;
            console.log('New index:', newIndex);
            return newIndex;
        });
    };

    // Function to navigate backward in history (undo)
    const handleUndo = () => {
        if (currentIndex > 0) {
            setCurrentIndex(prevIndex => prevIndex - 1);
        }
    };

    // Function to navigate forward in history (redo)
    const handleRedo = () => {
        if (currentIndex < history.length - 1) {
            setCurrentIndex(prevIndex => prevIndex + 1);
        }
    };
    // --- End History Management ---


    // --- Initial Data Fetching ---
    const fetchData = async (memoId: string) => {
        console.log('fetchData called with memoId:', memoId);
        console.log('login:', login);
        try {
            if (login) {
                // Use localStorage for demo mode
                console.log('Fetching memo from localStorage');
                const localMemo = await getLocalMemo(memoId);
                if (localMemo) {
                    const fetchedContent: MemoContentItem[] = localMemo.content.map(item => ({
                        type: item.type,
                        content: item.content
                    }));
                    setHistory([{ heading: localMemo.title, content: fetchedContent }]);
                    setCurrentIndex(0);
                } else {
                    throw new Error('Memo not found');
                }
            } else {
                // Use API for normal mode
                const res = await GetSingleMemoApi(memoId);
                const fetchedContent: MemoContentItem[] = res?.memo?.content.map(item => ({
                    type: item.type,
                    content: item.content
                })) || [];
                setHistory([{ heading: res?.memo?.title || '', content: fetchedContent }]);
                setCurrentIndex(0);
            }
        } catch (error) {
            console.error('Error fetching memo data:', error);
            setHistory([{ heading: '', content: [{ type: 'text', content: '' }] }]);
            setCurrentIndex(0);
        }
    };

    useFocusEffect(
        React.useCallback(() => {
            // If editing an existing memo, fetch data
            if (data?.id) {
                fetchData(data.id);
            } else {
                // If creating a new memo, initialize with empty state
                setHistory([{ heading: '', content: [{ type: 'text', content: '' }] }]);
                setCurrentIndex(0);
            }

            // Optional cleanup function if needed by useFocusEffect
            // return () => { console.log('Screen unfocused or data changed'); };
        }, [data?.id]) // Dependency on data.id ensures effect runs when navigating to a different memo
    );
    // --- End Initial Data Fetching ---


    // --- Change Handlers ---
    // Handle Heading Change
    const handleHeadingChange = (text: string) => {
        console.log('handleHeadingChange called with text:', text);
        console.log('Current history length:', history.length);
        console.log('Current index:', currentIndex);
        console.log('Current snapshot:', currentSnapshot);

        // Ensure we have valid content to save
        const currentContent = Array.isArray(currentSnapshot.content)
            ? currentSnapshot.content
            : [{ type: 'text', content: '' }];

        // Create a new snapshot with the updated heading and properly typed content
        const typedContent: MemoContentItem[] = currentContent.map(item => ({
            type: item.type === 'image' ? 'image' : 'text',
            content: item.content
        }));

        // Log the state before saving
        console.log('Saving snapshot with heading:', text);
        console.log('Content to save:', typedContent);

        saveSnapshot(text, typedContent);
    };

    // Handle Text Change within Content Array
    const handleContentTextChange = (text: string, index: number) => {
        console.log('handleContentTextChange called with text:', text, 'at index:', index);
        console.log('Current content:', currentSnapshot.content);

        // Create a new array with the updated content
        const updatedContent: MemoContentItem[] = currentSnapshot.content.map((item, i) => {
            if (i === index) {
                return {
                    type: item.type === 'image' ? 'image' : 'text',
                    content: text
                };
            }
            return {
                type: item.type === 'image' ? 'image' : 'text',
                content: item.content
            };
        });

        console.log('Updated content to save:', updatedContent);
        saveSnapshot(currentSnapshot.heading, updatedContent);
    };

    // Function to add an image
    const attachImage = async () => {
        launchImageLibrary({ mediaType: 'photo', quality: 1 }, (response) => {
            if (response.didCancel) return;
            if (response.errorMessage) {
                console.error('ImagePicker Error:', response.errorMessage);
                return;
            }

            if (response.assets && response.assets.length > 0) {
                const imageUri = response.assets[0].uri;
                let updatedContent = [...currentSnapshot.content]; // Get current content

                // Add the new image item
                updatedContent.push({ type: 'image', content: imageUri });

                // Ensure there is a text input after the image, unless it's already there
                if (updatedContent.length === 0 || updatedContent[updatedContent.length - 1].type !== 'text') {
                    updatedContent.push({ type: 'text', content: '' });
                } else {
                    // If the last item IS a text input, make sure it's not empty
                    // Or simply rely on the user to type in the last one.
                    // The logic `updatedContent[updatedContent.length - 1].type !== 'text'` seems sufficient
                }


                // Save the new state with the added image (and potential new text input)
                saveSnapshot(currentSnapshot.heading, updatedContent);
            }
        });
    };
    // --- End Change Handlers ---


    // --- Save/Update Logic ---
    const saveMemo = async () => {
        const hasContent = currentSnapshot.heading.trim() !== '' || currentSnapshot.content.some(item => item.content.trim() !== '');
        if (!hasContent) {
            console.warn('Memo is empty, not saving.');
            return;
        }

        try {
            if (login) {
                // Use localStorage for demo mode
                await saveLocalMemo({
                    title: currentSnapshot.heading,
                    content: currentSnapshot.content,
                    bookmark: false
                });
                console.log('Memo saved successfully to localStorage');
            } else {
                // Use API for normal mode
                await AddMemoApi({ title: currentSnapshot.heading, content: currentSnapshot.content });
                console.log('Memo saved successfully to API');
            }
        } catch (error) {
            console.error('Error saving memo:', error);
            Alert.alert("Error", "Failed to save memo.");
        }
    };

    const updateMemo = async () => {
        const hasContent = currentSnapshot.heading.trim() !== '' || currentSnapshot.content.some(item => item.content.trim() !== '');
        if (!hasContent && data?.id) {
            console.warn('Memo content is empty during update.');
        }

        try {
            if (login) {
                // Use localStorage for demo mode
                await updateLocalMemo(data.id, {
                    title: currentSnapshot.heading,
                    content: currentSnapshot.content
                });
                console.log('Memo updated successfully in localStorage');
            } else {
                // Use API for normal mode
                const res = await UpdateMemoApi(data.id, {
                    title: currentSnapshot.heading,
                    content: currentSnapshot.content
                });
                console.log('Memo updated successfully in API', res);
            }
        } catch (error) {
            console.error('Error updating memo:', error);
            Alert.alert("Error", "Failed to update memo.");
        }
    };

    // Add navigation state to track if we're handling a gesture
    const [isHandlingGesture, setIsHandlingGesture] = useState(false);

    // Add gesture handling
    useFocusEffect(
        React.useCallback(() => {
            const unsubscribe = navigation.addListener('beforeRemove', async (e) => {
                // Prevent default behavior
                e.preventDefault();

                // If we're already handling a gesture, don't show another alert
                if (isHandlingGesture) {
                    return;
                }

                setIsHandlingGesture(true);

                // Reuse the same logic from handleback
                const isNewMemo = !data?.id;
                const initialSnapshot = history.length > 0 ? history[0] : { heading: '', content: [{ type: 'text', content: '' }] };
                const filterEmptyTextNodes = (items) => items.filter(item => item.type !== 'text' || item.content.trim() !== '');
                const initialMeaningfulContent = filterEmptyTextNodes(initialSnapshot.content);
                const currentMeaningfulContent = filterEmptyTextNodes(currentSnapshot.content);
                const hasHeadingChanged = initialSnapshot.heading !== currentSnapshot.heading;
                const hasContentChanged = JSON.stringify(initialMeaningfulContent) !== JSON.stringify(currentMeaningfulContent);
                const hasMadeChanges = hasHeadingChanged || hasContentChanged;
                const hasHeading = currentSnapshot.heading.trim() !== '';
                const hasMeaningfulContentItems = currentMeaningfulContent.length > 0;
                const isCompleteEnoughToSave = hasHeading && hasMeaningfulContentItems;
                const isEffectivelyEmpty = currentSnapshot.heading.trim() === '' && currentMeaningfulContent.length === 0;

                if (!hasMadeChanges && isNewMemo) {
                    navigation.dispatch(e.data.action);
                } else if (isEffectivelyEmpty && data?.id && !hasMadeChanges) {
                    navigation.dispatch(e.data.action);
                } else if (isNewMemo && hasMadeChanges && !isCompleteEnoughToSave) {
                    Alert.alert(
                        "変更を破棄しますか？",
                        "このメモにはタイトルまたは内容のいずれかしか入力されていません。変更を破棄しますか？それともキャンセルしますか？",
                        [
                            {
                                text: "キャンセル",
                                style: "cancel",
                                onPress: () => {
                                    setIsHandlingGesture(false);
                                }
                            },
                            {
                                text: "変更を破棄",
                                style: "destructive",
                                onPress: () => {
                                    navigation.dispatch(e.data.action);
                                }
                            },
                        ],
                        { cancelable: true }
                    );
                } else if (isNewMemo && hasMadeChanges && isCompleteEnoughToSave) {
                    Alert.alert(
                        "メモを保存しますか？",
                        "このメモを保存しますか？",
                        [
                            {
                                text: "キャンセル",
                                style: "cancel",
                                onPress: () => {
                                    setIsHandlingGesture(false);
                                }
                            },
                            {
                                text: "変更を破棄",
                                style: "destructive",
                                onPress: () => {
                                    navigation.dispatch(e.data.action);
                                }
                            },
                            {
                                text: "保存",
                                onPress: async () => {
                                    try {
                                        await saveMemo();
                                        navigation.dispatch(e.data.action);
                                    } catch (error) {
                                        console.log("Save attempt failed during gesture (Scenario 3b).");
                                        setIsHandlingGesture(false);
                                    }
                                }
                            },
                        ],
                        { cancelable: true }
                    );
                } else if (data?.id && hasMadeChanges) {
                    try {
                        await updateMemo();
                        navigation.dispatch(e.data.action);
                    } catch (error) {
                        console.log("Update attempt failed during gesture (Scenario 4a).");
                        setIsHandlingGesture(false);
                    }
                } else if (data?.id && !hasMadeChanges) {
                    navigation.dispatch(e.data.action);
                }
            });

            return unsubscribe;
        }, [navigation, history, currentSnapshot, data?.id])
    );

    // Calculate if undo/redo are possible based on currentIndex and history length
    const canUndo = currentIndex > 0; // Can undo if not at the very firßst item (index 0)
    const canRedo = currentIndex < history.length - 1 && history.length > 1; // Can redo if not at the last item

    const handleback = async () => {
        navigation.goBack();
        // const isNewMemo = !data?.id;
        // const initialSnapshot = history.length > 0 ? history[0] : { heading: '', content: [{ type: 'text', content: '' }] };
        // const filterEmptyTextNodes = (items) => items.filter(item => item.type !== 'text' || item.content.trim() !== '');
        // const initialMeaningfulContent = filterEmptyTextNodes(initialSnapshot.content);
        // const currentMeaningfulContent = filterEmptyTextNodes(currentSnapshot.content);
        // const hasHeadingChanged = initialSnapshot.heading !== currentSnapshot.heading;
        // const hasContentChanged = JSON.stringify(initialMeaningfulContent) !== JSON.stringify(currentMeaningfulContent);
        // const hasMadeChanges = hasHeadingChanged || hasContentChanged;
        // const hasHeading = currentSnapshot.heading.trim() !== '';
        // const hasMeaningfulContentItems = currentMeaningfulContent.length > 0;
        // const isCompleteEnoughToSave = hasHeading && hasMeaningfulContentItems;
        // const isEffectivelyEmpty = currentSnapshot.heading.trim() === '' && currentMeaningfulContent.length === 0;

        // if (!hasMadeChanges && isNewMemo) {
        //     navigation.goBack();
        // } else if (isEffectivelyEmpty && data?.id && !hasMadeChanges) {
        //     navigation.goBack();
        // } else if (isNewMemo && hasMadeChanges && !isCompleteEnoughToSave) {
        //     Alert.alert(
        //         "変更を破棄しますか？",
        //         "このメモにはタイトルまたは内容のいずれかしか入力されていません。変更を破棄しますか？それともキャンセルしますか？",
        //         [
        //             { text: "キャンセル", style: "cancel", onPress: () => { /* Stay on screen */ } },
        //             { text: "変更を破棄", style: "destructive", onPress: () => { navigation.goBack(); } },
        //         ],
        //         { cancelable: true }
        //     );
        // } else if (isNewMemo && hasMadeChanges && isCompleteEnoughToSave) {
        //     Alert.alert(
        //         "メモを保存しますか？",
        //         "このメモを保存しますか？",
        //         [
        //             { text: "キャンセル", style: "cancel", onPress: () => { /* Stay on screen */ } },
        //             { text: "変更を破棄", style: "destructive", onPress: () => { navigation.goBack(); } },
        //             {
        //                 text: "保存",
        //                 onPress: async () => {
        //                     try {
        //                         await saveMemo();
        //                         navigation.goBack();
        //                     } catch (error) {
        //                         console.log("Save attempt failed during back press.");
        //                     }
        //                 }
        //             },
        //         ],
        //         { cancelable: true }
        //     );
        // } else if (data?.id && hasMadeChanges) {
        //     try {
        //         await updateMemo();
        //         navigation.goBack();
        //     } catch (error) {
        //         console.log("Update attempt failed during back press.");
        //     }
        // } else if (data?.id && !hasMadeChanges) {
        //     navigation.goBack();
        // }
    };

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <SafeAreaView style={styles.container}>
                {/* Header */}
                <Header
                    heading='メモ'
                    // Pass undo/redo/canUndo/canRedo props to the RightElement
                    rightElement={
                        <RightElement
                            onAttachImage={attachImage}
                            undo={handleUndo}
                            redo={handleRedo}
                            canUndo={canUndo}
                            canRedo={canRedo}
                        />
                    }
                    onBackPress={handleback}
                // Removed undo/redo props here as they are passed to rightElement
                />
                <View style={styles.line} />

                {/* Title Input */}
                <TextInput
                    placeholder='タイトル'
                    multiline={false}
                    numberOfLines={1}
                    style={styles.HeadingInput}
                    placeholderTextColor={colors.grayAlpha20}
                    selectionColor={colors.primary}
                    textAlignVertical='top'
                    textAlign='left'
                    autoCapitalize='none'
                    autoCorrect={false}
                    autoComplete='off'
                    maxLength={50}
                    onChangeText={handleHeadingChange} // Use history-aware handler
                    value={heading} // Bind to derived heading state
                />

                {/* Description (Content) */}
                <ScrollView style={styles.contentContainer}>
                    {/* Map through the derived content array */}
                    {content.map((item, index) => (
                        item.type === 'text' ? (
                            <TextInput
                                key={`${item.type}-${index}`} // Use a unique key including type/index
                                placeholder='本文を入力'
                                multiline
                                style={styles.descriptionInput}
                                placeholderTextColor={colors.grayAlpha20}
                                selectionColor={colors.primary}
                                value={item.content} // Bind to derived content state
                                onChangeText={(text) => handleContentTextChange(text, index)} // Use history-aware handler
                            />
                        ) : (
                            <View key={`${item.type}-${index}`} style={styles.imageContainer}>
                                {/* Add an option to remove the image? */}
                                <Image source={{ uri: item.content }} style={styles.image} resizeMode="contain" />
                            </View>
                        )
                    ))}
                    {/* Optional: Add an extra text input at the end if the last item isn't text */}
                    {/* This makes it easier to continue typing after images */}
                    {/* {content.length === 0 || content[content.length - 1]?.type !== 'text' ? (
                         <TextInput
                            key="extra-text-input"
                            placeholder='Continue typing...'
                            multiline
                            style={styles.descriptionInput}
                            placeholderTextColor={colors.grayAlpha20}
                            selectionColor={colors.primary}
                            value={''} // Empty value
                            onChangeText={(text) => {
                                if (text.length > 0) {
                                    // Create a new content array including this new text input
                                    const newContent = [...content, { type: 'text', content: text }];
                                    saveSnapshot(heading, newContent); // Save this new state
                                }
                                // If text is cleared, do nothing
                            }}
                         />
                     ) : null} */}
                </ScrollView>
            </SafeAreaView>
        </GestureHandlerRootView>
    );
};

export default AddMemo

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: colors.background,
    },
    rightContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        columnGap: 24,
    },
    iconContainer: {
        width: 24,
        height: 24,
        borderRadius: 100,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.primary,
    },
    HeadingInput: {
        fontSize: 24,
        fontWeight: '700',
        marginTop: 16,
        paddingHorizontal: 24,
    },
    descriptionInput: {
        flex: 1,
        fontSize: 14,
        fontWeight: '400',
        marginTop: 16,
        paddingHorizontal: 24,

    },
    line: {
        borderBottomWidth: 1,
        borderBottomColor: colors.grayAlpha10,
        marginBottom: 16,
    },
    contentContainer: {
        flex: 1,
        paddingHorizontal: 2,
    },
    imageContainer: {
        marginTop: 16,
        borderRadius: 8,
        overflow: 'hidden',
    },
    image: {
        width: '100%',
        height: 200,
        borderRadius: 8,
    },

})
