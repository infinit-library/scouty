import { View, Text, StyleSheet } from 'react-native'
import React from 'react'
import { colors } from '../../../constants/colors';
import { getTitleByValue } from '../../../screens/bulletin-board';


interface TagProps {
    text: string;
    type: 'notice' | 'important' | string;
}
const Tag = ({ text, type }: TagProps) => {

    return (
        //  add condition to change the background color and text of the tag based on the type

        <View style={[
            styles.label,
            {
                backgroundColor:
                    type === 'notice'
                        ? colors.blue5
                        : type === 'important'
                            ? colors.red10
                            : colors.green10,
            },
        ]}>
            <Text style={[
                styles.labelText,
                {
                    color:
                        type === 'notice'
                            ? colors.primary
                            : type === 'important'
                                ? colors.red80
                                : colors.green80,
                },
            ]}>
                {getTitleByValue(text)}
            </Text>
        </View>
    )
}

export default Tag;

const styles = StyleSheet.create({
    label: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 100,
    },
    labelText: {
        fontSize: 12,
        fontWeight: '700',
    },
})