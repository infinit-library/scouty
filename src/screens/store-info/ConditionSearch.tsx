import { View, Text, SafeAreaView, StyleSheet, ScrollView } from 'react-native'
import React, { useEffect, useState } from 'react'
import Header from '../../components/common/Header'
import { colors } from '../../constants/colors'
import SelectArea from '../../components/sections/conditionSearch/SelectArea'
import { SelectList } from 'react-native-dropdown-select-list'
import { Icons } from '../../constants/Icons'
import Hashtag from '../../components/sections/conditionSearch/Hashtag'
import RankTable from '../../components/sections/conditionSearch/RankTable'
import PrimaryButton from '../../components/buttons/primaryButton'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { getConditionListApi, getHashtagListApi, getIndustryListApi } from '../../api/StoreSearchApi'
import Rank from '../../components/sections/conditionSearch/Rank'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'

type RootStackParamList = {
    ConditionResults: {
        stores: string[];
        industry: string;
        selectedTagIds: string[];
        selectedRanks: string[];
        storeCount: number;
        hashtagList: any[];
        selectedAreas: Record<string, boolean>;
    };
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'ConditionResults'>;

const HashData = ['Sample1', 'Sample2', 'SampleSample7', 'Sample3', 'Sample4', 'Sample5'];

const rankData = [1, 2, 3, 4, 5];

const ConditionSearch = () => {
    const navigation = useNavigation<NavigationProp>();

    const [industryList, setIndustryList] = useState<string[]>([]);
    const [hashtagList, setHashtagList] = useState<string[]>([]);
    const [modalVisible, setModalVisible] = useState<boolean>(false);
    const [industry, setIndustry] = useState<string>('');
    const [selectedTagIds, setSelectedTagIds] = useState<string[]>(/* initialSelectedTagIds || */[]);
    const [selectedRanks, setSelectedRanks] = useState<string[]>([]);
    const [stores, setStores] = useState<string[]>([]);
    const [storeCount, setStoreCount] = useState<number>(0);
    const [selectedAreas, setSelectedAreas] = useState<Record<string, boolean>>({});
    const [selectedSubAreaIds, setSelectedSubAreaIds] = useState<string[]>([]);

    const fetchIndustryList = async () => {
        try {
            const res = await getIndustryListApi();
            setIndustryList(res.data);
        } catch (error) {
            console.error('Error fetching industry list:', error);
        }
    };

    const fetchHashtagList = async () => {
        try {
            const res = await getHashtagListApi();
            console.log("res", res)
            setHashtagList(res.data);
        } catch (error) {
            console.error('Error fetching hashtag list:', error);
        }
    };

    useFocusEffect(
        React.useCallback(() => {
            fetchIndustryList();
            fetchHashtagList();
        }, [])
    );

    const fetchStores = async () => {
        try {
            const res = await getConditionListApi({
                industry: industryList.find((item) => item.value === industry)?.key,
                hashtags: selectedTagIds,
                ratings: selectedRanks,
                subAreas: selectedSubAreaIds,
            });
            console.log("res", res);
            setStores(res.data);
            setStoreCount(res.count);
        } catch (error) {
            console.error('Error fetching stores:', error);
        }
    };

    useEffect(() => {
        fetchStores();
    }, [industry, selectedTagIds, selectedRanks, selectedSubAreaIds]);


    const handleSearch = async () => {
        await fetchStores();
        navigation.navigate('ConditionResults', {
            stores,
            industry,
            selectedAreas,
            selectedTagIds,
            selectedRanks,
            storeCount,
            hashtagList
        });
    };

    return (
        <SafeAreaView style={styles.container}>

            {/* header */}
            <Header heading='条件検索' />
            <ScrollView style={styles.contentContainer}>
                <Text style={styles.labelText}>エリア</Text>
                <SelectArea modalVisible={modalVisible} setModalVisible={setModalVisible} selectedAreas={selectedAreas} setSelectedAreas={setSelectedAreas} selectedSubAreaIds={selectedSubAreaIds} setSelectedSubAreaIds={setSelectedSubAreaIds} />

                <View style={styles.industryWrapper}>
                    <View style={styles.industryContainer}>
                        <Text style={styles.labelText}>業種</Text>
                        <SelectList
                            placeholder="業種選択"
                            setSelected={(val) => setIndustry(val)}
                            data={industryList}
                            search={false}
                            arrowicon={
                                <View style={styles.dropdownIcon}>

                                    <Icons.Dropdown />
                                </View>
                            }
                            save="value"
                            dropdownStyles={styles.dropdownStyles}
                            boxStyles={styles.boxStyles}
                            inputStyles={styles.inputStyles}
                            dropdownTextStyles={styles.dropdownTextStyles}
                        />
                    </View>
                </View>


                <View style={styles.hashtagSection}>
                    <Text style={styles.labelText}>ハッシュタグ</Text>
                    <Hashtag tags={hashtagList} setSelectedTagIds={setSelectedTagIds} selectedTagIds={selectedTagIds} />

                    <Text style={styles.labelText}>ランク</Text>
                    <Rank tags={rankData} selectedRanks={selectedRanks} setSelectedRanks={setSelectedRanks} />

                    <Text style={styles.tableText}>ランク表</Text>
                    <RankTable />
                </View>
            </ScrollView>

            <View style={styles.confirmButton}>
                <PrimaryButton
                    text={`検索（該当${storeCount}件）`}
                    onPress={handleSearch}
                    icon={false}
                    iconSource={null}
                    iconSourceRight={null}
                    backgroundColor={colors.primary}
                    borderColor={colors.primary}
                    textColor={colors.white}
                />
            </View>

            {modalVisible && <View style={styles.overlay} />}
        </SafeAreaView>
    )
}

export default ConditionSearch

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: colors.background,
    },
    contentContainer: {
        flex: 1,
        backgroundColor: colors.white,
        paddingHorizontal: 24,
        paddingVertical: 24,
    },
    labelText: {
        fontSize: 14,
        fontWeight: '700',
        marginBottom: 4,
        color: colors.grayAlpha100,
    },
    tableText: {
        fontSize: 12,
        fontWeight: '400',
        marginBottom: 4,
        color: colors.grayAlpha50,
    },
    overlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        zIndex: 9999,
    },
    dropdownStyles:
    {
        position: 'absolute',
        top: 32,
        left: 0,
        right: 0,
        zIndex: 10000,
        backgroundColor: colors.blue5,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.blue5,
        elevation: 10000, // Android用のz-index
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    boxStyles: {
        backgroundColor: colors.blue5,
        borderColor: colors.blue5,
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 10,
        marginBottom: 24,
    },
    inputStyles: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: '500',
        minWidth: 52,
    },
    dropdownTextStyles: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: '500',
    },
    dropdownIcon: {
        width: 16,
        height: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    confirmButton: {
        width: '100%',
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: colors.grayAlpha10,
        paddingHorizontal: 24,
    },
    industryWrapper: {
        zIndex: 9999,
        elevation: 9999,
        position: 'relative',
        marginBottom: 12,
    },
    industryContainer: {
        flexDirection: 'column',
        zIndex: 9999,
        elevation: 9999, // Android用のz-index
    },
    hashtagSection: {
        zIndex: 1, // 低いz-indexで業種プルダウンの下に表示
        elevation: 1, // Android用のz-index
    },
})