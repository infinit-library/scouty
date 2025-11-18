import { View, Text, StyleSheet, TextInput } from 'react-native'
import React, { forwardRef } from 'react'
import { colors } from '../../constants/colors'

interface TextFieldProps {
    placeholder: string;
    onChange: (text: string) => void;
    width: string | number;
    value?: string; // Optional value prop for HashField
    onFocus?: () => void;
    onBlur?: () => void;
}

const TextField = forwardRef<TextInput, TextFieldProps>(({ placeholder, onChange, width, value, onFocus, onBlur }, ref) => {

    const styles = StyleSheet.create({
        input: {
            fontSize: 16,
            backgroundColor: colors.blue5,
            color: colors.grayAlpha100,
            borderRadius: 12,
            paddingHorizontal: 16,
            paddingVertical: 14,
            width: width,
        },
    });

    return (
        <View>
            <TextInput
                ref={ref}
                style={styles.input}
                placeholder={placeholder}
                placeholderTextColor={colors.blue40}
                autoCorrect={false}
                value={value} // Bind the value to the TextInput
                returnKeyType="done"
                onChangeText={onChange}
                onFocus={onFocus}
                onBlur={onBlur}
                underlineColorAndroid="transparent" // Remove underline on Android
                clearButtonMode="while-editing" // Show clear button while editing
                maxLength={50} // Limit input length
                keyboardType="default" // Default keyboard type
                textContentType="none" // No specific content type
            />
        </View>
    )
});

export default TextField;



export const HashField = ({ placeholder, onChange, width, onSubmit, value }: TextFieldProps) => {

    const styles = StyleSheet.create({
        input: {
            fontSize: 16,
            backgroundColor: colors.blue5,
            color: colors.grayAlpha100,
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
                placeholderTextColor={colors.blue40}
                autoCorrect={false}
                returnKeyType="done"
                value={value} // Bind the value to the TextInput
                onChangeText={onChange}
                onSubmitEditing={onSubmit} // Call onSubmit when the user submits the input
                underlineColorAndroid="transparent" // Remove underline on Android
                clearButtonMode="while-editing" // Show clear button while editing
                maxLength={50} // Limit input length
                keyboardType="default" // Default keyboard type
                textContentType="none" // No specific content type
                blurOnSubmit={false} // Keep the keyboard open after submitting
            />
        </View>
    )
}