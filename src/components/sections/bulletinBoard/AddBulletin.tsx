import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native'
import React from 'react'
import { Icons } from '../../../constants/Icons';
import { colors } from '../../../constants/colors';
import { FULL_HEIGHT, FULL_WIDTH } from '../../../constants/gap';
import { useNavigation } from '@react-navigation/native';


interface Props {
    onPress?: () => void;
    top?: number;
}

const AddBulletin = ({ onPress, top = 148 }: Props) => {

    const styles = StyleSheet.create({
        container: {
            width: 56,
            height: 56,
            borderRadius: 100,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: colors.primary,
        },
        shadowContainer: {
            position: 'absolute',
            top: Platform.OS === 'ios' ? FULL_HEIGHT - top : FULL_HEIGHT - 160,
            left: FULL_WIDTH - 90,
            marginVertical: 8,
            marginHorizontal: 24,
        },
        shadow: {
            ...StyleSheet.absoluteFillObject, // Makes the shadow cover the card
            borderRadius: 24,
        },
        shadow1: {
            shadowColor: 'rgba(0, 0, 0, 0.04)',
            backgroundColor: '#fff',
            shadowOpacity: 1,
            shadowOffset: { width: 0, height: 12 },
            shadowRadius: 10,
            elevation: 3, // For Android shadow
        },
        shadow2: {
            shadowColor: 'rgba(0, 0, 0, 0.1)',
            backgroundColor: '#fff',
            shadowOpacity: 1,
            shadowOffset: { width: 0, height: -5 },
            shadowRadius: 25,
            elevation: 3, // For Android shadow
        },
    })

    return (
        <TouchableOpacity
            style={styles.shadowContainer}
            activeOpacity={1}
            onPress={onPress}>
            {/* Background Shadows */}
            <View style={[styles.shadow, styles.shadow1]} />
            <View style={[styles.shadow, styles.shadow2]} />
            <View style={styles.container}>
                <Icons.Add />
            </View >
        </TouchableOpacity>
    )
}

export default AddBulletin;


