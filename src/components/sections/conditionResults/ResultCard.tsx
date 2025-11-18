import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native'
import React, { useState } from 'react'
import { colors } from '../../../constants/colors'
import { Icons } from '../../../constants/Icons'
import { useNavigation } from '@react-navigation/native'
import { LikeBulletinApi } from '../../../api/BulletinApi'


export const formatDateTime = (dateString, timeString) => {
    const date = new Date(dateString);
    const [hours, minutes] = timeString.split(':'); // Extract hours and minutes from time string

    // Set the extracted time to the date object
    date.setHours(parseInt(hours, 10), parseInt(minutes, 10));

    // Format the date and time in Japan Standard Time (JST)
    return date.toLocaleString('ja-JP', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false, // Use 24-hour format
        timeZone: 'Asia/Tokyo', // Explicitly set to Japan Standard Time
    });
};

export const formatDateTimeSingle = (dateTimeString) => {
    const date = new Date(dateTimeString);

    // Format the date and time in Japan Standard Time (JST)
    return date.toLocaleString('ja-JP', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false, // Use 24-hour format
        timeZone: 'Asia/Tokyo', // Explicitly set to Japan Standard Time
    });
};

const ResultCard = ({ data }) => {
    const navigation = useNavigation();
    return (
        <TouchableOpacity style={styles.shadowContainer} activeOpacity={0.9}
            onPress={() => navigation.navigate('StoreDetails', { storeId: data?._id })} >
            {/* Background Shadows */}
            <View style={[styles.shadow, styles.shadow1]} />
            <View style={[styles.shadow, styles.shadow2]} />

            {/* Card Content */}
            <View style={styles.card}>
                {/* Left Section: Profile Image */}
                <Image source={{ uri: data?.image }} style={styles.profileImage} />

                {/* Right Section: Content */}
                <View style={styles.content}>
                    {/* Title & Description */}
                    <Text style={styles.title} numberOfLines={1}>{data?.name}</Text>
                    <View style={styles.label}>
                        <Text style={styles.labelText}>
                            {data?.industryName}
                        </Text>
                    </View>
                </View>
            </View>
        </TouchableOpacity >
    )
}

export default ResultCard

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
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 24,
    },
    profileImage: {
        width: 52,
        height: 52,
        borderRadius: 16,
        marginRight: 12,
    },
    content: {
        flex: 1,
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'flex-start',
        rowGap: 8,
    },
    title: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.grayAlpha100,
        marginTop: 4,
    },
    label: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 100,
        backgroundColor: colors.blue5,
    },
    labelText: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.primary,
    },
});