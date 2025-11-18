import { View, StyleSheet, Text, Switch } from 'react-native'
import React from 'react'
import { colors } from '../../../constants/colors';
import {  updateUserNotificationSetting } from '../../../api/UserNotificationSettings';

const PushNotifications = (userData: any) => {
    console.log('userData', userData);
    const [newMessage, setNewMessage] = React.useState(userData.userData.newMessageNotification);
    const [newBulletin, setNewBulletin] = React.useState(userData.userData.newBulletinNotification);
    const [likes, setLikes] = React.useState(userData.userData.likesAndCommentsNotification    );
    const [attendance, setAttendance] = React.useState(userData.userData.attendanceNotification);

    const handleToggle = async (
        settingId: string,
        value: boolean,
        setState: (v: boolean) => void
    ) => {
        setState(value); // Optimistically update UI
        console.log(settingId, value);
        try {
            await updateUserNotificationSetting(settingId, value);
        } catch (error) {
            setState(!value); // Revert UI if error
        }
    };



    return (
        <View style={styles.shadowContainer}>
            {/* Background Shadows */}
            <View style={[styles.shadow, styles.shadow1]} />
            <View style={[styles.shadow, styles.shadow2]} />

            {/* Card Content */}
            <View style={styles.card}>
                <Text style={styles.heading}>プッシュ通知</Text>

                <View style={styles.permissionContainer}>

                    {/* new Message notification */}
                    <View style={styles.row}>
                        <Text style={styles.title}>新しいメッセージ</Text>
                        <Switch
                            onValueChange={(value) => handleToggle('newMessageNotification', value, setNewMessage)}
                            value={newMessage}
                            trackColor={{ false: colors.switchOff, true: colors.blue70 }}
                        />
                    </View>

                    {/* new bulletin notification */}
                    <View style={styles.row}>
                        <View style={styles.column}>
                            <Text style={styles.title}>新しい掲示板のポスト</Text>
                            <Text style={styles.subtitle}>自分がメンションされたもの</Text>
                        </View>
                        <Switch
                            onValueChange={(value) => handleToggle('newBulletinNotification', value, setNewBulletin)}
                            value={newBulletin}
                            trackColor={{ false: colors.switchOff, true: colors.blue70 }}
                        />
                    </View>

                    {/* Likes and comments on your own message board posts */}
                    <View style={styles.row}>

                        <Text style={styles.title}>自分の掲示板のポストへのいいねやコメント</Text>
                        <Switch
                            onValueChange={(value) => handleToggle('likesAndCommentsNotification', value, setLikes)}
                            value={likes}
                            trackColor={{ false: colors.switchOff, true: colors.blue70 }}
                        />
                    </View>

                    {/* Attendance reminders */}
                    <View style={styles.row}>
                        <Text style={styles.title}>勤怠のリマインド</Text>
                        <Switch
                            onValueChange={(value) => handleToggle('attendanceNotification', value, setAttendance)}
                            value={attendance}
                            trackColor={{ false: colors.switchOff, true: colors.blue70 }}
                        />
                    </View>
                </View>
            </View>
        </View>
    )
}

export default PushNotifications

const styles = StyleSheet.create({
    shadowContainer: {
        position: 'relative',
        marginBottom: 16,
        marginHorizontal: 24,
    },
    shadow: {
        ...StyleSheet.absoluteFillObject, // Makes the shadow cover the card
        borderRadius: 24,
    },
    shadow1: {
        shadowColor: 'rgba(0, 0, 0, 0.08)',
        backgroundColor: '#fff',
        shadowOpacity: 1,
        shadowOffset: { width: 0, height: 0 },
        shadowRadius: 10,
        elevation: 5, // For Android shadow
    },
    shadow2: {
        shadowColor: 'rgba(0, 116, 255, 0.05)',
        backgroundColor: '#fff',
        shadowOpacity: 1,
        shadowOffset: { width: 0, height: 0 },
        shadowRadius: 25,
        elevation: 5, // For Android shadow
    },
    card: {
        flexDirection: 'column',
        backgroundColor: '#fff',
        paddingHorizontal: 24,
        paddingVertical: 16,
        borderRadius: 24,
        rowGap: 16,
    },
    permissionContainer: {
        flexDirection: 'column',
        rowGap: 10,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
    },
    heading: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.grayAlpha40,
    },
    title: {
        fontSize: 12,
        fontWeight: '400',
        color: colors.grayAlpha100,
    },
    subtitle: {
        fontSize: 11,
        fontWeight: '400',
        color: colors.grayAlpha60,
    },
    column: {
        flexDirection: 'column',
        rowGap: 4,
    },
})