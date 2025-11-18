import axiosClient from '../../AxiosClient';
import { HOSTNAME } from '../../config';

export const getNotificationApi = async ({
  device_id,
  text,
  userName,
  heading,
  isCall = true,
  user_id,
  setting_key,
  userImage,
}) => {
  try {
    const myHeaders = new Headers();
    myHeaders.append('Content-Type', 'application/json');

    const raw = JSON.stringify({
      device_id: device_id,
      user_id: user_id,
      setting_key: setting_key,
      text: text,
      userName: userName,
      heading: heading,
      isCall: isCall,
      sound: isCall ? 'ringtone.mp3' : 'default',
      priority: isCall ? 'high' : 'default',
      importance: isCall ? 'high' : 'default',
      fullScreenIntent: isCall,
      category: isCall ? 'call' : 'default',
      visibility: isCall ? 'public' : 'private',
      ongoing: isCall,
      autoCancel: !isCall,
      userImage: userImage,
      // OneSignal用のカスタムデータ構造
      custom: {
        a: {
          isCall: isCall,
          type: isCall ? 'call' : 'notification',
          user_id: user_id,
          userImage: userImage,
          data: isCall ? {
            type: 'call',
            channelName: text.split(' ')[0], // Assuming channel name is the first word in text
            callerName: userName,
            callerImage: userImage, // Add caller image
            callerId: user_id, // Add caller ID
            device_id: device_id, // Add device ID
            isCall: true,
            acceptCalling: true // Add this to indicate it's for accepting an existing call
          } : {
            type: 'notification',
            user_id: user_id,
            userImage: userImage,
            text: text,
            heading: heading
          }
        }
      },
      // ネイティブ通知サービス用のデータ構造
      additionalData: isCall ? {
        isCall: true,
        type: 'call',
        user_id: user_id,
        userImage: userImage,
        data: {
          type: 'call',
          channelName: text.split(' ')[0],
          callerName: userName,
          callerImage: userImage,
          callerId: user_id,
          device_id: device_id,
          isCall: true,
          acceptCalling: true
        }
      } : {
        isCall: false,
        type: 'notification',
        user_id: user_id,
        userImage: userImage,
        text: text,
        heading: heading
      },
      data: isCall ? {
        type: 'call',
        channelName: text.split(' ')[0], // Assuming channel name is the first word in text
        callerName: userName,
        callerImage: userImage, // Add caller image
        callerId: user_id, // Add caller ID
        device_id: device_id, // Add device ID
        isCall: true,
        acceptCalling: true // Add this to indicate it's for accepting an existing call
      } : {
        type: 'notification',
        user_id: user_id,
        userImage: userImage,
        text: text,
        heading: heading,
        isCall: false
      }
    });

    const requestOptions = {
      method: 'POST',
      headers: myHeaders,
      body: raw,
      redirect: 'follow',
    };
    console.log("HOSTNAME",HOSTNAME)
    const response = await fetch(
      `${HOSTNAME}notifications/send`,
      requestOptions,
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log("responseNOti", data);
    return data;
  } catch (error) {
    console.error('Error sending notification:', error);
    // Return null or throw error based on your needs
    return null;
  }
};
