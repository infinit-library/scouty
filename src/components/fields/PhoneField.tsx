import { View, Text, StyleSheet, TextInput } from 'react-native'
import React from 'react'
import { colors } from '../../constants/colors'

interface TextFieldProps {
    placeholder: string;
    onChange: (text: string) => void;
    width: string | number;
    bgColor?: string;
    textColor?: string;
    placeholderTextColor?: string;
}

const PhoneField = ({ placeholder, onChange, width, bgColor, textColor, placeholderTextColor }: TextFieldProps) => {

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
                placeholderTextColor={placeholderTextColor || colors.grayAlpha100}
                autoCorrect={false}
                returnKeyType="done"
                onChangeText={onChange}
                underlineColorAndroid="transparent" // Remove underline on Android
                clearButtonMode="while-editing" // Show clear button while editing
                maxLength={50} // Limit input length
                keyboardType="phone-pad" // Phone keyboard type
                textAlignVertical="top" // Align text to the top
                textContentType="none" // No specific content type
            />
        </View>
    )
}

export default PhoneField;

