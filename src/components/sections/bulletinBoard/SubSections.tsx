import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import React, { useRef, useState } from 'react'
import { colors } from '../../../constants/colors';

interface subSectionProps {
    options: {
        id: number;
        title: string;
    }[]
    selected?: any;
    setSelected?: (option: any) => void;
    showSelectAllButton?: boolean;
    onSelectAll?: () => void;
    selectAllText?: string;
}

const SubSections = ({ 
    options, 
    selected, 
    setSelected, 
    showSelectAllButton = false, 
    onSelectAll, 
    selectAllText = "全選択" 
}: subSectionProps) => {
    const [textWidth, setTextWidth] = useState<number>(0);

    const textRefs = useRef<Array<Text | null>>([]);

    const handlePress = (option: any, index: number) => {
        if (setSelected) {
            setSelected(option);
        }

        // Wait for UI update before measuring
        requestAnimationFrame(() => {
            textRefs.current[index]?.measure((x, y, width) => {
                setTextWidth(width);
            });
        });
    };

    return (
        <View style={styles.container}>
            <View style={styles.tabsContainer}>
                {options.map((option, index) => (
                    <TouchableOpacity
                        key={option.id}
                        onPress={() => handlePress(option, index)}
                        style={styles.textContainer}
                    >
                        <Text
                            onLayout={() => {
                                if (index === selected.id) {
                                    textRefs.current[index]?.measure((x, y, width) => {
                                        setTextWidth(width);
                                    });
                                }
                            }}
                            ref={(el) => {
                                textRefs.current[index] = el;
                            }}
                            style={selected.id === index ? styles.selectedText : styles.text}
                        >
                            {option.title}
                        </Text>
                        {selected.id === index && textWidth > 0 && (
                            <View style={[styles.line, { width: textWidth }]} />
                        )}
                    </TouchableOpacity>
                ))}
            </View>
            
            {showSelectAllButton && onSelectAll && (
                <TouchableOpacity 
                    style={styles.selectAllButton} 
                    onPress={onSelectAll}
                >
                    <Text style={styles.selectAllText}>{selectAllText}</Text>
                </TouchableOpacity>
            )}
        </View>
    )
}

export default SubSections;

const styles = StyleSheet.create({
    container: {
        marginTop: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginHorizontal: 24,
    },
    tabsContainer: {
        flexDirection: 'row',
        columnGap: 16,
        flex: 1,
    },
    text: {
        fontSize: 14,
        fontWeight: 'normal',
        color: colors.grayAlpha60,
    },
    selectedText: {
        fontSize: 14,
        fontWeight: 'bold',
        color: colors.primary,
    },
    line: {
        height: 2,
        borderRadius: 12,
        backgroundColor: colors.primary,
        marginTop: 4,
    },
    textContainer: {
        alignItems: 'center',
        marginBottom: 8,
    },
    selectAllButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: colors.primary,
        borderRadius: 6,
        marginLeft: 8,
    },
    selectAllText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.white,
    },
})