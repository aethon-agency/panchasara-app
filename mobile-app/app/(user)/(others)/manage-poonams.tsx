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
import React, { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { router, useFocusEffect } from "expo-router";
import { MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import { AppHeader } from "@/src/components/AppHeader";
import { Toast } from "@/src/contexts/ToastProvider";
import { deletePoonam, getAllEvents } from "@/src/services/eventServices";
import {
  formatDate,
  formatToHHMM,
  parseEventDate,
  startOfToday,
} from "@/src/utils/functions";

interface PoonamRow {
  id: string;
  title: string;
  event_date: string; // YYYY-MM-DD
  day?: string;
  start_time?: string;
  end_time?: string;
  organizer_name?: string;
  gallery_id?: number | null;
}

const ManagePoonamsScreen = () => {
  const { t } = useTranslation();

  const [events, setEvents] = useState<PoonamRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await getAllEvents();
      if (res?.success) setEvents(res.data || []);
    } catch (error: any) {
      Toast.error(error.message || t("common.error"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  // Reload when coming back from create/edit.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Latest date first, so upcoming and recent events are at the top.
  const sorted = useMemo(
    () =>
      [...events].sort((a, b) =>
        String(b.event_date).localeCompare(String(a.event_date)),
      ),
    [events],
  );

  const today = startOfToday().getTime();

  const confirmDelete = (event: PoonamRow) => {
    Alert.alert(
      t("managePoonams.deleteTitle"),
      t("managePoonams.deleteMessage", {
        title: event.title,
        date: formatDate(event.event_date),
      }),
      [
        { text: t("managePoonams.cancel"), style: "cancel" },
        {
          text: t("managePoonams.delete"),
          style: "destructive",
          onPress: async () => {
            try {
              setBusyId(event.id);
              await deletePoonam(event.id);
              setEvents((prev) => prev.filter((e) => e.id !== event.id));
              Toast.success(t("managePoonams.removed"));
            } catch (error: any) {
              Toast.error(error.message || t("common.error"));
            } finally {
              setBusyId(null);
            }
          },
        },
      ],
    );
  };

  const openEditor = (event: PoonamRow) =>
    router.push({
      pathname: "/(user)/(others)/add-poonam",
      params: { id: String(event.id) },
    });

  return (
    <View style={{ flex: 1 }}>
      <AppHeader title={t("managePoonams.header")} showBack />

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
        <Text style={styles.subtitle}>{t("managePoonams.subtitle")}</Text>

        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push("/(user)/(others)/add-poonam")}
          disabled={busyId !== null}
        >
          <MaterialCommunityIcons name="plus-circle" size={20} color="#EA580C" />
          <Text style={styles.addButtonText}>{t("managePoonams.add")}</Text>
        </TouchableOpacity>

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#EA580C"
            style={{ marginTop: 40 }}
          />
        ) : sorted.length === 0 ? (
          <View style={styles.empty}>
            <MaterialCommunityIcons
              name="calendar-blank-outline"
              size={40}
              color="#9CA3AF"
            />
            <Text style={styles.emptyText}>{t("managePoonams.empty")}</Text>
          </View>
        ) : (
          sorted.map((event) => {
            const isPast =
              parseEventDate(event.event_date).getTime() < today;
            return (
              <TouchableOpacity
                key={event.id}
                style={styles.card}
                activeOpacity={0.8}
                onPress={() => openEditor(event)}
                disabled={busyId !== null}
              >
                <View style={[styles.dateBox, isPast && styles.dateBoxPast]}>
                  <MaterialCommunityIcons
                    name="calendar-month"
                    size={20}
                    color={isPast ? "#A8A29E" : "#EA580C"}
                  />
                  <Text style={[styles.dateText, isPast && styles.pastText]}>
                    {formatDate(event.event_date)}
                  </Text>
                </View>

                <View style={styles.info}>
                  <Text style={styles.title} numberOfLines={1}>
                    {event.title}
                  </Text>
                  {event.organizer_name ? (
                    <Text style={styles.meta} numberOfLines={1}>
                      {event.organizer_name}
                    </Text>
                  ) : null}
                  <View style={styles.tagRow}>
                    {event.start_time ? (
                      <Text style={styles.time}>
                        {formatToHHMM(event.start_time)}
                        {event.end_time
                          ? ` - ${formatToHHMM(event.end_time)}`
                          : ""}
                      </Text>
                    ) : null}
                    {event.gallery_id ? (
                      <View style={styles.galleryTag}>
                        <Ionicons name="images" size={11} color="#15803D" />
                        <Text style={styles.galleryTagText}>
                          {t("managePoonams.albumLinked")}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                {busyId === event.id ? (
                  <ActivityIndicator size="small" color="#EA580C" />
                ) : (
                  <View style={styles.actions}>
                    <TouchableOpacity
                      style={styles.iconButton}
                      onPress={() => openEditor(event)}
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
                      onPress={() => confirmDelete(event)}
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
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

export default ManagePoonamsScreen;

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
  dateBox: {
    width: 76,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: "#FFEDD5",
    alignItems: "center",
    gap: 2,
  },
  dateBoxPast: { backgroundColor: "#F5F5F4" },
  dateText: { fontSize: 11, fontWeight: "800", color: "#9A3412" },
  pastText: { color: "#A8A29E" },
  info: { flex: 1, marginHorizontal: 12 },
  title: { fontSize: 15, fontWeight: "800", color: "#431407" },
  meta: { fontSize: 12, color: "#78716C", marginTop: 2 },
  tagRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  time: { fontSize: 11, color: "#A8A29E", fontWeight: "600" },
  galleryTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: "#DCFCE7",
  },
  galleryTagText: { fontSize: 10, fontWeight: "800", color: "#15803D" },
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
