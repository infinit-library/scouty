import React, { useEffect } from 'react';
import { Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SearchField from '../../components/fields/SearchField';
import { colors } from '../../constants/colors';
import SubSections from '../../components/sections/bulletinBoard/SubSections';
import BulletinWrapper from '../../components/sections/bulletinBoard/BulletinWrapper';
import AddBulletin from '../../components/sections/bulletinBoard/AddBulletin';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { getAllBulletinsApi } from '../../api/BulletinApi';


export const options = [
  {
    id: 0,
    title: '全て',
    value: 'all',
  },
  {
    id: 1,
    title: 'お知らせ',
    value: 'notice',
  },
  {
    id: 2,
    title: '相談',
    value: 'consultation',
  },
  {
    id: 3,
    title: '重要',
    value: 'important',
  },
];

export const getTitleByValue = (value: string) => {
  const option = options.find(option => option.value === value);
  return option ? option.title : null;
};

export const getValueByTitle = (title: string) => {
  const option = options.find(option => option.title === title);
  return option ? option.value : null;
};

const BulletinBoard = () => {
  const [search, setSearch] = React.useState<string>('');
  const [loading, setLoading] = React.useState<boolean>(false);
  const [bulletins, setBulletins] = React.useState<any[]>([]);
  const [selectedOption, setSelectedOption] = React.useState<any>(options[0]);
  const navigation = useNavigation();
  const user = useSelector((state: any) => state.user.user);

  const getData = async () => {
    try {
      setLoading(true);
      const res = await getAllBulletinsApi(selectedOption.value, search);
      console.log(res.data);
      setBulletins(res.data);
      setLoading(false);
    } catch (error) {
      setLoading(false);
      console.log(error.response.data);

      if (error.response.data.error === "No bulletins found matching the criteria") {
        setBulletins([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      getData();
    }
      , [selectedOption, search])
  );

  const handleSearch = (text: string) => {
    setSearch(text);
  };
  console.log(bulletins);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.text}>掲示板</Text>

      {/* searchbar */}
      <SearchField
        placeholder='検索'
        onChangeText={handleSearch}
        value={search}
      />

      {/* subsections */}
      <SubSections options={options} selected={selectedOption} setSelected={setSelectedOption} />

      {/* bulletin board list */}
      <BulletinWrapper data={bulletins} loading={loading} />

      <AddBulletin onPress={() => navigation.navigate('AddBulletin')} />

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
  text: {
    fontSize: 24,
    marginBottom: 16,
    fontWeight: 'bold',
    paddingHorizontal: 24,
  },
});

export default BulletinBoard;
