import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native'
import React from 'react'
import { colors } from '../../../constants/colors'
import { useNavigation } from '@react-navigation/native'



const StoreBulletinCard = ({ data, storeId }: any) => {
    const navigation = useNavigation();
    return (
        <TouchableOpacity style={styles.shadowContainer} activeOpacity={0.9}
            onPress={() => navigation.navigate('StoreBulletinBoard', { storeid: storeId, id: data._id })}>
            {/* Background Shadows */}
            <View style={[styles.shadow, styles.shadow1]} />
            <View style={[styles.shadow, styles.shadow2]} />

            {/* Card Content */}
            <View style={styles.card}>
                {/* Left Section: Profile Image */}
                <Image source={{ uri: data?.presignedImageUrl }} style={styles.image} />

                {/* Right Section: Content */}
                <View style={styles.content}>
                    {/* Title & Description */}
                    <Text style={styles.title} numberOfLines={1}>{data.title}</Text>
                    <Text style={styles.labelText} numberOfLines={1}>{data?.description}</Text>

                    <View style={styles.addedByContainer}>
                        <Image source={{ uri: data.managerProfilePicture }}
                            style={styles.profileImage}
                        />
                        <Text style={styles.nameText}>
                          {data.managerDisplayName || 
                           `${data.managerFirstName || ''} ${data.managerLastName || ''}`.trim() || 
                           'ユーザー'}
                        </Text>
                    </View>
                </View>
            </View>
        </TouchableOpacity>
    )
}

export default StoreBulletinCard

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
    image: {
        width: 72,
        height: 72,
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
    addedByContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: 8,
    },
    profileImage: {
        width: 24,
        height: 24,
        borderRadius: 100,
    },
    nameText: {
        fontSize: 12,
        fontWeight: '400',
        color: colors.gray60,
    },
    labelText: {
        fontSize: 12,
        fontWeight: '400',
        color: colors.grayAlpha80,
    },
});