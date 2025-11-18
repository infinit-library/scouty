import AsyncStorage from '@react-native-async-storage/async-storage';
import { getTodayAttendanceApi } from '../api/AttendanceApi';
import { hasValidSession } from '../redux/slices/userSlice';
import { isSameAttendanceDay } from './dateUtils';

const LAST_POPUP_DATE_KEY = 'last_clock_in_reminder_date';
const LAST_EXTENDED_HOURS_POPUP_KEY = 'last_extended_hours_popup';

export const shouldShowClockInReminder = async (): Promise<boolean> => {
  try {
    // First check if user is authenticated
    const isAuthenticated = await hasValidSession();
    if (!isAuthenticated) {
      console.log('User not authenticated, not showing popup');
      return false;
    }

    // Get current date and time
    const now = new Date();
    const currentHour = now.getHours();
    
    console.log('Current hour:', currentHour);
    
    // Only show popup after 6 AM
    if (currentHour < 6) {
      console.log('Too early, not showing popup');
      return false;
    }

    // Get the last popup date from storage
    const lastPopupDateStr = await AsyncStorage.getItem(LAST_POPUP_DATE_KEY);
    console.log('Last popup date from storage:', lastPopupDateStr);
    
    if (!lastPopupDateStr) {
      console.log('No previous popup date found, showing popup');
      // If no last popup date, show the popup
      await AsyncStorage.setItem(LAST_POPUP_DATE_KEY, now.toISOString());
      return true;
    }

    const lastPopupDate = new Date(lastPopupDateStr);
    
    // Check if the last popup was shown on a different attendance day
    const isDifferentDay = !isSameAttendanceDay(lastPopupDate, now);

    console.log('Is different day:', isDifferentDay);
    console.log('Last popup date:', lastPopupDate);
    console.log('Current date:', now);

    if (isDifferentDay) {
      console.log('Different day detected, showing popup');
      // Update the last popup date
      await AsyncStorage.setItem(LAST_POPUP_DATE_KEY, now.toISOString());
      return true;
    }

    // Check for extended hours (more than 10 hours since clock in)
    try {
      const attendanceResponse = await getTodayAttendanceApi();
      console.log('Attendance response:', attendanceResponse);

      if (attendanceResponse.success && attendanceResponse.data && attendanceResponse.data.length > 0) {
        const todayAttendance = attendanceResponse.data[0];
        
        // Check if user is clocked in but not clocked out
        if (todayAttendance.ClockIn && !todayAttendance.ClockOut) {
          const clockInTime = new Date(todayAttendance.ClockIn);
          const hoursSinceClockIn = (now.getTime() - clockInTime.getTime()) / (1000 * 60 * 60);
          
          console.log('Hours since clock in:', hoursSinceClockIn);
          
          if (hoursSinceClockIn >= 10) {
            // Check if we've shown this popup today
            const lastExtendedHoursPopup = await AsyncStorage.getItem(LAST_EXTENDED_HOURS_POPUP_KEY);
            if (!lastExtendedHoursPopup) {
              await AsyncStorage.setItem(LAST_EXTENDED_HOURS_POPUP_KEY, now.toISOString());
              return true;
            }
            
            const lastPopup = new Date(lastExtendedHoursPopup);
            
            // Check if the last extended hours popup was shown on a different attendance day
            const isExtendedHoursDifferentDay = !isSameAttendanceDay(lastPopup, now);
            
            if (isExtendedHoursDifferentDay) {
              await AsyncStorage.setItem(LAST_EXTENDED_HOURS_POPUP_KEY, now.toISOString());
              return true;
            }
          }
        }
      }
    } catch (error) {
      console.error('Error checking attendance:', error);
    }

    console.log('Same day, not showing popup');
    return false;
  } catch (error) {
    console.error('Error checking popup display:', error);
    return false;
  }
}; 