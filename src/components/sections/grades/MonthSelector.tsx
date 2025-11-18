import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import React from 'react';
import { colors } from '../../../constants/colors';
import { Icons } from '../../../constants/Icons';

const MonthSelector = ({ value, onChange }) => {
    // value: Date object for the current month
    // onChange: function to set new Date

    // Function to format the date as "2025年2月"
    const formatDate = (date) => {
        const year = date.getFullYear();
        const month = date.getMonth() + 1; // Months are 0-based
        return `${year}年${month}月`;
    };

    // Function to handle the back button press
    const handleBack = () => {
        const newDate = new Date(value);
        newDate.setMonth(value.getMonth() - 1); // Go to the previous month
        onChange(newDate);
    };

    // Function to handle the forward button press
    const handleForward = () => {
        const newDate = new Date(value);
        newDate.setMonth(value.getMonth() + 1); // Go to the next month
        onChange(newDate);
    };

    // Check if the current date is in the current month
    const isCurrentMonth = () => {
        const today = new Date();
        return (
            value.getFullYear() === today.getFullYear() &&
            value.getMonth() === today.getMonth()
        );
    };

    return (
        <View style={styles.container}>
            {/* Back Button */}
            <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleBack}
                style={styles.button}
            >
                <Icons.Blueback />
            </TouchableOpacity>

            {/* Display formatted date */}
            <Text style={styles.date}>{formatDate(value)}</Text>

            {/* Forward Button */}
            <TouchableOpacity
                activeOpacity={isCurrentMonth() ? 1 : 0.7}
                onPress={handleForward}
                style={[styles.button, styles.rotate, isCurrentMonth() && styles.disabledButton]}
                disabled={isCurrentMonth()}
            >
                <Icons.Blueback />
            </TouchableOpacity>
        </View>
    );
};

export default MonthSelector;

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
    },
    button: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: colors.blue5,
        justifyContent: 'center',
        alignItems: 'center',
    },
    rotate: {
        transform: [{ rotate: '180deg' }],
    },
    date: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.gray100,
    },
    disabledButton: {
        opacity: 0.5,
    },
});