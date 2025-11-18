import { View, Text, StyleSheet } from 'react-native'
import React from 'react'
import { colors } from '../../constants/colors'
import BackButton, { DarkBackButton } from '../buttons/BackButton'
import PrimaryButton from '../buttons/primaryButton'


interface Props {
    backPress?: () => void;
    primaryPress: () => void;
    isScrolledToBottom: boolean;
    style?: object;
    text: string;
    isBackButton?: boolean;
    isDarkMode?: boolean;
}

const BottomButtons = ({ backPress, primaryPress, isDarkMode = false, isScrolledToBottom, style, text = '申請する', isBackButton = true }: Props) => {

    return (
        <View style={[styles.buttons, style && style]}>

            <View style={[styles.shadow, styles.shadow1]} />
            <View style={[styles.shadow, styles.shadow2]} />

            {
                isBackButton ?
                    isDarkMode ?
                        <DarkBackButton onPress={backPress} />
                        :
                        <BackButton onPress={backPress} />
                    :
                    null
            }

            <View style={{ width: isBackButton ? 104 : '100%', }}>
                <PrimaryButton
                    text={text}
                    onPress={primaryPress}
                    icon={false}
                    iconSource={null}
                    iconSourceRight={null}
                    disabled={false}
                />
            </View>
        </View>
    )
}

export default BottomButtons

const styles = StyleSheet.create({
    buttons: {
        width: "100%",
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingVertical: 16,
        alignItems: 'center',
        flexDirection: 'row',
        borderTopWidth: 1,
        borderTopColor: colors.grayAlpha10,
        backgroundColor: colors.white,
    },

    shadow: {
        ...StyleSheet.absoluteFillObject, // Makes the shadow cover the card,
    },
    shadow1: {
        shadowColor: 'rgba(0, 0, 0, 0.05)',
        shadowOpacity: 0.5,
        shadowOffset: { width: 0, height: -20 },
        shadowRadius: 6,
        elevation: -2, // For Android shadow
    },
    shadow2: {
        shadowColor: 'rgba(0, 0, 0, 0.1)',
        shadowOpacity: 0.5,
        shadowOffset: { width: 0, height: -20 },
        shadowRadius: 15,
        elevation: -3, // For Android shadow
    },
});
