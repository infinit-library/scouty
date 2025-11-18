import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { colors } from '../../../constants/colors';
import { useNavigation } from '@react-navigation/native';

// Sample data for the table rows
const tableData = [
    { id: '1', date: '2025年5月14日', window: '窓口名', store: '店舗名' },
    { id: '2', date: '2025年5月14日', window: '窓口名', store: '店舗名' },
    // You can add many more rows if needed
];

const SimpleTable = ({ data }: { data: any }) => {
    const navigation = useNavigation();
    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        return `${year}年${month}月${day}日`;
    };

    return (
        <ScrollView style={styles.container}>
            {/* Table Header */}
            <View style={styles.headerRow}>
                <View style={styles.headerCell}>
                    <Text style={styles.headerText}>入店日</Text>
                </View>
                <View style={styles.headerCell}>
                    <Text style={styles.headerText}>紹介窓口</Text>
                </View>
                <View style={styles.headerCell}>
                    <Text style={styles.headerText}>店舗名</Text>
                </View>
            </View>

            {/* Table Data Rows */}
            {data.map((item: any, index: number) => (
                <TouchableOpacity
                    key={item._id}
                    onPress={() => {
                        navigation.navigate('EditAttendance');
                    }}
                    activeOpacity={0.7}
                    style={[
                        styles.dataRow,
                        index % 2 === 0 ? styles.evenRow : styles.oddRow, // Apply alternating background color
                    ]}
                >
                    <View style={styles.dataCell}>
                        <Text style={styles.dataText}>{formatDate(item.createdAt)}</Text>
                    </View>
                    <View style={styles.dataCell}>
                        <Text style={styles.dataText}>{item.introduction}</Text>
                    </View>
                    <View style={styles.dataCell}>
                        <Text style={styles.dataText}>{item.storeId?.storeName}</Text>
                    </View>
                </TouchableOpacity>
            ))}
            {Array.from({ length: 5 }).map((_, index) => (
                <View
                    key={`empty-${index}`}
                    style={[
                        styles.dataRow,
                        (tableData.length + index) % 2 === 0 ? styles.evenRow : styles.oddRow,
                        styles.emptyRow,
                    ]}
                >
                    <View style={styles.dataCell}><Text></Text></View>
                    <View style={styles.dataCell}><Text></Text></View>
                    <View style={styles.dataCell}><Text></Text></View>
                </View>
            ))}

        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff', // Overall background
    },
    headerRow: {
        flexDirection: 'row',
        borderTopWidth: 1,
        borderColor: '#E0E0E0',
        paddingVertical: 12,
        marginTop: 16,
    },
    headerCell: {
        flex: 1,
        paddingHorizontal: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerText: {
        fontWeight: '700',
        fontSize: 12,
        color: colors.grayAlpha100,
    },
    dataRow: {
        flexDirection: 'row',
        paddingVertical: 12,
    },
    evenRow: {
        backgroundColor: colors.blue5,
    },
    oddRow: {
        backgroundColor: colors.white,
    },
    emptyRow: {
        minHeight: 40,
    },
    dataCell: {
        flex: 1,
        paddingHorizontal: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    dataText: {
        fontSize: 12,
        color: colors.gray100,
        fontWeight: '400',
    },
});

export default SimpleTable;