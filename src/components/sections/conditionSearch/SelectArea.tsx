import { View, Text, TouchableOpacity, StyleSheet, Modal, ScrollView, } from 'react-native'
import React, { useEffect, useState } from 'react'
import { Icons } from '../../../constants/Icons'
import { colors } from '../../../constants/colors'
import PrimaryButton from '../../buttons/primaryButton'
import { getAreaApi } from '../../../api/AreaAPis'

interface SubArea {
    id: string;
    name: string;
}

interface Area {
    id: string;
    area: string;
    subAreas: SubArea[];
}



interface SelectAreaProps {
    modalVisible: boolean;
    setModalVisible: (visible: boolean) => void;
    selectedAreas: Record<string, boolean>;
    setSelectedAreas: (areas: Record<string, boolean>) => void;
    selectedSubAreaIds: string[];
    setSelectedSubAreaIds: (ids: string[]) => void;
}

const SelectArea = ({ modalVisible, setModalVisible, selectedAreas, setSelectedAreas, selectedSubAreaIds, setSelectedSubAreaIds }: SelectAreaProps) => {
    const [expandedAreas, setExpandedAreas] = useState<Record<string, boolean>>({});
    const [citySelected, setCitySelected] = useState<Record<string, boolean>>({});
    const [areas, setAreas] = useState<Area[]>([]);



    useEffect(() => {
        const fetchArea = async () => {
            const res = await getAreaApi();
            console.log("res", res.data.areas);
            setAreas(res.data.areas);
        }
        fetchArea();
    }, []);

    const handleSelection = () => {
        setModalVisible(true);
    }

    useEffect(() => {
        // Update citySelected state whenever selectedAreas changes
        const newCitySelected: Record<string, boolean> = {};
        areas.forEach(area => {
            const cityKey = area.area.toLowerCase();
            // If subAreas is empty, set to false instead of true
            if (area.subAreas.length === 0) {
                newCitySelected[cityKey] = false;
            } else {
                const allAreasSelected = area.subAreas.every(subArea => {
                    return selectedAreas[`${cityKey}-${subArea.name}`];
                });
                newCitySelected[cityKey] = allAreasSelected;
            }
        });
        setCitySelected(newCitySelected);
    }, [selectedAreas, areas]);

    const toggleAreaExpansion = (cityKey: string) => {
        const isCurrentlyExpanded = expandedAreas[cityKey];
        setExpandedAreas({
            ...expandedAreas,
            [cityKey]: !isCurrentlyExpanded,
        });
    };

    const toggleAreaSelection = (cityKey: string, areaName: string, subAreaId: string) => {
        const areaId = `${cityKey}-${areaName}`;
        const isCurrentlySelected = selectedAreas[areaId];
        
        // Update selected areas
        setSelectedAreas({
            ...selectedAreas,
            [areaId]: !isCurrentlySelected,
        });

        // Update selected subArea IDs
        if (!isCurrentlySelected) {
            setSelectedSubAreaIds([...selectedSubAreaIds, subAreaId]);
        } else {
            setSelectedSubAreaIds(selectedSubAreaIds.filter(id => id !== subAreaId));
        }
    };

    const toggleCitySelection = (cityKey: string) => {
        const isCityCurrentlySelected = citySelected[cityKey];
        const newSelectedAreas = { ...selectedAreas };
        const area = areas.find(a => a.area.toLowerCase() === cityKey);

        if (area) {
            const newSelectedSubAreaIds = [...selectedSubAreaIds];
            
            area.subAreas.forEach(subArea => {
                const areaId = `${cityKey}-${subArea.name}`;
                newSelectedAreas[areaId] = !isCityCurrentlySelected;
                
                if (!isCityCurrentlySelected) {
                    newSelectedSubAreaIds.push(subArea.id);
                } else {
                    const index = newSelectedSubAreaIds.indexOf(subArea.id);
                    if (index > -1) {
                        newSelectedSubAreaIds.splice(index, 1);
                    }
                }
            });
            
            setSelectedAreas(newSelectedAreas);
            setSelectedSubAreaIds(newSelectedSubAreaIds);
        }
    };

    const handleClearSelection = () => {
        setSelectedAreas({});
        setCitySelected({});
        setSelectedSubAreaIds([]);
    };

    const renderAreaList = (cityKey: string, subAreas: SubArea[]) => {
        if (!expandedAreas[cityKey]) {
            return null;
        }
        return subAreas.map((subArea) => {
            const areaId = `${cityKey}-${subArea.name}`;
            return (
                <TouchableOpacity
                    key={subArea.id}
                    style={styles.listItem}
                    onPress={() => toggleAreaSelection(cityKey, subArea.name, subArea.id)}
                >
                    <View style={styles.checkboxContainer}>
                        <View style={[styles.checkbox, selectedAreas[areaId] && styles.checkboxSelected]}>
                            {selectedAreas[areaId] && <Icons.Tic />}
                        </View>
                    </View>
                    <Text style={styles.listItemText}>{subArea.name}</Text>
                </TouchableOpacity>
            );
        });
    };

    const getSelectedAreasText = () => {
        if (Object.entries(selectedAreas).length === 0) {
            return 'エリアを選択';
        }

        const selectedCities: string[] = [];
        const individualAreas: string[] = [];

        areas.forEach(area => {
            const cityKey = area.area.toLowerCase();
            const cityName = area.area.split('(')[0].trim();
            
            // Check if all areas in the city are selected
            if (area.subAreas.every(subArea => selectedAreas[`${cityKey}-${subArea.name}`])) {
                selectedCities.push(cityName);
            } else {
                // Add individual selected areas
                area.subAreas.forEach(subArea => {
                    if (selectedAreas[`${cityKey}-${subArea.name}`]) {
                        individualAreas.push(`${cityName} ${subArea.name}`);
                    }
                });
            }
        });

        return [...selectedCities, ...individualAreas].join(', ');
    };

    return (
        <View>
            <TouchableOpacity
                activeOpacity={0.9}
                style={styles.boxStyles}
                onPress={handleSelection}
            >
                <Text style={styles.inputStyles} numberOfLines={1}>
                    {getSelectedAreasText()}
                </Text>
                <View style={styles.dropdownIcon}>
                    <Icons.Dropdown />
                </View>
            </TouchableOpacity>

            <Modal
                animationType="slide"
                transparent
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalheader}>
                            <Text style={styles.heading}>エリア</Text>
                            <TouchableOpacity onPress={handleClearSelection}>
                                <Text style={styles.clearButton}>クリア</Text>
                            </TouchableOpacity>
                        </View>
                        <ScrollView style={styles.scrollArea}>
                            {areas.map((area) => {
                                const cityKey = area.area.toLowerCase();
                                const hasSubAreas = area.subAreas.length > 0;
                                return (
                                    <View key={area.id}>
                                        <TouchableOpacity
                                            style={styles.cityItem}
                                            onPress={() => toggleAreaExpansion(cityKey)}
                                            disabled={!hasSubAreas}
                                        >
                                            <View style={styles.checkboxContainer}>
                                                <TouchableOpacity 
                                                    style={[
                                                        styles.checkbox, 
                                                        citySelected[cityKey] && styles.checkboxSelected,
                                                        !hasSubAreas && styles.checkboxDisabled
                                                    ]}
                                                    onPress={() => hasSubAreas && toggleCitySelection(cityKey)}
                                                    disabled={!hasSubAreas}
                                                >
                                                    {citySelected[cityKey] && <Icons.Tic />}
                                                </TouchableOpacity>
                                            </View>
                                            <Text style={[
                                                styles.cityItemText,
                                                !hasSubAreas && styles.disabledText
                                            ]}>
                                                {area.area.split('(')[0].trim()}
                                            </Text>
                                            <View style={{ transform: [{ rotate: expandedAreas[cityKey] ? '180deg' : '0deg' }] }}>
                                                <Icons.GrayChevron />
                                            </View>
                                        </TouchableOpacity>
                                        {renderAreaList(cityKey, area.subAreas)}
                                    </View>
                                );
                            })}
                        </ScrollView>

                        <View style={styles.confirmButton}>
                            <PrimaryButton
                                text="確定"
                                onPress={() => setModalVisible(false)}
                                icon={false}
                                iconSource={null}
                                iconSourceRight={null}
                                backgroundColor={colors.primary}
                                borderColor={colors.primary}
                                textColor={colors.white}
                            />
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

export default SelectArea

const styles = StyleSheet.create({
    boxStyles: {
        backgroundColor: colors.blue5,
        borderColor: colors.blue5,
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 24,
    },
    inputStyles: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: '500',
        minWidth: 52,
    },
    dropdownIcon: {
        width: 16,
        height: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.comment,
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        paddingVertical: 16,
        maxHeight: '90%',
        minHeight: '90%',
    },
    modalheader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: 16,
        paddingHorizontal: 24,
    },
    heading: {
        fontSize: 20,
        fontWeight: '700',
        color: colors.grayAlpha100,
    },
    clearButton: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.primary,
    },
    scrollArea: {
        paddingHorizontal: 16,
    },
    cityItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    cityItemText: {
        fontSize: 14,
        fontWeight: '500',
        marginLeft: 10,
        color: colors.grayAlpha100,
        flex: 1,
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingLeft: 20, // Indent for sub-items
    },
    listItemText: {
        fontSize: 16,
        marginLeft: 10,
        flex: 1,
    },
    checkboxContainer: {
        width: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkbox: {
        width: 20,
        height: 20,
        borderWidth: 2,
        borderColor: colors.grayAlpha20,
        borderRadius: 4,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkboxSelected: {
        backgroundColor: colors.blue70,
        borderColor: colors.blue70,
    },
    checkboxDisabled: {
        backgroundColor: colors.grayAlpha10,
        borderColor: colors.grayAlpha20,
    },
    disabledText: {
        color: colors.grayAlpha40,
    },
    confirmButton: {
        width: '100%',
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: colors.grayAlpha10,
        paddingHorizontal: 24,
    },
    confirmButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
})