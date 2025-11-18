import { TouchableOpacity, StyleSheet } from 'react-native'
import React from 'react'
import { Icons } from '../../constants/Icons'
import { colors } from '../../constants/colors'

interface BackButtonProps {
    onPress?: () => void
    style?: object
}

const BackButton = ({ onPress, style }: BackButtonProps) => {
    return (
        <TouchableOpacity
            activeOpacity={0.7}
            onPress={onPress}
            style={[styles.backButton, style]}
        >
            <Icons.Back />
        </TouchableOpacity>

    )
}

export const DarkBackButton = ({ onPress }: BackButtonProps) => {
    return (
        <TouchableOpacity
            activeOpacity={0.7}
            onPress={onPress}
            style={styles.darkBackButton}
        >
            <Icons.Whiteback />
        </TouchableOpacity>

    )
}


export default BackButton

const styles = StyleSheet.create({
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 12,
        padding: 10,
        backgroundColor: colors.grayAlpha5,
        alignItems: 'center',
        justifyContent: 'center',
    },
    darkBackButton: {
        width: 40,
        height: 40,
        borderRadius: 12,
        padding: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
})