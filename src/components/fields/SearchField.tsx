import { View, TextInput, StyleSheet } from 'react-native';
import React from 'react';
import { Icons } from '../../constants/Icons';
import { colors } from '../../constants/colors';


interface SearchFieldProps {
  placeholder: string;
  onChangeText: (text: string) => void;
  value: string;
  isfocused: boolean;
  setIsFocused: (isFocused: boolean) => void;
  onSubmitEditing?: () => void;
}

const SearchField = ({
  placeholder = '検索',
  onChangeText = () => { },
  value = '',
  isfocused = false,
  setIsFocused = () => { },
  onSubmitEditing = () => { },
}: SearchFieldProps) => {

  const handleBlur = () => {
    // 少し遅延してからフォーカス状態を変更（他の処理が完了してから）
    setTimeout(() => {
      setIsFocused(false);
    }, 150);
  };

  return (
    <View style={styles.searchContainer}>
      <View style={styles.searchIcon}>
        <Icons.SearchIcon />
      </View>
      <TextInput
        placeholder={placeholder}
        onChangeText={onChangeText}
        value={value}
        onFocus={() => setIsFocused(true)}
        onBlur={handleBlur}
        onSubmitEditing={onSubmitEditing}
        style={styles.searchInput}
        placeholderTextColor={colors.blue40}
        returnKeyType="search"
      />
    </View>
  )
}

export default SearchField;

const styles = StyleSheet.create({
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.blue5,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
    columnGap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.blue40,
  },
  searchIcon: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
