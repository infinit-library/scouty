import { View, Text, StyleSheet } from 'react-native'
import React from 'react'
import { colors } from '../../../constants/colors';

const EditableDate = () => {
    return (
        <View style={styles.container}>
            <View style={styles.pillContainer}>
                <Text style={styles.pillText}>
                依頼表提出・勤怠記録をお忘れなく。
                </Text>

            </View>
        </View>
    )
}

export default EditableDate;

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 24,
    },
    pillContainer: {
        backgroundColor: colors.blue5,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 16,
        marginTop: 16,
    },
    pillText: {
        fontSize: 12,
        color: colors.primary,
        fontWeight: '500',
    },
})