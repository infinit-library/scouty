import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import React from 'react'
import { Icons } from '../../../constants/Icons'
import { colors } from '../../../constants/colors'
import { useNavigation } from '@react-navigation/native'

const StoreCard = () => {
    const navigation = useNavigation();

    return (
        <TouchableOpacity style={styles.storeContainer} activeOpacity={0.8}
            onPress={() => navigation.navigate('storeOwnerSignup')}>

            <View style={[styles.shadow, styles.shadow1]} />
            <View style={[styles.shadow, styles.shadow2]} />
            {/* Replace with <Image source={...}/> or SVG */}
            <Icons.Home />
            <Text style={styles.text}>店舗の方はこちら</Text>
            <Icons.Chevron />
        </TouchableOpacity>
    )
}

export default StoreCard

const styles = StyleSheet.create({
    storeContainer: {
        backgroundColor: '#fff',
        borderRadius: 16,
        marginBottom: 16,
        flexDirection: 'row',
        height: 64,
        paddingHorizontal: 24,
        alignItems: 'center',
        elevation: 3,
    },
    text: {
        flex: 1,
        fontSize: 14,
        fontWeight: '700',
        marginLeft: 16,
        color: colors.grayAlpha100,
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
});