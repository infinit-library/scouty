import { View, Text, StyleSheet, FlatList, ActivityIndicator, Alert, TouchableOpacity } from 'react-native'
import React from 'react'
import MemoCard from './MemoCard';
import { colors } from '../../../constants/colors';
import { SwipeListView } from 'react-native-swipe-list-view'; // Import SwipeListView
import { Icons } from '../../../constants/Icons';
import { DeleteMemoApi } from '../../../api/MemoApi';
import { deleteLocalMemo } from '../../../utils/localStorage';


interface Memo {
    id: string; // Unique identifier for the memo
    title: string; // Title of the memo
    createdAt: string; // ISO date string for when the memo was created
    bookmark: boolean; // Whether the memo is bookmarked
}


interface MemoWrapperProps {
    data: Memo[];
    setData: React.Dispatch<React.SetStateAction<Memo[]>>;
    loading: boolean;
    login?: boolean;
}

const MemoWrapper = ({ data, loading, setData, login }: MemoWrapperProps) => {

    const handleDeleteItem = async (itemId: string, rowMap: any) => {
        // Optional: Ask for confirmation before deleting
        Alert.alert(
            "Delete Memo",
            "Are you sure you want to delete this memo?",
            [
                {
                    text: "Cancel",
                    style: "cancel",
                    onPress: () => {
                        // Close the row if the user cancels
                        if (rowMap && rowMap[itemId]) {
                            rowMap[itemId].closeRow();
                        }
                    }
                },
                {
                    text: "Delete",
                    style: "destructive", // Red color for delete on iOS
                    onPress: async () => {
                        // Close the row before attempting deletion
                        if (rowMap && rowMap[itemId]) {
                            rowMap[itemId].closeRow();
                        }

                        try {
                            if (login) {
                                // Use localStorage for demo mode
                                await deleteLocalMemo(itemId);
                                const newData = data.filter(item => item.id !== itemId);
                                setData(newData);
                            } else {
                                // Use API for normal mode
                                await DeleteMemoApi(itemId);
                                const newData = data.filter(item => item.id !== itemId);
                                setData(newData);
                            }
                        } catch (error) {
                            console.error('Failed to delete memo:', error);
                            // Handle error: Maybe show a message, or revert the optimistic update
                            Alert.alert("Error", "Failed to delete memo. Please try again.");
                            // If you need to revert, you'd store the original list before updating state
                        }
                    }
                }
            ],
            { cancelable: true }
        );
    };

    const renderHiddenItem = ({ item, rowMap }) => (
        // rowBack serves as the area visible behind the swiped item
        <View style={styles.rowBack}>
            {/* This is the circular delete button */}
            <TouchableOpacity
                style={styles.deleteButton} // Use the new deleteButton style
                onPress={() => handleDeleteItem(item.id, rowMap)}
            >
                <Icons.WhiteBin />
            </TouchableOpacity>
        </View>
    );

    const renderItem = ({ item }) => (
        <MemoCard data={item} login={login} />
    );

    return (
        <View style={styles.container}>
            {
                !loading && data.length > 0 &&
                <SwipeListView
                    data={data}
                    renderItem={renderItem} // Render the MemoCard for the foreground
                    renderHiddenItem={renderHiddenItem}
                    keyExtractor={(item) => item.id}
                    rightOpenValue={-80}
                    disableRightSwipe={true}
                    useFlatList={true}
                />
            }
            {loading ? (
                <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 50 }} />
            ) : data.length === 0 && !loading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 50 }}>
                    <Text style={{ color: colors.grayAlpha60, fontSize: 16 }}>メモがありません</Text>
                </View>
            ) : null}
        </View>
    )
}

export default MemoWrapper;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        marginTop: 12,
        backgroundColor: 'transparent',
    },
    rowBack: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
        marginVertical: 8,
        marginHorizontal: 24,
        borderRadius: 24,
        backgroundColor: 'transparent',
        overflow: 'hidden',
        paddingRight: 14,
    },
    deleteButton: {
        width: 45,
        height: 45,
        borderRadius: 1000,
        backgroundColor: colors.red80,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
