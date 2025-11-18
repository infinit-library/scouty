import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { navigationRef } from './NavigationService';

console.log('🧭 [Navigation] import完了');

import Login from '../screens/auth/Login';
import TermsScreen from '../screens/auth/TermsScreen';
import SignUp from '../screens/auth/SignUp';
// import Success from '../screens/auth/Success';
import OTP from '../screens/auth/otp';
import StoreOwnerSignUp from '../screens/auth/StoreOwnerSignUp';
//import Chat from '../screens/inbox/Chat';
import BottomTabs from './BottomTabs';
import AddBulletin from '../screens/bulletin-board/AddBulletin';
import SingleBulletin from '../screens/bulletin-board/SingleBulletin';
import AddMemo from '../screens/memo/AddMemo';
import Success from '../screens/auth/Success';
import GetStarted from '../screens/auth/GetStarted';
import AddContact from '../screens/inbox/AddContact';
import ConditionSearch from '../screens/store-info/ConditionSearch';
import MapSearch from '../screens/store-info/MapSearch';
import KeywordSearch from '../screens/store-info/KeywordSearch';
import FavoriteStore from '../screens/store-info/FavoriteStore';
import ConditionResults from '../screens/store-info/ConditionResults';
import StoreDetails from '../screens/store-info/StoreDetails';
import EditStore from '../screens/store-info/EditStore';
import PostBulletin from '../screens/store-info/PostBulletin';
import Grades from '../screens/records/Grades';
import FormCreation from '../screens/records/FormCreation';
import TableList from '../screens/records/TableList';
import EditAttendance from '../screens/records/EditAttendance';
import StoreBulletinBoard from '../screens/store-info/StoreBulletinBoard';
import Memo from '../screens/memo';
import SessionCheck from '../screens/auth/SessionCheck';
import Chat from '../screens/inbox/chat';
// import Contacts from '../contacts';
// import VoiceCallPage from '../VoiceCallPage';
// import TestCallScreen from '../TestCallScreen';
import AgoraCallWrapper from '../screens/inbox/AgoraCallWrapper';
import CreateGroupChat from '../screens/groupchat/CreateGroupChat';
import GroupChatInfo from '../screens/groupchat/GroupChatInfo';

console.log('🧭 [Navigation] 全ての画面コンポーネントimport完了');

const Stack = createNativeStackNavigator();

const Navigation = () => {
    console.log('🧭 [Navigation] Navigationコンポーネント初期化開始');
    
    return (
        <NavigationContainer ref={navigationRef}>
            <Stack.Navigator
                initialRouteName="sessionCheck"
                screenOptions={{
                    headerShown: false,
                    gestureEnabled: true, // スワイプ戻りを有効化
                }}
            >
                <Stack.Screen name="sessionCheck" component={SessionCheck} />
                <Stack.Screen name="getStarted" component={GetStarted} />
                <Stack.Screen name="login" component={Login} />
                <Stack.Screen name="signup" component={SignUp} />
                <Stack.Screen name="termsScreen" component={TermsScreen} />
                <Stack.Screen name="success" component={Success} />
                <Stack.Screen name="otp" component={OTP} />
                <Stack.Screen name="storeOwnerSignup" component={StoreOwnerSignUp} />
                <Stack.Screen name="main" component={BottomTabs} />
                <Stack.Screen 
                    name="chat" 
                    component={Chat} 
                    options={{
                        gestureEnabled: true,
                        fullScreenGestureEnabled: true,
                        gestureDirection: 'horizontal',
                    }}
                />
                <Stack.Screen name="AddChat" component={AddContact} />
                <Stack.Screen name="CreateGroupChat" component={CreateGroupChat} />
                <Stack.Screen name="GroupChatInfo" component={GroupChatInfo} />


                <Stack.Screen name="AddBulletin" component={AddBulletin} />
                <Stack.Screen name="SingleBulletin" component={SingleBulletin} />

                <Stack.Screen name="AddMemo" component={AddMemo} options={{ headerBackButtonMenuEnabled: false }} />
                <Stack.Screen name="ConditionSearch" component={ConditionSearch} />
                <Stack.Screen name="ConditionResults" component={ConditionResults} />
                <Stack.Screen name="MapSearch" component={MapSearch} />
                <Stack.Screen name="KeywordSearch" component={KeywordSearch} />
                <Stack.Screen name="FavoriteStore" component={FavoriteStore} />
                <Stack.Screen name="StoreDetails" component={StoreDetails} />
                <Stack.Screen name="EditStore" component={EditStore} />
                <Stack.Screen name="PostBulletin" component={PostBulletin} />
                <Stack.Screen name="Grades" component={Grades} />
                <Stack.Screen name="FormCreation" component={FormCreation} />
                <Stack.Screen name="TableList" component={TableList} />
                <Stack.Screen name="EditAttendance" component={EditAttendance} />
                <Stack.Screen name="StoreBulletinBoard" component={StoreBulletinBoard} />
                <Stack.Screen name="AgoraCall" component={AgoraCallWrapper} />
                <Stack.Screen name="Memo" component={Memo} />
            </Stack.Navigator>
            {/* <CallHandler /> */}
        </NavigationContainer>
    );
};

console.log('🧭 [Navigation] Navigationコンポーネント定義完了');

export default Navigation;
