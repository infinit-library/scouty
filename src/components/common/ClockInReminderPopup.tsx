import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { colors } from '../../constants/colors';
import { Icons } from '../../constants/Icons';
import { useSelector } from 'react-redux';

interface ClockInReminderPopupProps {
  visible: boolean;
  onClose: () => void;
  isExtendedHours?: boolean;
}

const ClockInReminderPopup: React.FC<ClockInReminderPopupProps> = ({ 
  visible, 
  onClose,
  isExtendedHours = false 
}) => {
  const userData = useSelector((state: any) => state.user.user);
  console.log('userData', userData?.attendanceNotification);
  // Don't show the popup if attendance notifications are disabled
  if (!userData?.attendanceNotification) {
    return null;
  }
  
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {isExtendedHours ? '長時間勤務のリマインド' : '出勤リマインド'}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Icons.Close />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.message}>
            {isExtendedHours 
              ? '長時間の勤務が続いています。勤務が終了している場合は、退勤ボタンを押すことをお忘れなく。'
              : '出勤の際は、出勤ボタンを押すことをお忘れなく。'
            }
          </Text>
          
          <TouchableOpacity 
            style={styles.button}
            onPress={onClose}
          >
            <Text style={styles.buttonText}>了解</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 24,
    width: '85%',
    maxWidth: 400,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.grayAlpha100,
  },
  closeButton: {
    padding: 4,
  },
  message: {
    fontSize: 16,
    color: colors.grayAlpha80,
    lineHeight: 24,
    marginBottom: 24,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  buttonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ClockInReminderPopup; 