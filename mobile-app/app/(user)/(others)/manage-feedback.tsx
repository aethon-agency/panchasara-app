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
import React, { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import moment from "moment";
import { AppHeader } from "@/src/components/AppHeader";
import { Toast } from "@/src/contexts/ToastProvider";
import { callPhoneNumber } from "@/src/utils/functions";
import {
  Feedback,
  deleteFeedback,
  getFeedbacks,
  setFeedbackRead,
} from "@/src/services/feedbackServices";

const ManageFeedbackScreen = () => {
  const { t } = useTranslation();

  const [items, setItems] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await getFeedbacks());
    } catch (error: any) {
      Toast.error(error.message || t("common.error"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const unreadCount = items.filter((i) => !i.is_read).length;

  const toggleRead = async (item: Feedback) => {
    const next = !item.is_read;
    // Optimistic update; roll back on failure.
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_read: next } : i)),
    );
    try {
      await setFeedbackRead(item.id, next);
    } catch (error: any) {
      Toast.error(error.message || t("common.error"));
      load();
    }
  };

  const confirmDelete = (item: Feedback) => {
    Alert.alert(
      t("manageFeedback.deleteTitle"),
      t("manageFeedback.deleteMessage"),
      [
        { text: t("manageFeedback.cancel"), style: "cancel" },
        {
          text: t("manageFeedback.delete"),
          style: "destructive",
          onPress: async () => {
            try {
              setBusyId(item.id);
              await deleteFeedback(item.id);
              setItems((prev) => prev.filter((i) => i.id !== item.id));
              Toast.success(t("manageFeedback.removed"));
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

  return (
    <View style={{ flex: 1 }}>
      <AppHeader title={t("manageFeedback.header")} showBack />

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
        {!loading && items.length > 0 && (
          <Text style={styles.summary}>
            {t("manageFeedback.summary", {
              total: items.length,
              unread: unreadCount,
            })}
          </Text>
        )}

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#EA580C"
            style={{ marginTop: 40 }}
          />
        ) : items.length === 0 ? (
          <View style={styles.empty}>
            <MaterialCommunityIcons
              name="message-outline"
              size={40}
              color="#9CA3AF"
            />
            <Text style={styles.emptyText}>{t("manageFeedback.empty")}</Text>
          </View>
        ) : (
          items.map((item) => (
            <View
              key={item.id}
              style={[styles.card, !item.is_read && styles.cardUnread]}
            >
              <View style={styles.cardHeader}>
                {!item.is_read && <View style={styles.unreadDot} />}
                <Text style={styles.date}>
                  {moment(item.created_at).format("DD/MM/YYYY, hh:mm A")}
                </Text>
              </View>

              <Text style={styles.message}>{item.message}</Text>

              <View style={styles.cardFooter}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.user_name || t("manageFeedback.unknownUser")}
                  </Text>
                  {item.mobile_number ? (
                    <TouchableOpacity
                      onPress={() => callPhoneNumber(item.mobile_number!)}
                    >
                      <Text style={styles.phone}>{item.mobile_number}</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                {busyId === item.id ? (
                  <ActivityIndicator size="small" color="#EA580C" />
                ) : (
                  <View style={styles.actions}>
                    <TouchableOpacity
                      style={styles.iconButton}
                      onPress={() => toggleRead(item)}
                    >
                      <MaterialCommunityIcons
                        name={
                          item.is_read ? "email-open-outline" : "email-check"
                        }
                        size={18}
                        color="#16A34A"
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.iconButton}
                      onPress={() => confirmDelete(item)}
                    >
                      <MaterialCommunityIcons
                        name="trash-can-outline"
                        size={18}
                        color="#EF4444"
                      />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
              <Text style={styles.actionHint}>
                {item.is_read
                  ? t("manageFeedback.markUnread")
                  : t("manageFeedback.markRead")}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

export default ManageFeedbackScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFF7ED" },
  content: { padding: 20, paddingBottom: 40 },
  summary: { fontSize: 13, color: "#78716C", marginBottom: 12 },
  empty: { alignItems: "center", paddingVertical: 48, gap: 12 },
  emptyText: { fontSize: 14, color: "#9CA3AF" },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
  },
  cardUnread: { borderColor: "#FDBA74", borderWidth: 1.5 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#EA580C",
  },
  date: { marginLeft: "auto", fontSize: 11, color: "#A8A29E" },
  message: {
    fontSize: 14,
    color: "#292524",
    lineHeight: 20,
    marginTop: 10,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F5F5F4",
    paddingTop: 10,
  },
  name: { fontSize: 13, fontWeight: "700", color: "#431407" },
  phone: { fontSize: 12, color: "#2563EB", marginTop: 2 },
  actions: { flexDirection: "row", gap: 8 },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#F9FAFB",
    justifyContent: "center",
    alignItems: "center",
  },
  actionHint: {
    alignSelf: "flex-end",
    fontSize: 10,
    color: "#A8A29E",
    marginTop: 4,
  },
});
