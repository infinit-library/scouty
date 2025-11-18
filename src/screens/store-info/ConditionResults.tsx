import { SafeAreaView, StyleSheet } from 'react-native'
import React, { useState } from 'react'
import Header from '../../components/common/Header'
import { colors } from '../../constants/colors'
import SearchCondition from '../../components/sections/conditionResults/SearchCondition'
import ResultsWrapper from '../../components/sections/conditionResults/ResultsWrapper'
import { useRoute } from '@react-navigation/native'


const ConditionResults = () => {

    const route = useRoute()
    const { stores,industry,
        selectedTagIds,
        selectedRanks,
        storeCount,hashtagList,selectedAreas } = route.params

    return (
        <SafeAreaView style={styles.container}>

            {/* header */}
            <Header heading='条件検索結果' />

            <SearchCondition
                industry={industry}
                selectedTagIds={selectedTagIds}
                selectedRanks={selectedRanks}
                hashtagList={hashtagList}
                selectedAreas={selectedAreas}
            />

            <ResultsWrapper
                data={stores}
                loading={false}
            />

        </SafeAreaView>
    )
}

export default ConditionResults

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: colors.background,
    },
})