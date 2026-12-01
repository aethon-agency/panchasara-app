import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Share,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { AppHeader } from "@/src/components/AppHeader";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { MandirEvent } from "@/src/constants/types";
import { useLanguage } from "@/src/hooks/useLanguage";
import {
  formatDate,
  handleShare,
  toGujarati,
  formatToHHMM,
  parseEventDate,
  startOfToday,
} from "@/src/utils/functions";
import { Image } from "expo-image";
import { getEventById } from "@/src/services/eventServices";
import { Gallery } from "@/src/services/galleryServices";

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

export default function EventDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { t, isGujarati } = useLanguage();
  const [event, setEvent] = useState<MandirEvent | null>(null);
  const [loading, setLoading] = useState(true);
  // Gallery album linked to this event by an admin (Admin → Manage Poonam).
  const [linkedGallery, setLinkedGallery] = useState<Gallery | null>(null);

  useEffect(() => {
    if (id && typeof id === "string") {
      fetchEventDetails(id);
    }
  }, [id]);

  const fetchEventDetails = async (eventId: string) => {
    try {
      setLoading(true);
      const response = await getEventById(eventId);
      if (response.success && response.data) {
        const item = response.data;
        setEvent({
          id: item.id,
          type: item.type,
          title: item.title,
          date: formatDate(item.event_date),
          day: item.day,
          startTime: item.start_time,
          endTime: item.end_time,
          description: item.description,
          location: item.location,
          organizerName: item.organizer_name,
        });
        setLinkedGallery(item.gallery || null);
      }
    } catch (error) {
      console.error("Failed to fetch event details:", error);
    } finally {
      setLoading(false);
    }
  };

  const albumDate = (g: Gallery) =>
    `${t(`months.${MONTH_KEYS[g.month - 1]}`)} ${g.year}`;

  const openGallery = () => {
    if (!linkedGallery) return;
    router.push({
      pathname: "/(user)/(gallery)/details",
      params: {
        id: String(linkedGallery.id),
        title: linkedGallery.title,
        date: albumDate(linkedGallery),
      },
    } as any);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color="#EA580C" />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.errorContainer}>
        <Text>{t("eventDetails.errorNotFound")}</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButtonText}>
            {t("eventDetails.errorGoBack")}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Past events (before today) use past-tense wording instead of invitation
  // wording, so opening one from History reads correctly.
  const isPast =
    parseEventDate(event.date).getTime() < startOfToday().getTime();

  const getEventLabel = (type: string) => {
    switch (type) {
      case "poonam":
        return t("events.badges.poonam");
      case "havan":
        return t("events.badges.havan");
      default:
        return t("events.badges.poonam");
    }
  };

  const handleShareClick = async () => {
    const shareTitle = `${getEventLabel(event.type)} - ${t("eventDetails.title")}`;
    const shareMessage = `જય ભવાની માં\n\n${isPast ? "ભોજન પ્રસાદ કાર્યક્રમ" : "ભોજન પ્રસાદ આમંત્રણ"}\n\nસહર્ષ પરિવારજનોને જણાવવાનું કે ${event.title} નો કાર્યક્રમ તા. ${isGujarati ? toGujarati(event.date) : event.date}, ${t(`days.${event.day.toLowerCase()}`, { lng: "gu" })} ના રોજ રાબેતા મુજબ ${isPast ? "યોજાયો હતો" : "છે"}, જેના ભોજન પ્રસાદના દાતા "${event.organizerName}" ${isPast ? "રહ્યા હતા" : "રહેશે"}.\n\n${event?.description ? event?.description : ""}\n\nસ્થળ: ${event.location}\nસમય: ${formatToHHMM(event.startTime)} - ${formatToHHMM(event.endTime)}\n\n${isPast ? "— કાર્યક્રમ સંપન્ન થયો —" : "— બધા જોડાવા માટે સ્વાગત છે"}`;
    handleShare(shareTitle, shareMessage);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <AppHeader
        title={
          getEventLabel(event.type).toUpperCase() +
          " - " +
          (isPast ? t("eventDetails.titlePast") : t("eventDetails.title"))
        }
        showBack={true}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={["#FFFBEB", "#FEF3C7", "#FFFBEB"]}
          style={styles.invitationCard}
        >
          <MaterialCommunityIcons
            name="flower-tulip"
            size={24}
            color="#EA580C"
            style={styles.topLeftIcon}
          />
          <MaterialCommunityIcons
            name="flower-tulip"
            size={24}
            color="#EA580C"
            style={styles.topRightIcon}
          />
          <MaterialCommunityIcons
            name="flower-tulip"
            size={24}
            color="#EA580C"
            style={styles.bottomLeftIcon}
          />
          <MaterialCommunityIcons
            name="flower-tulip"
            size={24}
            color="#EA580C"
            style={styles.bottomRightIcon}
          />

          {/* Invitation Header */}
          <View style={styles.headerDecoration}>
            <View style={styles.decorationLine} />
            <MaterialCommunityIcons name="om" size={32} color="#EA580C" />
            <View style={styles.decorationLine} />
          </View>

          <Text style={styles.invitationHeaderTitle}>
            {t("eventDetails.headerTitle")}
          </Text>

          {/* Event Title */}
          <View style={styles.titleSection}>
            <Text style={styles.eventTitle}>{event.title}</Text>
          </View>

          {/* Save the Date Section */}
          <View style={styles.divider} />

          {/* Date & Time Section */}
          <View style={styles.dateTimeSection}>
            <Text style={styles.dateTimeLabel}>
              {t("eventDetails.dateTimeLabel")}
            </Text>
            {/* Date */}
            <View style={styles.infoBlock}>
              <Ionicons name="calendar" size={22} color="#B45309" />
              <View style={styles.dateContainer}>
                <Text style={styles.infoText}>
                  {isGujarati ? toGujarati(event.date) : event.date} -
                </Text>
                <Text style={styles.dayText}>
                  {t(`days.${event.day.toLowerCase()}`)}
                </Text>
              </View>
            </View>

            <View style={styles.dateContainer}>
              <Ionicons name="time" size={22} color="#B45309" />
              <Text style={styles.timeText}>
                {formatToHHMM(event.startTime)} - {formatToHHMM(event.endTime)}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.messageContainer}>
            <Text style={styles.gujaratiTitle}>
              {isPast ? "ભોજન પ્રસાદ કાર્યક્રમ" : "ભોજન પ્રસાદ આમંત્રણ"}
            </Text>
            <Text style={styles.gujaratiMessage}>
              સહર્ષ પરિવારજનોને જણાવવાનું કે{" "}
              <Text style={styles.donorName}>{event.title}</Text> નો કાર્યક્રમ
              તા.{" "}
              <Text style={styles.donorName}>
                {toGujarati(event.date)},{" "}
                {t(`days.${event.day.toLowerCase()}`, { lng: "gu" })}
              </Text>{" "}
              ના રોજ રાબેતા મુજબ {isPast ? "યોજાયો હતો" : "છે"}, જેના ભોજન
              પ્રસાદના દાતા{"\n"}
              <Text style={styles.donorName}>“{event.organizerName}”</Text>{" "}
              {isPast ? "રહ્યા હતા." : "રહેશે."}
            </Text>
          </View>

          <View style={styles.divider} />
          {event?.description && (
            <>
              <Text style={styles.gujaratiMessage}>{event?.description}</Text>
              <View style={styles.divider} />
            </>
          )}

          <View style={styles.venueSection}>
            <Ionicons name="location" size={20} color="#EA580C" />
            <Text style={styles.venueLabel}>
              {t("eventDetails.venueLabel")} :
            </Text>
            <Text style={styles.venueValue}>{event.location}</Text>
          </View>

          <View style={styles.divider} />

          <Text style={styles.welcomeNote}>
            {isPast
              ? t("eventDetails.welcomeNotePast")
              : t("eventDetails.welcomeNote")}
          </Text>
        </LinearGradient>

        {/* Linked gallery album */}
        {linkedGallery && (
          <TouchableOpacity
            style={styles.galleryCard}
            activeOpacity={0.85}
            onPress={openGallery}
          >
            <Image
              source={{ uri: linkedGallery.images?.[0] }}
              style={styles.galleryThumb}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
            <View style={styles.galleryInfo}>
              <Text style={styles.galleryLabel}>
                {t("eventDetails.viewGallery")}
              </Text>
              <Text style={styles.galleryTitle} numberOfLines={1}>
                {linkedGallery.title}
              </Text>
              <Text style={styles.galleryMeta}>
                {albumDate(linkedGallery)} •{" "}
                {t("eventDetails.photoCount", {
                  count: linkedGallery.images?.length || 0,
                })}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color="#EA580C" />
          </TouchableOpacity>
        )}

        {/* Action Buttons */}
        <View style={styles.actionSection}>
          <TouchableOpacity
            style={styles.shareButton}
            onPress={handleShareClick}
          >
            <Ionicons name="share-social-outline" size={20} color="#EA580C" />
            <Text style={styles.shareButtonText}>
              {t("eventDetails.shareButton")}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>{t("eventDetails.footerText")}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FCF9F1",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FCF9F1",
  },
  invitationCard: {
    backgroundColor: "#FFF",
    borderRadius: 30,
    padding: 30,
    paddingTop: 10,
    marginTop: 10,
    paddingBottom: 20,
    borderWidth: 2,
    borderColor: "#FDE68A",
    elevation: 8,
    shadowColor: "#92400E",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    alignItems: "center",
    position: "relative",
  },
  topLeftIcon: { position: "absolute", top: 15, left: 15, opacity: 0.6 },
  topRightIcon: { position: "absolute", top: 15, right: 15, opacity: 0.6 },
  bottomLeftIcon: { position: "absolute", bottom: 15, left: 15, opacity: 0.6 },
  bottomRightIcon: {
    position: "absolute",
    bottom: 15,
    right: 15,
    opacity: 0.6,
  },

  headerDecoration: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginBottom: 15,
    gap: 15,
  },
  decorationLine: {
    height: 1.5,
    flex: 1,
    backgroundColor: "#FDE68A",
  },
  invitationHeaderTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: "#9A3412",
    fontFamily: "System",
    letterSpacing: 0.5,
  },
  titleSection: {
    alignItems: "center",
    marginTop: 10,
    flexDirection: "row",
    columnGap: 10,
  },
  eventTitle: {
    fontSize: 32,
    fontWeight: "900",
    color: "#431407",
    textAlign: "center",
  },
  typeBadge: {
    backgroundColor: "#EA580C",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  typeBadgeText: {
    color: "#FFF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  divider: {
    width: "80%",
    height: 1,
    backgroundColor: "#FDE68A",
    marginVertical: 15,
  },
  dateTimeSection: {
    alignItems: "center",
    gap: 8,
    marginVertical: 5,
  },
  dateTimeLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#94A3B8",
    letterSpacing: 2,
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
  },
  infoTextDate: {
    fontSize: 28,
    fontWeight: "900",
    color: "#431407",
    lineHeight: 34,
  },
  dayTextLarge: {
    fontSize: 16,
    fontWeight: "700",
    color: "#9A3412",
    marginTop: 2,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFF7ED",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginTop: 4,
  },
  timeTextSmall: {
    fontSize: 13,
    fontWeight: "700",
    color: "#64748B",
  },
  venueSection: {
    alignItems: "center",
    flexDirection: "row",
    columnGap: 10,
  },
  venueLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 2,
    marginTop: 5,
  },
  venueValue: {
    fontSize: 18,
    fontWeight: "800",
    color: "#431407",
    textAlign: "center",
    marginTop: 4,
  },
  messageContainer: {
    marginTop: 20,
    alignItems: "center",
  },
  gujaratiTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: "#431407",
    marginBottom: 12,
    textDecorationLine: "underline",
  },
  gujaratiMessage: {
    fontSize: 18,
    color: "#431407",
    lineHeight: 32,
    textAlign: "center",
    fontWeight: "600",
  },
  donorName: {
    fontWeight: "900",
    color: "#9A3412",
    fontSize: 20,
  },
  descriptionContainer: {
    marginTop: 20,
    alignItems: "center",
    paddingHorizontal: 10,
  },
  descriptionLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 2,
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: 15,
    color: "#475569",
    lineHeight: 24,
    textAlign: "center",
    fontStyle: "italic",
  },
  footerDecoration: {
    marginTop: 25,
    marginBottom: 10,
  },
  welcomeNote: {
    fontSize: 13,
    color: "#64748B",
    fontWeight: "700",
    fontStyle: "italic",
    paddingTop: 10,
  },
  galleryCard: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 25,
    padding: 12,
    borderRadius: 18,
    backgroundColor: "#FFF",
    borderWidth: 1.5,
    borderColor: "#FED7AA",
    elevation: 2,
    shadowColor: "#92400E",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  galleryThumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: "#F5F5F4",
  },
  galleryInfo: { flex: 1, marginHorizontal: 12 },
  galleryLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "#EA580C",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  galleryTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#431407",
    marginTop: 2,
  },
  galleryMeta: { fontSize: 12, color: "#78716C", marginTop: 2 },
  actionSection: {
    marginTop: 25,
    alignItems: "center",
  },
  shareButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFF",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: "#FFEDD5",
    elevation: 2,
  },
  shareButtonText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#EA580C",
  },
  footer: {
    marginTop: 30,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    alignItems: "center",
  },
  footerText: {
    fontSize: 12,
    color: "#94A3B8",
    textAlign: "center",
    fontStyle: "italic",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FCF9F1",
  },
  backButtonText: {
    marginTop: 20,
    color: "#EA580C",
    fontWeight: "700",
  },

  infoBlock: {
    alignItems: "center",
    flexDirection: "row",
    columnGap: 10,
  },

  dateContainer: {
    flexDirection: "row",
    columnGap: 10,
    alignItems: "center",
  },

  infoText: {
    fontSize: 22,
    fontWeight: "900",
    color: "#7C2D12",
  },

  dayText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#7C2D12",
    // color: "#B45309",
  },

  timeText: { fontWeight: "700", color: "#64748B" },
});
