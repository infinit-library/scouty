import { View, StyleSheet, Text } from 'react-native'
import React from 'react'
import { colors } from '../../../constants/colors';

interface ProfileDataProps {
    displayName: string;
    phoneNumber: string;
    birthDate: string;
}

function formatJapaneseDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString; // fallback if not a valid date
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

const ProfileData: React.FC<ProfileDataProps> = ({
    displayName = 'ユーザー',
    phoneNumber = '08000000000',
    birthDate = '1990年12月31日'
}) => {
    return (
        <View style={styles.shadowContainer}>
            {/* Background Shadows */}
            <View style={[styles.shadow, styles.shadow1]} />
            <View style={[styles.shadow, styles.shadow2]} />
        </View>
    )
}

export default ProfileData

const styles = StyleSheet.create({
    shadowContainer: {
        position: 'relative',
        marginBottom: 16,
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
        flexDirection: 'column',
        backgroundColor: '#fff',
        paddingHorizontal: 24,
        paddingVertical: 16,
        borderRadius: 24,
        rowGap: 16,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
    },
    column: {
        width: '50%',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'flex-start',
        rowGap: 4,
    },
    fullColumn: {
        width: '100%',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'flex-start',
        rowGap: 4,
    },
    headingText: {
        fontSize: 12,
        fontWeight: '400',
        color: colors.grayAlpha40,
    },
    valueText: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.gray100,
    },

})
