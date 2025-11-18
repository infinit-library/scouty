import { View, StyleSheet } from 'react-native'
import React, { useEffect, useState, useCallback } from 'react'
import PrimaryButton from '../../buttons/primaryButton'
import { colors } from '../../../constants/colors'
import { widthPercentageToDP as wp } from 'react-native-responsive-screen'
import { useNavigation, useFocusEffect } from '@react-navigation/native'
import { clockInApi, clockOutApi, getTodayAttendanceApi } from '../../../api/AttendanceApi'
import AsyncStorage from '@react-native-async-storage/async-storage'

const   ButtonWrapper = ({ setClockingIn, setClockingOut, setAttendance, refreshAttendance }: { 
    setClockingIn: (time: number) => void, 
    setClockingOut: (time: number) => void, 
    setAttendance: (attendance: any) => void,
    refreshAttendance?: () => Promise<void>
}) => {
    const navigation = useNavigation()
    const [clockInData, setClockInData] = useState<any>(null)
    const [clockOutData, setClockOutData] = useState<any>(null)
    const [todayAttendance, setTodayAttendance] = useState(false)

    const handleClockIn = async () => {
        try {
            const response = await clockInApi()
            console.log('Clock In Response:', response)
            if (response.success) {
                setAttendance([response.data])
                setClockingIn(new Date(response.data.ClockIn).getTime())
                await AsyncStorage.removeItem('clockOut')
                // Store new clock in data
                const clockInData = JSON.stringify(response.data)
                await AsyncStorage.setItem('clockIn', clockInData)
                // Update states
                setClockInData(response.data)
            }
        } catch (error) {
            console.error('Clock in error:', error)
        }
    }

    const handleClockOut = async () => {
        try {
            const response = await clockOutApi()
            console.log('Clock Out Response:', response)
            if (response.success) {
                setAttendance([response.data])
                setClockingOut(new Date(response.data.ClockOut).getTime())
                setClockingIn(new Date(response.data.ClockIn).getTime())
                const clockOutData = JSON.stringify(response.data)
                await AsyncStorage.setItem('clockOut', clockOutData)
                // Update states
                setClockOutData(response.data)
                setTodayAttendance(true)
            }
        } catch (error) {
            console.error('Clock out error:', error)
        }
    }

    const getTodayAttendance = useCallback(async () => {
        const response = await getTodayAttendanceApi()
        console.log('Today Attendance Response:', response)
        if (response.success) {
            if (response.data && response.data.length > 0) {
                // データが存在する場合
                setAttendance(response.data)
                setClockingIn(new Date(response.data[0].ClockIn).getTime())
                if (response.data[0].ClockOut) {
                    setClockingOut(new Date(response.data[0].ClockOut).getTime())
                    setTodayAttendance(true)
                } else {
                    setClockingOut(0)
                }
                setClockInData(response.data[0].ClockIn)
                setClockOutData(response.data[0].ClockOut)
                console.log('clockIn', response.data[0].ClockIn)
                console.log('clockOut', response.data[0].ClockOut)
            } else {
                // データが削除された場合の初期化
                console.log('No attendance data found - initializing to default state')
                setAttendance(null)
                setClockingIn(0)
                setClockingOut(0)
                setClockInData(null)
                setClockOutData(null)
                setTodayAttendance(false)
            }
        }
    }, [setAttendance, setClockingIn, setClockingOut])
    
    useEffect(() => {
        getTodayAttendance()
    }, [getTodayAttendance])

    useFocusEffect(
        useCallback(() => {
            getTodayAttendance()
        }, [getTodayAttendance])
    )

    return (
        <View style={styles.container}>
            <View style={{ width: '100%' }}>
                {
                    todayAttendance ? null
                        : <>
                            {clockInData && !clockOutData ? (
                                <PrimaryButton
                                    text={"退勤"}
                                    onPress={handleClockOut}
                                    backgroundColor={colors.black}
                                    borderColor={colors.black}
                                    icon={false}
                                    iconSource={null}
                                    iconSourceRight={null}
                                    disabled={false}
                                />
                            ) : (
                                <PrimaryButton
                                    text={"出勤"}
                                    onPress={handleClockIn}
                                    backgroundColor={colors.primary}
                                    borderColor={colors.primary}
                                    icon={false}
                                    iconSource={null}
                                    iconSourceRight={null}
                                    disabled={false}
                                />
                            )}</>}

            </View>
            <View style={styles.buttons}>
                <PrimaryButton
                    text={"成績"}
                    backgroundColor={colors.white}
                    width={wp(42)}
                    borderColor={colors.primary}
                    textColor={colors.primary}
                    onPress={() => navigation.navigate('Grades')}
                    icon={false}
                    iconSource={null}
                    iconSourceRight={null}
                    disabled={false}
                />
                <PrimaryButton
                    text={"依頼書作成"}
                    width={wp(42)}
                    backgroundColor={colors.white}
                    borderColor={colors.primary}
                    textColor={colors.primary}
                    onPress={() => navigation.navigate('FormCreation')}
                    icon={false}
                    iconSource={null}
                    iconSourceRight={null}
                    disabled={false}
                />
            </View>
        </View>
    )
}

export default ButtonWrapper

const styles = StyleSheet.create({
    container: {
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
    },
    buttons: {
        width: "100%",
        justifyContent: 'space-between',
        paddingVertical: 16,
        paddingBottom: 0,
        alignItems: 'center',
        flexDirection: 'row',
        backgroundColor: colors.white,
    },
})