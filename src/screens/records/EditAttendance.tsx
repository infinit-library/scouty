import { View, Text, SafeAreaView, StyleSheet, TouchableOpacity } from 'react-native'
import React from 'react'
import Header from '../../components/common/Header'
import { colors } from '../../constants/colors'
import DatePicker from 'react-native-date-picker'
import PrimaryButton from '../../components/buttons/primaryButton'
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native'
import { Icons } from '../../constants/Icons'
import { deleteAttendanceApi, updateAttendanceApi } from '../../api/AttendanceApi'
type EditAttendanceRouteProp = RouteProp<{
    EditAttendance: {
        attendance: any
    };
}, 'EditAttendance'>;

const EditAttendance = () => {
    const navigation = useNavigation();
    const route = useRoute<EditAttendanceRouteProp>();
    const { attendance } = route.params;
    
    const [openClockIn, setOpenClockIn] = React.useState(false);
    const [openClockOut, setOpenClockOut] = React.useState(false);
    const [clockIn, setClockIn] = React.useState(attendance?.ClockIn ? new Date(attendance.ClockIn) : new Date());
    const [clockOut, setClockOut] = React.useState(
        attendance?.ClockOut 
            ? new Date(attendance.ClockOut) 
            : attendance?.ClockIn 
                ? new Date(new Date(attendance.ClockIn).getTime() + 8 * 60 * 60 * 1000)
                : new Date()
    );
    
    // 防御的プログラミング: attendanceが未定義の場合の処理
    if (!attendance) {
        return (
            <SafeAreaView style={styles.container}>
                <Header heading="エラー" />
                <View style={styles.subContainer}>
                    <Text>出勤データが見つかりません。</Text>
                </View>
            </SafeAreaView>
        );
    }
    
    const deleteAttendance = async () => {
        try {
            await deleteAttendanceApi(attendance._id);
            navigation.goBack();
        } catch (error) {
            console.log(error);
        }
    };

    const updateAttendance = async (newClockIn?: Date, newClockOut?: Date) => {
        const updateData: any = {
            ClockIn: (newClockIn || clockIn).toISOString(),
        };
        
        // 元データにClockOutがある場合のみClockOutを更新
        if (attendance.ClockOut !== null) {
            updateData.ClockOut = (newClockOut || clockOut).toISOString();
        }
        
        const response = await updateAttendanceApi(attendance._id, updateData);
        console.log(response);
        navigation.goBack();
    };

    const formatDate = (date: Date) => {
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const days = ['日', '月', '火', '水', '木', '金', '土'];
        const dayOfWeek = days[date.getDay()];
        return `${year}年${month}月${day}日（${dayOfWeek}）`;
    };

    return (
        <SafeAreaView style={styles.container}>
            <Header heading={formatDate(new Date(attendance.date))} />

            <View style={styles.subContainer}>
                <View style={styles.timeContainer}>
                    <TouchableOpacity
                        onPress={() => setOpenClockIn(true)}
                        activeOpacity={0.7}
                        style={styles.startTimeContainer}>
                        <Text style={styles.heading}>出勤時間</Text>
                        <Text style={styles.time}>
                            {clockIn.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
                        </Text>
                    </TouchableOpacity>

                    <View style={styles.line} />

                    <TouchableOpacity
                        onPress={() => attendance.ClockOut ? setOpenClockOut(true) : null}
                        activeOpacity={attendance.ClockOut ? 0.7 : 1}
                        style={[
                            styles.endTimeContainer,
                            !attendance.ClockOut && styles.disabledContainer
                        ]}>
                        <Text style={styles.heading}>退勤時間</Text>
                        <Text style={[
                            styles.time,
                            !attendance.ClockOut && styles.disabledText
                        ]}>
                            {attendance.ClockOut 
                                ? clockOut.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })
                                : '未退勤'
                            }
                        </Text>
                    </TouchableOpacity>

                    <DatePicker
                        theme='light'
                        modal
                        open={openClockIn}
                        date={clockIn}
                        onConfirm={(time) => {
                            setOpenClockIn(false);
                            setClockIn(time);
                            updateAttendance(time, clockOut);
                        }}
                        onCancel={() => {
                            setOpenClockIn(false);
                        }}
                        mode="time"
                        locale="ja"
                    />

                    {attendance.ClockOut && (
                        <DatePicker
                            theme='light'
                            modal
                            open={openClockOut}
                            date={clockOut}
                            onConfirm={(time) => {
                                setOpenClockOut(false);
                                setClockOut(time);
                                updateAttendance(clockIn, time);
                            }}
                            onCancel={() => {
                                setOpenClockOut(false);
                            }}
                            mode="time"
                            locale="ja"
                        />
                    )}
                </View>
            </View>

            <View style={styles.confirmButton}>
                <PrimaryButton
                    text={'削除'}
                    onPress={deleteAttendance}
                    icon={true}
                    iconSource={<Icons.Bin />}
                    iconSourceRight={null}
                    backgroundColor={colors.red10}
                    borderColor={colors.red10}
                    textColor={colors.red80}
                />
            </View>
        </SafeAreaView>
    )
}

export default EditAttendance

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    subContainer: {
        flex: 1,
        backgroundColor: 'rgba(245, 245, 247, 1)',
        paddingHorizontal: 24,
    },
    timeContainer: {
        flexDirection: 'column',
        padding: 16,
        borderRadius: 16,
        rowGap: 16,
        backgroundColor: colors.white,
        marginTop: 24,
    },
    line: {
        height: 1,
        backgroundColor: colors.blue5,
    },
    startTimeContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: colors.white,
    },
    endTimeContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: colors.white,
    },
    heading: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.grayAlpha100,
    },
    time: {
        fontSize: 16,
        fontWeight: '500',
        color: colors.grayAlpha60,
    },
    confirmButton: {
        width: '100%',
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: colors.grayAlpha10,
        paddingHorizontal: 24,
    },
    disabledContainer: {
        opacity: 0.5,
    },
    disabledText: {
        color: colors.grayAlpha40,
    },
})