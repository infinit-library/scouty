export const colors = {
  white: '#FFFFFF',
  black: '#000000',
  red: 'red',
  darkBlue: '#007099',
  inputBackground: '#FAFAFA',
  header: '#252525',
  title: '#212121',
  inputField: '#EEEEEE',
  or: '#616161',
  text: '#9E9E9E',
  optionText: '#757575',
  lightOptionText: '#75757512',
  searchBackground: '#F5F5F5',
  searchTextColor: '#424242',
  fadeGrey: '#BDBDBD',
  listBackground: '#335EF714',
  pilatesBackground: '#FF980014',
  weightBackground: '#FACC1514',
  yogaBackground: '#F7555514',
  lightGreen: '#4CAF5014',
  lightBlue: '#00BCD414',
  filter: '#007099',
  softGrey: '#FAFAFA',
  softBlue: '#E5F8FF',
  cancel: '#F75555',
  lightCancel: '#F7555508',
  sheetNotch: '#E0E0E0',
  lightSoftBlue: '#6E7191',
  service: '#262825',
  sky: '#7FDDFF',
  softGrey1: '#FAFAFA15',
  darkRed: '#990000',
  green: '#00CC67',
  seaGreen: '#AFCEDA',
  lightSeaGreen: '#F2FCFF',
  linearRed: '#FF4D67',
  lightBlueeight: '#335EF708',
  transparentRed: '#F7555514',
  switchOff: 'rgba(232, 232, 232, 1)',

  primary: '#2D7AED',
  blue5: 'rgba(237, 243, 250, 1)',
  blue30: 'rgba(153, 199, 255, 1)',
  blue40: 'rgba(128, 185, 255, 1)',
  blue50: 'rgba(102, 172, 255, 1)',
  blue70: 'rgba(51, 144, 255, 1)',

  background: 'rgba(255, 255, 255, 1)',
  chatBackground: '#e8f6ff',

  grayAlpha100: 'rgba(24, 23, 26, 1)',
  grayAlpha80: 'rgba(24, 23, 26, 0.8)',
  grayAlpha60: 'rgba(24, 23, 26, 0.6)',
  grayAlpha50: 'rgba(24, 23, 26, 0.5)',
  grayAlpha40: 'rgba(24, 23, 26, 0.4)',
  grayAlpha20: 'rgba(24, 23, 26, 0.2)',
  grayAlpha10: 'rgba(24, 23, 26, 0.1)',
  grayAlpha5: 'rgba(24, 23, 26, 0.05)',

  gray5: 'rgba(231, 235, 244, 1)',
  gray10: 'rgba(215, 221, 236, 1)',
  gray60: 'rgba(108, 114, 130, 1)',
  gray50: 'rgba(128, 134, 150, 1)',
  gray80: 'rgba(70, 75, 89, 1)',
  gray100: 'rgba(33, 37, 49, 1)',

  red10: 'rgba(255, 235, 241, 1)',
  red80: 'rgba(235, 0, 58, 1)',

  green10: 'rgba(229, 249, 230, 1)',
  green80: 'rgba(0, 162, 0, 1)',

  comment: 'rgba(245, 245, 247, 1)',
  homeBg: 'rgba(225, 236, 251, 0.5)',
  separator: 'rgba(215, 225, 255, 1)',
  purple: 'rgba(87, 129, 250, 1)',
};

// シャドウ計算を効率化するための共通スタイル
export const shadowStyles = {
  // 軽量シャドウ（パフォーマンス重視）
  lightShadow: {
    backgroundColor: '#FFFFFF', // 背景色を明示的に設定
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.18,
    shadowRadius: 1.00,
    elevation: 1,
  },
  
  // 中程度のシャドウ
  mediumShadow: {
    backgroundColor: '#FFFFFF', // 背景色を明示的に設定
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  
  // カード用の最適化されたシャドウ
  cardShadow: {
    backgroundColor: '#FFFFFF', // 背景色を明示的に設定
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 3,
  }
};
