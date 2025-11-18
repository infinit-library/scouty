import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SearchField from '../../components/fields/SearchField';
import SubSections from '../../components/sections/bulletinBoard/SubSections';
import { colors } from '../../constants/colors';
import MemoWrapper from '../../components/sections/memo/MemoWrapper';
import AddBulletin from '../../components/sections/bulletinBoard/AddBulletin';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { getAllMemosApi } from '../../api/MemoApi';
import BackButton from '../../components/buttons/BackButton';
import { getLocalMemos, LocalMemo } from '../../utils/localStorage';

const options = [
  {
    id: 0,
    title: 'すべて',
  },
  {
    id: 1,
    title: 'お気に入り',
  },
];

const Memo = () => {
  const route = useRoute();
  const navigation = useNavigation();

  // option login route parameter
  const login = route.params?.login as boolean;
  const [selectedOption, setSelectedOption] = React.useState<any>(options[0]);
  const [search, setSearch] = React.useState<string>('');
  const [loading, setLoading] = React.useState<boolean>(false);
  const [memos, setMemos] = React.useState<LocalMemo[]>([]);
  const [isFocused, setIsFocused] = React.useState<boolean>(false);

  const getData = async () => {
    try {
      setLoading(true);
      
      if (login) {
        // Get memos from localStorage
        const localMemos = await getLocalMemos();
        const filteredMemos = localMemos.filter(memo => {
          const matchesSearch = memo.title.toLowerCase().includes(search.toLowerCase()) ||
                              memo.content.some(item => item.content.toLowerCase().includes(search.toLowerCase()));
          const matchesFavorite = selectedOption.title === 'お気に入り' ? memo.bookmark : true;
          return matchesSearch && matchesFavorite;
        });
        setMemos(filteredMemos);
      } else {
        // Real API call for normal mode
        const res = await getAllMemosApi(selectedOption.title === 'お気に入り' ? true : false, search);
        setMemos(res.data);
      }
    } catch (error: any) {
      if (error?.response?.data?.error === "No memos found") {
        setMemos([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      getData();
    }, [selectedOption, search])
  );

  const handleSearch = (text: string) => {
    setSearch(text);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerContainer}>
        {
          login &&
          <BackButton
            onPress={() => {
              navigation.goBack();
            }}
          />
        }
        <Text style={styles.text}>メモ</Text>
      </View>

      {/* searchbar */}
      <SearchField
        placeholder='検索'
        onChangeText={handleSearch}
        value={search}
        isfocused={isFocused}
        setIsFocused={setIsFocused}
      />

      {/* subsections */}
      <SubSections options={options} selected={selectedOption} setSelected={setSelectedOption} />

      <MemoWrapper data={memos} loading={loading} setData={setMemos} login={login} />

      <AddBulletin onPress={() => navigation.navigate('AddMemo', { login })} />

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    flex: 1,
    flexDirection: 'column',
    backgroundColor: colors.background,
  },
  headerContainer: {
    marginBottom: 16,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 8,
  },
  text: {
    fontSize: 24,
    fontWeight: 'bold',
  },
});

export default Memo;
