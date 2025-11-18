import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { colors } from '../../../constants/colors';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type RootStackParamList = {
    EditAttendance: {
        attendance: any;
    };
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Sample data for the table rows

const getJapaneseDay = (date: Date) => {
    const days = ['日', '月', '火', '水', '木', '金', '土'];
    return days[date.getDay()];
};

const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const lastDay = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: lastDay }, (_, i) => new Date(year, month, i + 1));
};

const Attendance = ({
    allAttendance,
    selectedDate,
    onRefresh
}: {
    allAttendance: any[],
    selectedDate: Date,
    onRefresh?: () => void
}) => {
    const navigation = useNavigation<NavigationProp>();
    const [attendanceData, setAttendanceData] = React.useState(allAttendance);

    useFocusEffect(
        React.useCallback(() => {
            if (onRefresh) {
                onRefresh();
            }
            setAttendanceData(allAttendance);
        }, [allAttendance, onRefresh])
    );

    const handleEditPress = (rowData: any) => {
        navigation.navigate('EditAttendance', { attendance: rowData });
    };

    // Create a map for quick lookup by date string (e.g., '2024-06-01')
    const attendanceMap = React.useMemo(() => {
        const map: Record<string, any> = {};
        attendanceData.forEach(item => {
            // Convert timestamp to YYYY-MM-DD
            const d = new Date(item.date);
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            const dateKey = `${yyyy}-${mm}-${dd}`;
            map[dateKey] = item;
        });
        return map;
    }, [attendanceData]);

    const daysInMonth = getDaysInMonth(selectedDate);

    return (
        <ScrollView style={styles.container}>
            {/* Table Header */}
            <View style={styles.headerRow}>
                <View style={styles.headerCell}>
                    <Text style={styles.headerText}>日付</Text>
                </View>
                <View style={styles.headerCell}>
                    <Text style={styles.headerText}>出勤</Text>
                </View>
                <View style={styles.headerCell}>
                    <Text style={styles.headerText}>退勤</Text>
                </View>
                <View style={styles.headerCell}>
                    <Text style={styles.headerText}>就業時間</Text>
                </View>
                <View style={styles.headerCell}></View>
            </View>

            {/* Table Data Rows for each day in the month */}
            {daysInMonth.map((dateObj, index) => {
                const yyyy = dateObj.getFullYear();
                const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
                const dd = String(dateObj.getDate()).padStart(2, '0');
                const dateKey = `${yyyy}-${mm}-${dd}`;
                    const attendance = attendanceMap[dateKey];
                const jpDate = `${dateObj.getDate()}（${getJapaneseDay(dateObj)}）`;
                return (
                    <View
                        key={dateKey}
                        style={[
                            styles.dataRow,
                            index % 2 === 0 ? styles.evenRow : styles.oddRow,
                        ]}
                    >
                        <View style={styles.dataCell}>
                            <Text style={styles.dataText}>{jpDate}</Text>
                        </View>
                        <View style={styles.dataCell}>
                            <Text style={styles.dataText}>
                                {attendance && attendance.ClockIn
                                    ? (() => {
                                        // Try to parse as date
                                        const d = new Date(attendance.ClockIn);
                                        return isNaN(d.getTime())
                                            ? attendance.ClockIn // fallback to string
                                            : d.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
                                    })()
                                    : ''}
                            </Text>
                        </View>
                        <View style={styles.dataCell}>
                            <Text style={styles.dataText}>
                                {attendance && attendance.ClockOut
                                    ? (() => {
                                        const d = new Date(attendance.ClockOut);
                                        return isNaN(d.getTime())
                                            ? attendance.ClockOut
                                            : d.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
                                    })()
                                    : ''}
                            </Text>
                        </View>
                        <View style={styles.dataCell}>
                            <Text style={styles.dataText}>
                                {attendance && attendance.ClockIn && attendance.ClockOut
                                    ? (() => {
                                        const inDate = new Date(attendance.ClockIn);
                                        const outDate = new Date(attendance.ClockOut);
                                        if (isNaN(inDate.getTime()) || isNaN(outDate.getTime())) return '';
                                        const diffMs = outDate.getTime() - inDate.getTime();
                                        if (diffMs < 0) return '';
                                        const hours = Math.floor(diffMs / (1000 * 60 * 60));
                                        const minutes = Math.floor((diffMs / (1000 * 60)) % 60);
                                        return `${hours}:${minutes.toString().padStart(2, '0')}`;
                                    })()
                                    : ''}
                            </Text>
                        </View>
                        <View style={styles.dataCell}>
                            {attendance && (
                                <TouchableOpacity onPress={() => handleEditPress(attendance)}>
                                    <Text style={[styles.dataText, { color: colors.primary }]}>編集</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>
                );
            })}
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

export default Attendance;