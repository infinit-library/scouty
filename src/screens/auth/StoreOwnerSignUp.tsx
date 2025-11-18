import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import Gap from '../../constants/gap';
import {
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import TextField from '../../components/fields/TextField';
import PhoneField from '../../components/fields/PhoneField';
import BottomButtons from '../../components/common/BottomButtons';
import { RegisterStoreApi } from '../../api/AuthApi';
import { getKeywordListApi } from '../../api/StoreSearchApi';

const StoreOwnerSignUp = () => {
  const [storeName, setStoreName] = useState('');
  const [managerName, setManagerName] = useState('');
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [disabled, setDisabled] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false); // 選択中フラグ
  const [isStoreNameFocused, setIsStoreNameFocused] = useState(false); // 店舗名フィールドのフォーカス状態
  const navigation = useNavigation();
  
  // テキストフィールドへの参照
  const storeNameRef = useRef<TextInput>(null);
  const managerNameRef = useRef<TextInput>(null);

  useEffect(() => {
    const isFormValid = storeName && managerName && lastName && firstName && phoneNumber;
    setDisabled(!isFormValid);
  }, [storeName, managerName, lastName, firstName, phoneNumber]);

  useEffect(() => {
    const searchStores = async () => {
      if (storeName.length > 0 && !isSelecting && isStoreNameFocused) {
        try {
          setIsSearching(true);
          const response = await getKeywordListApi({ searchTerm: storeName });
          console.log('API response:', response);
          console.log('Search results data:', response.data);
          
          // データが配列であることを確認
          if (Array.isArray(response.data)) {
            console.log('Number of stores found:', response.data.length);
            response.data.forEach((store: any, index: number) => {
              console.log(`Store ${index}:`, {
                id: store._id,
                name: store.name || store.storeName,
                hasAssociatedUsers: !!store.associatedUsers,
              });
            });
            setSearchResults(response.data);
            console.log('🎯 Search results set, length:', response.data.length);
          } else {
            console.warn('Expected array but got:', typeof response.data);
            setSearchResults([]);
          }
        } catch (error) {
          console.error('Error searching stores:', error);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults([]);
      }
      
      // フォーカスが外れた場合も検索結果をクリア
      if (!isStoreNameFocused) {
        setSearchResults([]);
      }
    };

    const timeoutId = setTimeout(searchStores, 500); // Debounce for 500ms
    return () => clearTimeout(timeoutId);
  }, [storeName, isSelecting, isStoreNameFocused]);

  const handleSignUp = async () => {
    try {
      await RegisterStoreApi({ firstName, lastName, displayName, phoneNumber, storeName, storeManager: managerName });
      navigation.navigate('success' as never);
    } catch (error: any) {
      console.error('Error during sign up:', error.response?.data?.error);
      if (error.response?.data?.error === 'Phone number already registered') {
        Alert.alert('Error', 'この電話番号は既に登録されています。');
      } else if (error.response?.data?.error === 'Store not found with the provided name') {
        Alert.alert('Error', '正しい店舗名を選択してください');
      } else {
        Alert.alert('Error', 'An error occurred during sign up. Please try again.');
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.heading}>SCOUTY利用申請</Text>
      <ScrollView
        style={styles.ScrollView}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled={false}>
        <View style={styles.searchFieldContainer}>
          <TextField
            placeholder="店舗名"
            onChange={setStoreName}
            width={wp(90)}
            value={storeName}
            ref={storeNameRef}
            onFocus={() => setIsStoreNameFocused(true)}
            onBlur={() => setIsStoreNameFocused(false)}
          />
          {isSearching && (
            <View style={styles.searchingContainer}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.searchingText}>検索中...</Text>
            </View>
          )}
          {searchResults.length > 0 && !isSelecting && isStoreNameFocused && (
            <View style={styles.searchResultsContainer}>
              {searchResults.map((store: any, idx: number) => {
                const isFirst = idx === 0;
                const isLast = idx === searchResults.length - 1;
                return (
                  <TouchableOpacity
                    key={store._id}
                    style={[
                      styles.searchResultItem,
                      isFirst && styles.firstItem,
                      isLast && styles.lastItem,
                    ]}
                    activeOpacity={0.6}
                    delayPressIn={0}
                    delayPressOut={0}
                    hitSlop={{top: 5, bottom: 5, left: 0, right: 0}}
                    onPress={() => {
                      console.log('🔍 Store clicked:', store);
                      console.log('🔍 Store name:', store.name);

                      // 選択処理開始
                      setIsSelecting(true);

                      // まず最初に検索結果をクリア（即座に実行）
                      setSearchResults([]);
                      console.log('🔍 Search results cleared immediately');

                      // 店舗名が存在することを確認（store.nameまたはstore.storeNameを試す）
                      const storeDisplayName = store.name || store.storeName;
                      if (storeDisplayName) {
                        setStoreName(storeDisplayName);
                        console.log('✅ Store name set to:', storeDisplayName);
                        
                        // 次のテキストフィールドにフォーカス
                        setTimeout(() => {
                          if (managerNameRef.current?.focus) {
                            managerNameRef.current.focus();
                          }
                          // 選択処理完了
                          setIsSelecting(false);
                        }, 150);

                        // 既存の店長チェック（選択肢が消えた後に表示）
                        if (store.associatedUsers && store.associatedUsers.length > 0) {
                          setTimeout(() => {
                            Alert.alert('注意', 'この店舗にはすでに店長が登録されています。');
                          }, 200);
                        }

                        console.log('✅ 店舗が選択されました:', storeDisplayName);
                      } else {
                        console.warn('⚠️ Store name is missing:', store);
                        Alert.alert('エラー', '店舗名が取得できませんでした。');
                        setIsSelecting(false);
                      }
                    }}
                  >
                    <Text style={styles.searchResultText}>{store.name || store.storeName || '店舗名不明'}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        <Gap height={32} />

        <TextField
          placeholder="店舗責任者"
          onChange={setManagerName}
          width={wp(90)}
          ref={managerNameRef}
        />

        <Gap height={32} />

        <Text style={styles.name}>担当者</Text>
        <View style={styles.rowFields}>
          <TextField
            placeholder="姓"
            onChange={setLastName}
            width={wp(43)}
          />

          <TextField
            placeholder="名"
            onChange={setFirstName}
            width={wp(43)}
          />
        </View>

        <Gap height={32} />

        <TextField
          placeholder="表示名（20文字以内）"
          onChange={setDisplayName}
          width={wp(90)}
          value={displayName}
        />

        <Gap height={32} />

        <PhoneField
          placeholder="電話番号"
          onChange={setPhoneNumber}
          bgColor={colors.blue5}
          textColor={colors.grayAlpha100}
          placeholderTextColor={colors.blue40}
          width={wp(90)}
        />

      </ScrollView>

      <BottomButtons
        text="登録"
        backPress={() => navigation.goBack()}
        primaryPress={handleSignUp}
        isScrolledToBottom={!disabled}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    justifyContent: 'center',
    paddingTop: 48,
    backgroundColor: colors.background,
  },
  ScrollView: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: 40,
    paddingHorizontal: 24,
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.primary,
    paddingHorizontal: 24,
  },
  rowFields: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  name: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 4,
  },
  searchFieldContainer: {
    position: 'relative',
    zIndex: 1000,
  },
  searchingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: colors.white,
    borderRadius: 8,
    marginTop: 4,
    borderWidth: 1,
    borderColor: colors.grayAlpha20,
  },
  searchingText: {
    marginLeft: 8,
    color: colors.primary,
    fontSize: 14,
  },
  searchResultsContainer: {
    backgroundColor: colors.blue5,
    position: 'absolute',
    top: '110%',
    left: 0,
    right: 0,
    zIndex: 50000,
    elevation: 50000,
    borderRadius: 12,
    marginTop: 4,
    maxHeight: 200,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.blue5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  searchResultItem: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: colors.blue5,
    borderBottomWidth: 1,
    borderBottomColor: colors.grayAlpha20,
    minHeight: 48,
    justifyContent: 'center',
  },
  firstItem: {
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  lastItem: {
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    borderBottomWidth: 0,
  },
  searchResultText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
});

export default StoreOwnerSignUp;
