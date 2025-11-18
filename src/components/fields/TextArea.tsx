import { View, Text, StyleSheet, TextInput } from 'react-native'
import React from 'react'
import { colors } from '../../constants/colors'

interface TextFieldProps {
    placeholder: string;
    onChange: (text: string) => void;
    width: string | number;
    value?: string;
}

const TextArea = ({ placeholder, onChange, width, value }: TextFieldProps) => {

    const styles = StyleSheet.create({
        input: {
            fontSize: 16,
            backgroundColor: colors.blue5,
            color: colors.grayAlpha100,
            borderRadius: 12,
            paddingHorizontal: 16,
            paddingVertical: 14,
            width: width,
            height: 100, // Set a fixed height for the TextInput
        },
    });

    return (
        <View>
            <TextInput
                style={styles.input}
                placeholder={placeholder}
                placeholderTextColor={colors.blue40}
                autoCorrect={false}
                value={value}
                multiline={true} // Enable multiline
                numberOfLines={10} // Number of lines to show
                maxLength={100} // Set a maximum length for the input
                returnKeyType="next" // Change to "next" for multiline
                blurOnSubmit={false} // Blur the input on submit
                onChangeText={onChange}
            />
        </View>
    )
}

export default TextArea;