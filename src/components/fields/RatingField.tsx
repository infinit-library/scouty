import { View, Text, StyleSheet, TextInput } from 'react-native'
import React from 'react'
import { colors } from '../../constants/colors'

interface TextFieldProps {
    placeholder: string;
    onChange: (text: string) => void;
    width: string | number;
    bgColor?: string;
    textColor?: string;
    value?: string;
}

const RatingField = ({ placeholder, onChange, width, bgColor, textColor, value }: TextFieldProps) => {

    const styles = StyleSheet.create({
        input: {
            fontSize: 16,
            backgroundColor: bgColor || colors.background,
            color: textColor || colors.grayAlpha100,
            borderRadius: 12,
            paddingHorizontal: 16,
            paddingVertical: 14,
            width: width,
        },
    });

    return (
        <View>
            <TextInput
                style={styles.input}
                placeholder={placeholder}
                placeholderTextColor={textColor || colors.grayAlpha100}
                autoCorrect={false}
                value={value}
                keyboardType="numeric" // Numeric keyboard for rating input
                returnKeyType="done"
                onChangeText={onChange}
                underlineColorAndroid="transparent" // Remove underline on Android
                maxLength={3} // Limit input length
                textAlignVertical="top" // Align text to the top
                textContentType="none" // No specific content type
            />
        </View>
    )
}

export default RatingField;

