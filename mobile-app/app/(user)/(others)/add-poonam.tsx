import { StyleSheet, View, ScrollView, ActivityIndicator } from "react-native";
import React, { useEffect, useState } from "react";
import { CustomInput } from "@/src/components/CustomInput";
import { PrimaryButton } from "@/src/components/PrimaryButton";
import {
  createPoonam,
  getEventById,
  updatePoonam,
} from "@/src/services/eventServices";
import { Gallery, getGalleries } from "@/src/services/galleryServices";
import { Toast } from "@/src/contexts/ToastProvider";
import { KeyboardAvoidingContainer } from "@/src/components/KeyboardAvoidingContainer";
import { router, useLocalSearchParams } from "expo-router";
import { AppHeader } from "@/src/components/AppHeader";
import { POONAM_TITLE } from "@/src/constants";
import { z } from "zod";
import { useZodForm } from "@/src/hooks/useZodForm";
import { SelectionModal } from "@/src/components/SelectionModal";
import { SelectionField } from "@/src/components/SelectionField";
import { TimeSelectionField } from "@/src/components/TimeSelectionField";
import { DateSelectionField } from "@/src/components/DateSelectionField";

import { useTranslation } from "react-i18next";

const poonamSchema = z
  .object({
    title: z.string().min(1, "addPoonam.messages.fillRequired"),
    date: z.string().min(1, "addPoonam.messages.fillRequired"),
    startTime: z.string().min(1, "addPoonam.messages.fillRequired"),
    endTime: z.string().min(1, "addPoonam.messages.fillRequired"),
    organizer: z.string().min(1, "addPoonam.messages.fillRequired"),
    description: z.string().optional(),
    location: z.string().min(1, "addPoonam.messages.fillRequired"),
  })
  .refine(
    (data) => {
      if (!data.startTime || !data.endTime) return true;
      return data.endTime > data.startTime;
    },
    {
      message: "addPoonam.messages.invalidTime",
      path: ["endTime"],
    },
  );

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

const NO_GALLERY = "none";

const AddPoonamScreen = () => {
  const { t } = useTranslation();
  // With ?id=… this screen edits an existing event (from Manage Poonam).
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const {
    values: form,
    errors,
    handleChange,
    isValid,
    setValues: setForm,
  } = useZodForm(poonamSchema, {
    title: "",
    date: "",
    startTime: "09:00",
    endTime: "13:30",
    organizer: "",
    description: "",
    location: "ભવાની માં મઢ - ભાડુકા",
  });

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEdit);
  const [showTitlePicker, setShowTitlePicker] = useState(false);
  const [albums, setAlbums] = useState<Gallery[]>([]);
  const [galleryId, setGalleryId] = useState<number | null>(null);
  const [showGalleryPicker, setShowGalleryPicker] = useState(false);

  const albumLabel = (g: Gallery) =>
    `${g.title} (${t(`months.${MONTH_KEYS[g.month - 1]}`)} ${g.year})`;

  // Albums for the optional "Gallery Album" link.
  useEffect(() => {
    getGalleries()
      .then((res) => res?.success && setAlbums(res.data || []))
      .catch(() => {});
  }, []);

  // Edit mode: load the event into the form.
  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const res = await getEventById(id);
        if (res?.success && res.data) {
          const e = res.data;
          // DB stores YYYY-MM-DD and HH:mm:ss; the form uses DD-MM-YYYY / HH:mm.
          const [y, m, d] = String(e.event_date || "").split("-");
          setForm({
            title: e.title || "",
            date: y && m && d ? `${d}-${m}-${y}` : "",
            startTime: String(e.start_time || "").slice(0, 5),
            endTime: String(e.end_time || "").slice(0, 5),
            organizer: e.organizer_name || "",
            description: e.description || "",
            location: e.location || "ભવાની માં મઢ - ભાડુકા",
          });
          setGalleryId(e.gallery_id ?? null);
        } else {
          Toast.error(res?.message || t("common.error"));
        }
      } catch (error: any) {
        Toast.error(error.message || t("common.error"));
      } finally {
        setFetching(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleSubmit = async () => {
    if (!poonamSchema.safeParse(form).success) {
      Toast.error(t("addPoonam.messages.fillRequired"));
      return;
    }

    setLoading(true);
    try {
      const response: any = isEdit
        ? await updatePoonam(id as string, { ...form, galleryId })
        : await createPoonam({
            ...form,
            ...(galleryId !== null ? { galleryId } : {}),
          });
      if (response && response.success) {
        Toast.success(
          t(isEdit ? "addPoonam.messages.updated" : "addPoonam.messages.success"),
        );
        setForm({
          title: "",
          date: "",
          startTime: "09:00",
          endTime: "13:30",
          organizer: "",
          description: "",
          location: "ભવાની માં મઢ - ભાડુકા",
        });
        router.back();
      } else {
        Toast.error(response?.message || t("addPoonam.messages.failed"));
      }
    } catch (error: any) {
      Toast.error(error.message || t("common.error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingContainer style={{ flex: 1 }}>
      <AppHeader
        title={t(isEdit ? "addPoonam.editHeader" : "addPoonam.header")}
        showBack
      />
      {fetching ? (
        <ActivityIndicator
          size="large"
          color="#EA580C"
          style={{ marginTop: 40 }}
        />
      ) : (
      <ScrollView
        style={[styles.container]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.formContainer}>
          <SelectionField
            label={t("addPoonam.labels.title")}
            value={form.title}
            placeholder={t("addPoonam.placeholders.selectTitle")}
            onPress={() => setShowTitlePicker(true)}
            error={errors.title ? t(errors.title) : ""}
            required
          />

          <View style={styles.row}>
            <DateSelectionField
              label={t("addPoonam.labels.date")}
              value={form.date}
              placeholder={t("addPoonam.placeholders.selectDate")}
              onSelect={(date) => handleChange("date", date)}
              error={errors.date ? t(errors.date) : ""}
              required
              style={{ flex: 1 }}
            />
          </View>

          <CustomInput
            label={t("addPoonam.labels.organizer")}
            placeholder={t("addPoonam.placeholders.organizer")}
            value={form.organizer}
            onChangeText={(text) => handleChange("organizer", text)}
            error={errors.organizer ? t(errors.organizer) : ""}
            required
          />

          <View style={styles.row}>
            <TimeSelectionField
              label={t("addPoonam.labels.startTime")}
              value={form.startTime}
              placeholder={t("addPoonam.placeholders.selectTime")}
              onSelect={(time) => handleChange("startTime", time)}
              error={errors.startTime ? t(errors.startTime) : ""}
              style={{ flex: 1 }}
              required
            />
            <TimeSelectionField
              label={t("addPoonam.labels.endTime")}
              value={form.endTime}
              placeholder={t("addPoonam.placeholders.selectTime")}
              onSelect={(time) => handleChange("endTime", time)}
              error={errors.endTime ? t(errors.endTime) : ""}
              style={{ flex: 1 }}
              required
            />
          </View>

          <CustomInput
            label={t("addPoonam.labels.location")}
            placeholder={t("addPoonam.placeholders.location")}
            value={form.location}
            onChangeText={(text) => handleChange("location", text)}
            error={errors.location ? t(errors.location) : ""}
          />

          <CustomInput
            label={t("addPoonam.labels.description")}
            placeholder={t("addPoonam.placeholders.description")}
            value={form.description}
            onChangeText={(text) => handleChange("description", text)}
            multiline
            style={{ height: 80 }}
            error={errors.description ? t(errors.description) : ""}
          />

          <SelectionField
            label={t("addPoonam.labels.gallery")}
            value={(() => {
              const g = albums.find((a) => a.id === galleryId);
              return g ? albumLabel(g) : "";
            })()}
            placeholder={t("addPoonam.placeholders.gallery")}
            icon="images"
            onPress={() => setShowGalleryPicker(true)}
          />

          <PrimaryButton
            label={t(isEdit ? "addPoonam.update" : "addPoonam.submit")}
            onPress={handleSubmit}
            loading={loading}
            disabled={!isValid}
          />

          <SelectionModal
            visible={showTitlePicker}
            onClose={() => setShowTitlePicker(false)}
            title={t("addPoonam.modal.selectPoonam")}
            data={POONAM_TITLE}
            selectedValue={form.title}
            onSelect={(item) => handleChange("title", item)}
          />

          <SelectionModal
            visible={showGalleryPicker}
            onClose={() => setShowGalleryPicker(false)}
            title={t("addPoonam.modal.selectGallery")}
            options={[
              { label: t("addPoonam.noGallery"), value: NO_GALLERY },
              ...albums.map((g) => ({ label: albumLabel(g), value: g.id })),
            ]}
            selectedValue={galleryId !== null ? String(galleryId) : NO_GALLERY}
            onSelect={(value) =>
              setGalleryId(value === NO_GALLERY ? null : Number(value))
            }
          />
        </View>
      </ScrollView>
      )}
    </KeyboardAvoidingContainer>
  );
};

export default AddPoonamScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF7ED",
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  formContainer: {
    marginTop: 16,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  buttonContainer: {
    marginTop: 12,
  },
});
