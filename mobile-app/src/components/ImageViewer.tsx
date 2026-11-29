import React, { useEffect, useRef, useState } from "react";
import {
  Modal,
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  useWindowDimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
} from "react-native";
import { Image } from "expo-image";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface ImageViewerProps {
  images: string[];
  visible: boolean;
  initialIndex?: number;
  onClose: () => void;
}

/**
 * Full-screen photo viewer. Swipe left/right between photos; the counter
 * shows the current position. On iOS each photo can also be pinch-zoomed.
 */
export const ImageViewer = ({
  images,
  visible,
  initialIndex = 0,
  onClose,
}: ImageViewerProps) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<string>>(null);
  const [index, setIndex] = useState(initialIndex);

  // Reset to the tapped photo each time the viewer opens.
  useEffect(() => {
    if (visible) setIndex(initialIndex);
  }, [visible, initialIndex]);

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== index) setIndex(next);
  };

  const goTo = (next: number) => {
    if (next < 0 || next >= images.length) return;
    listRef.current?.scrollToIndex({ index: next, animated: true });
    setIndex(next);
  };

  const showArrows = images.length > 1;

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      supportedOrientations={["portrait", "landscape"]}
    >
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <View style={styles.container}>
        <FlatList
          ref={listRef}
          data={images}
          keyExtractor={(uri, i) => `${i}-${uri}`}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={initialIndex}
          getItemLayout={(_, i) => ({
            length: width,
            offset: width * i,
            index: i,
          })}
          onMomentumScrollEnd={onMomentumEnd}
          initialNumToRender={3}
          windowSize={5}
          renderItem={({ item }) => (
            <ScrollView
              style={{ width, height }}
              contentContainerStyle={styles.page}
              maximumZoomScale={Platform.OS === "ios" ? 3 : 1}
              minimumZoomScale={1}
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}
              centerContent
            >
              <Image
                source={{ uri: item }}
                style={{ width, height }}
                contentFit="contain"
                cachePolicy="memory-disk"
                transition={150}
              />
            </ScrollView>
          )}
        />

        {/* Top bar: counter + close */}
        <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
          <Text style={styles.counter}>
            {images.length > 0 ? `${index + 1} / ${images.length}` : ""}
          </Text>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            hitSlop={12}
          >
            <MaterialCommunityIcons name="close" size={26} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Side arrows as an alternative to swiping */}
        {showArrows && index > 0 && (
          <TouchableOpacity
            style={[styles.arrow, styles.arrowLeft]}
            onPress={() => goTo(index - 1)}
            hitSlop={8}
          >
            <MaterialCommunityIcons name="chevron-left" size={32} color="#FFF" />
          </TouchableOpacity>
        )}
        {showArrows && index < images.length - 1 && (
          <TouchableOpacity
            style={[styles.arrow, styles.arrowRight]}
            onPress={() => goTo(index + 1)}
            hitSlop={8}
          >
            <MaterialCommunityIcons
              name="chevron-right"
              size={32}
              color="#FFF"
            />
          </TouchableOpacity>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  page: { flexGrow: 1, justifyContent: "center", alignItems: "center" },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 8,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  counter: { color: "#FFF", fontSize: 15, fontWeight: "700" },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  arrow: {
    position: "absolute",
    top: "50%",
    marginTop: -24,
    width: 44,
    height: 48,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    alignItems: "center",
  },
  arrowLeft: { left: 8 },
  arrowRight: { right: 8 },
});
