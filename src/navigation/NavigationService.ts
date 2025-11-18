import { createNavigationContainerRef, ParamListBase, StackActions } from '@react-navigation/native';

// ルートパラメータの型を定義
export type RootStackParamList = {
  sessionCheck: undefined;
  getStarted: undefined;
  login: undefined;
  signup: undefined;
  termsScreen: undefined;
  success: undefined;
  otp: undefined;
  storeOwnerSignup: undefined;
  main: undefined;
  chat: undefined;
  AddChat: undefined;
  AddBulletin: undefined;
  SingleBulletin: undefined;
  AddMemo: undefined;
  ConditionSearch: undefined;
  ConditionResults: undefined;
  MapSearch: undefined;
  KeywordSearch: undefined;
  FavoriteStore: undefined;
  StoreDetails: undefined;
  EditStore: undefined;
  PostBulletin: undefined;
  Grades: undefined;
  FormCreation: undefined;
  TableList: undefined;
  EditAttendance: undefined;
  StoreBulletinBoard: undefined;
  AgoraCall: any;
  Memo: any;
};

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function navigate(name: keyof RootStackParamList, params?: any) {
  if (navigationRef.isReady()) {
    navigationRef.navigate(name, params);
  }
}

export function reset(routeName: keyof RootStackParamList) {
  if (navigationRef.isReady()) {
    navigationRef.reset({
      index: 0,
      routes: [{ name: routeName }],
    });
  }
} 