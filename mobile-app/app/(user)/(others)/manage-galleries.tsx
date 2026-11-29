import {
  StyleSheet,
  View,
  ScrollView,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { Image } from "expo-image";
import React, { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { router, useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AppHeader } from "@/src/components/AppHeader";
import { Toast } from "@/src/contexts/ToastProvider";
import {
  Gallery,
  deleteGallery,
  getGalleries,
} from "@/src/services/galleryServices";

const MONTH_KEYS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

const ManageGalleriesScreen = () => {
  const { t } = useTranslation();

  const [galleries, setGalleries] = useState<Gallery[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await getGalleries();
      if (response?.success) setGalleries(response.data || []);
    } catch (error: any) {
      Toast.error(error.message || t("common.error"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  // Reload when coming back from the edit screen.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const openEditor = (gallery: Gallery) =>
    router.push({
      pathname: "/(user)/(others)/add-gallery",
      params: { id: String(gallery.id) },
    });

  const confirmDelete = (gallery: Gallery) => {
    Alert.alert(
      t("manageGalleries.deleteTitle"),
      t("manageGalleries.deleteMessage", { title: gallery.title }),
      [
        { text: t("manageGalleries.cancel"), style: "cancel" },
        {
          text: t("manageGalleries.delete"),
          style: "destructive",
          onPress: () => handleDelete(gallery),
        },
      ],
    );
  };

  const handleDelete = async (gallery: Gallery) => {
    try {
      setBusyId(gallery.id);
      await deleteGallery(gallery.id);
      Toast.success(t("manageGalleries.removed"));
      await load();
    } catch (error: any) {
      Toast.error(error.message || t("common.error"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <AppHeader title={t("manageGalleries.header")} showBack />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor="#EA580C"
            colors={["#EA580C"]}
          />
        }
      >
        <Text style={styles.subtitle}>{t("manageGalleries.subtitle")}</Text>

        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push("/(user)/(others)/add-gallery")}
          disabled={busyId !== null}
        >
          <MaterialCommunityIcons name="plus-circle" size={20} color="#EA580C" />
          <Text style={styles.addButtonText}>{t("manageGalleries.add")}</Text>
        </TouchableOpacity>

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#EA580C"
            style={{ marginTop: 40 }}
          />
        ) : galleries.length === 0 ? (
          <View style={styles.empty}>
            <MaterialCommunityIcons
              name="image-off-outline"
              size={40}
              color="#9CA3AF"
            />
            <Text style={styles.emptyText}>{t("manageGalleries.empty")}</Text>
          </View>
        ) : (
          galleries.map((gallery) => (
            <TouchableOpacity
              key={gallery.id}
              style={styles.card}
              activeOpacity={0.8}
              onPress={() => openEditor(gallery)}
              disabled={busyId !== null}
            >
              <Image
                source={{ uri: gallery.images?.[0] }}
                style={styles.thumb}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={200}
              />

              <View style={styles.info}>
                <Text style={styles.title} numberOfLines={2}>
                  {gallery.title}
                </Text>
                <Text style={styles.meta}>
                  {t(`months.${MONTH_KEYS[gallery.month - 1]}`)} {gallery.year}
                  {"  ·  "}
                  {t("manageGalleries.photoCount", {
                    count: gallery.images?.length || 0,
                  })}
                </Text>
              </View>

              {busyId === gallery.id ? (
                <ActivityIndicator size="small" color="#EA580C" />
              ) : (
                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.iconButton}
                    onPress={() => openEditor(gallery)}
                    disabled={busyId !== null}
                  >
                    <MaterialCommunityIcons
                      name="pencil"
                      size={18}
                      color="#2563EB"
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.iconButton}
                    onPress={() => confirmDelete(gallery)}
                    disabled={busyId !== null}
                  >
                    <MaterialCommunityIcons
                      name="trash-can-outline"
                      size={18}
                      color="#EF4444"
                    />
                  </TouchableOpacity>
                </View>
              )}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
};

export default ManageGalleriesScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFF7ED" },
  content: { padding: 20, paddingBottom: 40 },
  subtitle: { fontSize: 13, color: "#78716C", marginBottom: 16 },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#FFEDD5",
    borderStyle: "dashed",
    backgroundColor: "#FFF",
    marginBottom: 20,
  },
  addButtonText: { fontSize: 14, fontWeight: "700", color: "#EA580C" },
  empty: { alignItems: "center", paddingVertical: 48, gap: 12 },
  emptyText: { fontSize: 14, color: "#9CA3AF" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: "#F5F5F4",
  },
  info: { flex: 1, marginHorizontal: 12 },
  title: { fontSize: 14, fontWeight: "700", color: "#431407" },
  meta: { fontSize: 11, color: "#78716C", marginTop: 4 },
  actions: { flexDirection: "row", alignItems: "center", gap: 6 },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#F9FAFB",
    justifyContent: "center",
    alignItems: "center",
  },
});
