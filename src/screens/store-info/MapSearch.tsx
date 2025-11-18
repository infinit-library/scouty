import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Image } from 'react-native';
import React, { useCallback, useEffect, useState } from 'react';
import MapView, { Marker } from 'react-native-maps';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import BackButton from '../../components/buttons/BackButton';
import { colors } from '../../constants/colors';
import { Icons } from '../../constants/Icons';
import { getMapListApi } from '../../api/StoreSearchApi';


const DIMENTIONS = Dimensions.get('window');
const CARD_HEIGHT = 120;
const CARD_WIDTH = DIMENTIONS.width * 0.9;

const MapSearch = () => {
    const navigation = useNavigation();

    const [stores, setStores] = useState([]);
    const [selectedStore, setSelectedStore] = useState(null);
    const [showBookmark, setShowBookmark] = useState(false);
    const [mapRegion, setMapRegion] = useState({
        latitude: 35.701622,       // Tokyo city center
        longitude: 139.6885978,
        latitudeDelta: 0.21,     // Narrower view for mobile screens
        longitudeDelta: 0.108,   // Adjusted for screen aspect ratio
      });


    const getStoresForMapApi = async () => {
        try {
            const res = await getMapListApi();
            setStores(res.data);
        } catch (error) {
            console.error("Error fetching stores for map:", error);
            // Handle error (e.g., show an alert)
        }
    };


    useFocusEffect(
        useCallback(() => {
            getStoresForMapApi();
        }, [])
    );

    const handleMarkerPress = useCallback((store) => {
        setSelectedStore(store);
    }, [mapRegion]);

    const handleMapPress = useCallback(() => {
        // If a store is currently selected, deselect it (hide the bottom card)
        if (selectedStore) {
            setSelectedStore(null);
        }
    }, [selectedStore]);

    const renderCustomMarker = (store) => {
        const isSelected = selectedStore && selectedStore.id === store.id;

        return (
            <Marker
                key={store.id}
                coordinate={{ latitude: store.coordinates[0], longitude: store.coordinates[1] }} // MapView expects [latitude, longitude]
                onPress={() => handleMarkerPress(store)}
                stopPropagation={true} // Prevent event bubbling potentially to the map itself
                zIndex={isSelected ? 99 : 0} // Ensure selected marker is on top
            >
                <View style={styles.customMarkerContainer}>
                    <View style={[styles.markerImageContainer, isSelected ? styles.markerImageContainerSelected : null]}>
                        {store.imageUrl ? (
                            <Image
                                style={styles.markerImage}
                                source={{ uri: store.imageUrl }}
                                onError={(e) => console.error("Failed to load marker image:", e.nativeEvent.error)}
                                fadeDuration={0} // Important for immediate image visibility on selection
                            />
                        ) : (
                            null
                        )}
                    </View>
                    {/* The white tail/pin shape */}
                    <View style={[styles.markerTail, isSelected ? { borderTopColor: colors.primary } : null]}></View>
                </View>
            </Marker>
        );
    };

    const renderBottomCard = () => {
        if (!selectedStore) {
            return (
                <View style={[styles.bottomCardContainer, { alignItems: 'flex-end', right: 20 }]}>
                    <TouchableOpacity style={styles.bookmarkContainer}
                        activeOpacity={0.8}
                        onPress={() => navigation.navigate('BookmarkScreen')}>
                        <Icons.BookmarkActive />
                    </TouchableOpacity>
                </View>
            )
        }
        else {
            return (
                <View style={styles.bottomCardContainer}>
                    <TouchableOpacity
                        style={styles.bottomCard}
                        activeOpacity={0.8}
                        onPress={() => navigation.navigate('StoreDetails', { storeId: selectedStore.id })} // Adjust 'StoreDetailsScreen' to your route name
                    >
                        <View style={styles.bottomCardImageContainer}>
                            {selectedStore.imageUrl ? (
                                <Image
                                    style={styles.bottomCardImage}
                                    source={{ uri: selectedStore.imageUrl }}
                                    onError={(e) => console.error("Failed to load card image:", e.nativeEvent.error)}
                                    fadeDuration={0} // Important for immediate image visibility
                                />
                            ) : (
                                <Icons.Back />
                            )}
                        </View>
                        <View style={styles.bottomCardTextContent}>
                            <Text style={styles.bottomCardStoreName}>{selectedStore.name}</Text>
                        </View>
                        <TouchableOpacity style={styles.bottomCardChatButton}>
                            <Icons.Message />
                        </TouchableOpacity>
                    </TouchableOpacity>
                </View>
            );
        }

    };

    return (
        <View style={styles.container}>
            <MapView
                style={styles.map}
                region={mapRegion}
                onPress={handleMapPress}
                onRegionChangeComplete={setMapRegion}
            >
                {stores.map(store => renderCustomMarker(store))}
            </MapView>

            <View style={styles.backButtonOverlay}>
                <BackButton
                    onPress={() => navigation.goBack()}
                    style={{ backgroundColor: colors.white }}
                />
            </View>

            {renderBottomCard()}
        </View>
    );
};

// Add/Update styles
const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    map: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 0,
        elevation: 0,
    },
    backButtonOverlay: {
        position: 'absolute',
        top: 60,
        left: 20,
        zIndex: 1,
        elevation: 2,
    },

    customMarkerContainer: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    markerImageContainer: {
        width: 32,
        height: 32,
        borderRadius: 20,
        backgroundColor: colors.white,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
        borderWidth: 2,
        borderColor: colors.white,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.22,
        shadowRadius: 2.22,
        elevation: 3,
    },
    markerImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    markerPlaceholder: {
        width: 24,
        height: 24,
        color: colors.grayAlpha60,
    },
    markerTail: {
        width: 0,
        height: 0,
        backgroundColor: 'transparent',
        borderStyle: 'solid',
        borderLeftWidth: 9, // Width of the base of the triangle
        borderRightWidth: 9,
        borderTopWidth: 15, // Height of the triangle
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderTopColor: colors.white,
        marginTop: -2,
    },
    markerImageContainerSelected: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
        width: 32,
        borderWidth: 2,
        height: 32,
        borderRadius: 24,
    },
    markerImageSelected: {
        transform: [{ scale: 0.9 }]
    },
    bookmarkContainer: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: colors.white,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    bottomCardContainer: {
        position: 'absolute',
        bottom: 30,
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 1,
        elevation: 3,
    },
    bottomCard: {
        flexDirection: 'row',
        backgroundColor: colors.white,
        alignItems: 'center',
        borderRadius: 24,
        padding: 16,
        width: CARD_WIDTH,

        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    bottomCardImageContainer: {
        width: 64,
        height: 64,
        borderRadius: 8,
        marginRight: 16,
        backgroundColor: '#eee',
        overflow: 'hidden',
    },
    bottomCardImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    bottomCardTextContent: {
        flex: 1,
        justifyContent: 'center',
    },
    bottomCardStoreName: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.grayAlpha100,

    },
    bottomCardChatButton: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: colors.blue5,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 16,
    }

});


export default MapSearch;