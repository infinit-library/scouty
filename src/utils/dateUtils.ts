/**
 * Utility functions for attendance date calculations
 * Attendance day starts at 5:00 AM and ends at 4:59:59 AM next day
 */

/**
 * Get the attendance day start time (5:00 AM)
 * @param referenceDate - Reference date (defaults to current date)
 * @returns Start of attendance day (5:00 AM)
 */
export const getAttendanceDayStart = (referenceDate: Date = new Date()): Date => {
  const date = new Date(referenceDate);
  
  // If current time is before 5 AM, attendance day started yesterday at 5 AM
  if (date.getHours() < 5) {
    date.setDate(date.getDate() - 1);
  }
  
  date.setHours(5, 0, 0, 0);
  return date;
};

/**
 * Get the attendance day end time (4:59:59 AM next day)
 * @param referenceDate - Reference date (defaults to current date)
 * @returns End of attendance day (4:59:59 AM next day)
 */
export const getAttendanceDayEnd = (referenceDate: Date = new Date()): Date => {
  const startDate = getAttendanceDayStart(referenceDate);
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 1);
  endDate.setHours(4, 59, 59, 999);
  return endDate;
};

/**
 * Check if two dates are on the same attendance day
 * @param date1 - First date
 * @param date2 - Second date
 * @returns True if both dates are on the same attendance day
 */
export const isSameAttendanceDay = (date1: Date, date2: Date): boolean => {
  const day1Start = getAttendanceDayStart(date1);
  const day2Start = getAttendanceDayStart(date2);
  
  return day1Start.getTime() === day2Start.getTime();
};

/**
 * Format date for Japanese locale
 * @param date - Date to format
 * @param format - Format type ('full', 'short', 'time', 'chat')
 * @returns Formatted date string in Japanese
 */
export const formatJapaneseDate = (date: Date, format: 'full' | 'short' | 'time' | 'chat' = 'full'): string => {
  if (!date || isNaN(date.getTime())) {
    return '';
  }

  switch (format) {
    case 'full':
      // 2024年12月26日（木）
      const year = date.getFullYear();
      const month = date.getMonth() + 1;
      const day = date.getDate();
      const dayNames = ['日', '月', '火', '水', '木', '金', '土'];
      const dayOfWeek = dayNames[date.getDay()];
      return `${year}年${month}月${day}日（${dayOfWeek}）`;
    
    case 'short':
      // 12/26
      return `${date.getMonth() + 1}/${date.getDate()}`;
    
    case 'time':
      // 14:30
      return date.toLocaleTimeString('ja-JP', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: false 
      });
    
    case 'chat':
      // Chat用の相対時間表示
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const messageDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

      if (messageDate.getTime() === today.getTime()) {
        // 今日 - 時刻のみ表示
        return date.toLocaleTimeString('ja-JP', { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: false 
        });
      } else if (messageDate.getTime() === yesterday.getTime()) {
        // 昨日
        return '昨日';
      } else if (date.getFullYear() === now.getFullYear()) {
        // 今年 - 月/日
        return `${date.getMonth() + 1}/${date.getDate()}`;
      } else {
        // 過去の年 - 年/月/日
        return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
      }
    
    default:
      return date.toLocaleDateString('ja-JP');
  }
}; 