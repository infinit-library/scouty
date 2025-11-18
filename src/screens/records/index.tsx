import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../constants/colors';
import { FULL_WIDTH } from '../../constants/gap';
import TimeCard from '../../components/sections/records/TimeCard';
import ButtonWrapper from '../../components/sections/records/ButtonWrapper';
import { getTodayAttendanceApi } from '../../api/AttendanceApi';
import { useFocusEffect } from '@react-navigation/native';

const Records = () => {
  const time = new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
  const date = new Date().toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' });
  const [clockingIn, setClockingIn] = useState<number | null>(null)
  const [clockingOut, setClockingOut] = useState<number | null>(null)
  const [attendance, setAttendance] = useState<any>(null)

  const refreshAttendance = async () => {
    const response = await getTodayAttendanceApi()
    console.log('Records screen - Today Attendance Response:', response)
    if (response.success) {
      if (response.data && response.data.length > 0) {
        // データが存在する場合
        console.log('Records screen - Setting attendance data')
        setAttendance(response.data)
        setClockingIn(new Date(response.data[0].ClockIn).getTime())
        if (response.data[0].ClockOut) {
          setClockingOut(new Date(response.data[0].ClockOut).getTime())
        } else {
          setClockingOut(null)
        }
      } else {
        // データが削除された場合の初期化
        console.log('Records screen - No data found, clearing state')
        setAttendance(null)
        setClockingIn(null)
        setClockingOut(null)
      }
    }
  }

  useFocusEffect(
    React.useCallback(() => {
      refreshAttendance();
    
    }, [])
  );
  return (
    <View style={styles.container}>

      <View style={styles.topSection}>
        <View style={styles.iconWrapper} >
          <Text style={styles.headingText}>{time}</Text>
          <Text style={styles.dateText}>{date}</Text>

          <TimeCard
            type="出勤"
            time={clockingIn}
            attendance={attendance}
          />

          <TimeCard
            type="退勤"
            time={clockingOut}
            attendance={attendance}
          />
        </View>
      </View>

      <ButtonWrapper 
        setClockingIn={setClockingIn} 
        setClockingOut={setClockingOut} 
        setAttendance={setAttendance}
      />
    </View >
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    paddingHorizontal: 24,
    flex: 1,
    flexDirection: 'column',
    backgroundColor: colors.background,
  },
  headingText: {
    fontSize: 64,
    fontWeight: '900',
    color: colors.gray100,
  },
  dateText: {
    fontSize: 16,
    marginBottom: 16,
    fontWeight: '400',
    color: colors.grayAlpha80,
  },
  topSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconWrapper: {
    width: FULL_WIDTH * 1.3,
    height: FULL_WIDTH * 1.3,
    position: 'relative',
    backgroundColor: colors.homeBg,
    borderRadius: 1000000,
    justifyContent: 'center',
    alignItems: 'center',
  },

});


export default Records;
