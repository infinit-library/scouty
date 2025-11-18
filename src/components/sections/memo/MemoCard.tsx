import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import React from 'react'
import { useNavigation } from '@react-navigation/native';
import { colors } from '../../../constants/colors';
import { Icons } from '../../../constants/Icons';
import { formatJapaneseDate } from '../../../utils/dateUtils';
import { BookmarkMemoApi } from '../../../api/MemoApi';
import { toggleLocalMemoBookmark } from '../../../utils/localStorage';

interface MemoCardProps {
    data: {
        id: string;
        title: string;
        createdAt: string;
        bookmark: boolean;
    };
    login?: boolean;
}

const MemoCard = ({ data, login }: MemoCardProps) => {
    const [bookmarked, setBookmarked] = React.useState(data.bookmark);
    const navigation = useNavigation<any>();

    const handleBookmark = async () => {
        try {
            if (login) {
                // Use localStorage for demo mode
                await toggleLocalMemoBookmark(data.id);
                setBookmarked(!bookmarked);
            } else {
                // Use API for normal mode
                await BookmarkMemoApi(data.id);
                setBookmarked(!bookmarked);
            }
        } catch (error) {
            console.error('Error toggling bookmark:', error);
        }
    };

    return (
        <TouchableOpacity style={styles.shadowContainer} activeOpacity={1}
            onPress={() => navigation.navigate('AddMemo', { data, login })}>
            {/* Background Shadows */}
            <View style={[styles.shadow, styles.shadow1]} />
            <View style={[styles.shadow, styles.shadow2]} />
            <View style={styles.card}>
                <View>
                    <Text style={styles.hading}>{data.title}</Text>
                    <Text style={styles.date}>{formatJapaneseDate(new Date(data.createdAt), 'full')}</Text>
                </View>
                {
                    bookmarked ?
                        <TouchableOpacity
                            activeOpacity={0.9}
                            onPress={handleBookmark}
                        >
                            <Icons.BookmarkActive />
                        </TouchableOpacity>
                        :
                        <TouchableOpacity
                            activeOpacity={0.9}
                            onPress={handleBookmark}
                        >
                            <Icons.BookmarkGray />
                        </TouchableOpacity>}
            </View>
        </TouchableOpacity>
    )
}

export default MemoCard;

const styles = StyleSheet.create({
    shadowContainer: {
        position: 'relative',
        marginVertical: 8,
        marginHorizontal: 24,
    },
    shadow: {
        ...StyleSheet.absoluteFillObject, // Makes the shadow cover the card
        borderRadius: 24,
    },
    shadow1: {
        shadowColor: 'rgba(0, 0, 0, 0.08)',
        backgroundColor: '#fff',
        shadowOpacity: 1,
        shadowOffset: { width: 0, height: 0 },
        shadowRadius: 10,
        elevation: 5, // For Android shadow
    },
    shadow2: {
        shadowColor: 'rgba(0, 116, 255, 0.05)',
        backgroundColor: '#fff',
        shadowOpacity: 1,
        shadowOffset: { width: 0, height: 0 },
        shadowRadius: 25,
        elevation: 5, // For Android shadow
    },
    card: {
        flex: 1,
        position: 'relative',
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: '#fff',
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderRadius: 24,
    },
    hading: {
        fontSize: 14,
        fontWeight: '700',
        marginBottom: 4,
        color: colors.grayAlpha100,
    },
    date: {
        fontSize: 12,
        fontWeight: '400',
        color: colors.grayAlpha60,
    },
})