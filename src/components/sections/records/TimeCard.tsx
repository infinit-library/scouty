import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import React from 'react'
import { colors } from '../../../constants/colors'
import { useNavigation } from '@react-navigation/native';

interface TimeCardProps {
    type: string;
    time: number | null;
    attendance: any[];
}

const TimeCard = ({
    type,
    time,
    attendance,
}: TimeCardProps) => {
    const navigation = useNavigation();

    console.log(time, attendance)

    return (
        <View style={styles.timeContainer}>

            <View style={[styles.shadow, styles.shadow1]} />
            <View style={[styles.shadow, styles.shadow2]} />
            <View style={styles.firstRow}>
                <View style={styles.type} >
                    <Text style={styles.typeText}>{type}</Text>

                </View>
                <Text style={styles.timeText}>
                    {time === null || time === undefined || time === 0 ? '-' : new Date(time).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
                </Text>
            </View>

            {
                (() => {
                    // attendanceが存在し、データがある場合のみ編集ボタンを表示
                    if (!attendance || !attendance[0]) {
                        return null;
                    }
                    
                    const attendanceData = attendance[0];
                    
                    // 出勤の場合：ClockInが存在する場合のみ編集ボタンを表示
                    if (type === "出勤" && attendanceData.ClockIn) {
                        return (
                            <TouchableOpacity
                                activeOpacity={0.8}
                                onPress={() => {
                                    navigation.navigate('EditAttendance', { attendance: attendanceData });
                                }}
                            >
                                <Text style={styles.editText}>編集</Text>
                            </TouchableOpacity>
                        );
                    }
                    
                    // 退勤の場合：ClockOutが存在する場合のみ編集ボタンを表示
                    if (type === "退勤" && attendanceData.ClockOut) {
                        return (
                            <TouchableOpacity
                                activeOpacity={0.8}
                                onPress={() => {
                                    navigation.navigate('EditAttendance', { attendance: attendanceData });
                                }}
                            >
                                <Text style={styles.editText}>編集</Text>
                            </TouchableOpacity>
                        );
                    }
                    
                    return null;
                })()
            }
        </View>
    )
}

export default TimeCard

const styles = StyleSheet.create({
    timeContainer: {
        backgroundColor: colors.white,
        borderRadius: 16,
        marginTop: 16,
        padding: 12,
        width: '67%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        elevation: 3,
    },
    shadow: {
        ...StyleSheet.absoluteFillObject, // Makes the shadow cover the card
        borderRadius: 24,
    },
    shadow1: {
        shadowColor: 'rgba(0, 0, 0, 0.08)',

        backgroundColor: colors.white,
        shadowOpacity: 1,
        shadowOffset: { width: 0, height: 0 },
        shadowRadius: 40,
        elevation: 3, // For Android shadow
    },
    shadow2: {
        shadowColor: 'rgba(0, 116, 255, 0.05)',
        backgroundColor: colors.white,
        shadowOpacity: 1,
        shadowOffset: { width: 0, height: 0 },
        shadowRadius: 40,
        elevation: 3, // For Android shadow
    },
    type: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 8,
        backgroundColor: colors.gray5,
    },
    typeText: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.gray80,
    },
    firstRow: {
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: 12,
    },
    editText: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.primary,
    },
    timeText: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.gray100,
    },
})