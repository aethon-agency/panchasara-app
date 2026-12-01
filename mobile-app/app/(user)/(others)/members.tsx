import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AppHeader } from "@/src/components/AppHeader";
import { Toast } from "@/src/contexts/ToastProvider";
import { Member, getMembers } from "@/src/services/userServices";
import {
  callPhoneNumber,
  formatDisplayDate,
  getInitials,
} from "@/src/utils/functions";

const fullName = (m: Member) =>
  [m.firstName, m.middleName, m.lastName].filter(Boolean).join(" ");

export default function MembersScreen() {
  const { t } = useTranslation();
  const [members, setMembers] = useState<Member[]>([]);
  const [viewerIsAdmin, setViewerIsAdmin] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await getMembers();
      if (res?.success) {
        setMembers(res.data || []);
        setViewerIsAdmin(Boolean(res.viewerIsAdmin));
      }
    } catch (error: any) {
      Toast.error(error.message || t("common.error"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  // Match on name, location, or (for admins) mobile number.
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) =>
      [fullName(m), m.location, m.mobileNumber]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }, [members, query]);

  const renderItem = ({ item }: { item: Member }) => (
    <View style={styles.card}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{getInitials(fullName(item))}</Text>
      </View>

      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {fullName(item)}
          </Text>
          {item.isAdmin && (
            <View style={styles.adminTag}>
              <Text style={styles.adminTagText}>{t("members.admin")}</Text>
            </View>
          )}
        </View>
        {item.location ? (
          <View style={styles.metaRow}>
            <MaterialCommunityIcons
              name="map-marker-outline"
              size={13}
              color="#9A3412"
            />
            <Text style={styles.meta} numberOfLines={1}>
              {item.location}
            </Text>
          </View>
        ) : null}
        {item.joinedAt ? (
          <Text style={styles.joined}>
            {t("members.joined", { date: formatDisplayDate(item.joinedAt) })}
          </Text>
        ) : null}
      </View>

      {viewerIsAdmin && item.mobileNumber ? (
        <TouchableOpacity
          style={styles.callButton}
          onPress={() => callPhoneNumber(item.mobileNumber!)}
          hitSlop={6}
        >
          <MaterialCommunityIcons name="phone" size={18} color="#16A34A" />
        </TouchableOpacity>
      ) : null}
    </View>
  );

  return (
    <View style={styles.container}>
      <AppHeader
        title={t("members.title")}
        subtitle={t("members.subtitle")}
        showBack
      />

      <View style={styles.searchWrap}>
        <MaterialCommunityIcons name="magnify" size={20} color="#A8A29E" />
        <TextInput
          style={styles.searchInput}
          placeholder={t("members.search")}
          placeholderTextColor="#A8A29E"
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
        />
        {query ? (
          <TouchableOpacity onPress={() => setQuery("")} hitSlop={8}>
            <MaterialCommunityIcons
              name="close-circle"
              size={18}
              color="#A8A29E"
            />
          </TouchableOpacity>
        ) : null}
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#EA580C"
          style={{ marginTop: 40 }}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(m) => String(m.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <Text style={styles.count}>
              {query
                ? t("members.countFiltered", {
                    shown: filtered.length,
                    total: members.length,
                  })
                : t("members.count", { total: members.length })}
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons
                name="account-search-outline"
                size={40}
                color="#9CA3AF"
              />
              <Text style={styles.emptyText}>{t("members.empty")}</Text>
            </View>
          }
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
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FCF9F1" },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#FFEDD5",
  },
  searchInput: { flex: 1, fontSize: 14, color: "#431407", paddingVertical: 0 },
  list: { padding: 16, paddingBottom: 40 },
  count: {
    fontSize: 12,
    fontWeight: "700",
    color: "#9A3412",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#FFEDD5",
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#FFEDD5",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: { fontSize: 16, fontWeight: "800", color: "#EA580C" },
  info: { flex: 1 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  name: { flexShrink: 1, fontSize: 15, fontWeight: "700", color: "#431407" },
  adminTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: "#EA580C",
  },
  adminTagText: { fontSize: 10, fontWeight: "800", color: "#FFF" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 3 },
  meta: { fontSize: 12, color: "#9A3412", flexShrink: 1 },
  joined: { fontSize: 11, color: "#A8A29E", marginTop: 3 },
  callButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#DCFCE7",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  empty: { alignItems: "center", paddingVertical: 48, gap: 12 },
  emptyText: { fontSize: 14, color: "#9CA3AF" },
});
