import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  Share,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { AppHeader } from "@/src/components/AppHeader";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLanguage } from "@/src/hooks/useLanguage";

import {
  callPhoneNumber,
  formatDisplayDate,
  toGujarati,
} from "@/src/utils/functions";
import { getAnnouncements } from "@/src/services/announcementServices";

interface AnnouncementParams {
  id?: string;
}

export default function AnnouncementDetailsScreen() {
  const router = useRouter();
  const { t, isGujarati } = useLanguage();
  const params = useLocalSearchParams() as unknown as AnnouncementParams;
  const { id } = params;

  const [announcement, setAnnouncement] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnnouncement = async () => {
      try {
        const response = await getAnnouncements();
        if (response && response.success) {
          const found = response.data.find(
            (a: any) => String(a.id) === String(id),
          );
          setAnnouncement(found);
        }
      } catch (error) {
        console.error("Error fetching announcement details:", error);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchAnnouncement();
    }
  }, [id]);

  const {
    title = "",
    description = "",
    contactNumber = announcement?.contact_number,
    createdAt = announcement?.created_at,
  } = (announcement || {}) as any;

  const displayDate = formatDisplayDate(createdAt);
  const formattedDate = isGujarati ? toGujarati(displayDate) : displayDate;

  const handleCall = async () => {
    if (contactNumber) {
      callPhoneNumber(contactNumber);
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${title}\n\n${description}\n\n- Jai Mataji`,
      });
    } catch (error) {
      console.error("Error sharing:", error);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <AppHeader
        title={t("announcementDetails.title")}
        subtitle={t("announcementDetails.subtitle")}
        showBack={true}
        onBack={() => router.back()}
        rightAction={
          <TouchableOpacity onPress={handleShare} style={styles.shareBtn}>
            <Ionicons name="share-outline" size={22} color="#EA580C" />
          </TouchableOpacity>
        }
      />

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#EA580C" />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {announcement ? (
            <>
              <View style={styles.card}>
                <LinearGradient
                  colors={["#FFF7ED", "#FFFFFF"]}
                  style={styles.headerGradient}
                >
                  <View style={styles.iconContainer}>
                    <MaterialCommunityIcons
                      name="bullhorn-variant"
                      size={20}
                      color="#EA580C"
                    />
                  </View>
                  <View style={styles.headerInfo}>
                    <Text style={styles.title} numberOfLines={2}>
                      {title}
                    </Text>
                    {createdAt && (
                      <View style={styles.dateContainer}>
                        <Ionicons
                          name="calendar-outline"
                          size={14}
                          color="#9A3412"
                        />
                        <Text style={styles.dateText}>{formattedDate}</Text>
                      </View>
                    )}
                  </View>
                </LinearGradient>

                <View style={styles.divider} />

                {/* Content Section */}
                <View style={styles.body}>
                  <Text style={styles.description}>{description}</Text>
                </View>

                {contactNumber && (
                  <TouchableOpacity
                    style={styles.actionButton}
                    activeOpacity={0.8}
                    onPress={handleCall}
                  >
                    <Ionicons name="call-outline" size={20} color="#FFF" />
                    <Text style={styles.actionButtonText}>
                      {t("announcementDetails.contactButton")}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.footer}>
                <Text style={styles.footerText}>{t("common.jaiMataji")}</Text>
              </View>
            </>
          ) : (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{t("announcementDetails.notFound")}</Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FDFCF9",
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: "#64748B",
  },
  shareBtn: {
    padding: 8,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 60,
  },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 20,
    overflow: "hidden",
    elevation: 2,
    shadowColor: "#431407",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05,
    shadowRadius: 15,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  headerGradient: {
    padding: 20,
    alignItems: "center",
    flexDirection: "row",
    columnGap: 10,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: "#FFF",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FFEDD5",
  },
  badge: {
    backgroundColor: "#EA580C",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  badgeText: {
    color: "#FFF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: "#431407",
    lineHeight: 28,
    flexShrink: 1,
    marginBottom: 4,
  },
  headerInfo: {
    flex: 1,
  },
  dateContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  dateText: {
    fontSize: 13,
    color: "#9A3412",
    fontWeight: "600",
  },
  divider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginHorizontal: 24,
  },
  body: {
    padding: 24,
  },
  description: {
    fontSize: 16,
    color: "#334155",
    lineHeight: 28,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#9A3412",
    marginHorizontal: 24,
    marginBottom: 24,
    paddingVertical: 14,
    borderRadius: 16,
    gap: 8,
  },
  actionButtonText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "700",
  },
  footer: {
    marginTop: 32,
    alignItems: "center",
  },
  footerText: {
    fontSize: 14,
    color: "#9A3412",
    fontWeight: "600",
  },
});
