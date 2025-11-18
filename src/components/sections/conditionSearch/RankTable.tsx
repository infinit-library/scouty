import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../../constants/colors';

const RankTable = () => {
    const tableData = [
        { rank: 1, spec: '80以下' },
        { rank: 2, spec: '80〜90' },
        { rank: 3, spec: 'xx〜xx' },
        { rank: 4, spec: 'xx〜xx' },
        { rank: 5, spec: 'xx〜xx' },
    ];

    return (
        <View style={styles.container}>
            <View style={styles.headerRow}>
                <Text style={styles.headerText}>ランク</Text>
                <Text style={styles.headerText}>スペック</Text>
            </View>
            {tableData.map((item, index) => (
                <View
                    key={index}
                    style={[
                        styles.dataRow,
                        index === tableData.length - 1 && styles.lastRow, // Style for the last row
                        index % 2 === 0 ? styles.evenRow : styles.oddRow, // Alternate background color
                    ]}
                >
                    <Text style={styles.dataText}>{item.rank}</Text>
                    <Text style={styles.dataText}>{item.spec}</Text>
                </View>
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        borderRadius: 12, // Rounded corners for the container
        overflow: 'hidden', // To clip content within rounded borders
        borderWidth: 1,
        borderColor: colors.blue5, // Border color
    },
    headerRow: {
        flexDirection: 'row',
        backgroundColor: colors.blue5,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: colors.blue5,
    },
    headerText: {
        flex: 1,
        fontWeight: 'bold',
        fontSize: 16,
        color: '#333', // Darker text for header
        textAlign: 'left', // Adjust text alignment as needed
    },
    dataRow: {
        flexDirection: 'row',
        paddingVertical: 15,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderBottomColor: colors.blue5,
    },
    lastRow: {
        borderBottomWidth: 0, // No border for the last row
    },
    evenRow: {
        backgroundColor: colors.white, // White for odd rows
    },
    oddRow: {
        backgroundColor: 'rgba(237, 243, 250, 0.5)', // Light gray for even rows
    },
    dataText: {
        flex: 1,
        fontSize: 12,
        color: colors.grayAlpha100, // Text color
        fontWeight: '400', // Normal weight for data text
        textAlign: 'left', // Adjust text alignment as needed
    },
});

export default RankTable;