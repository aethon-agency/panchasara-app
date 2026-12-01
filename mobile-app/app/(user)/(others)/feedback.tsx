import { StyleSheet, View, ScrollView, Text } from "react-native";
import React, { useState } from "react";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { CustomInput } from "@/src/components/CustomInput";
import { PrimaryButton } from "@/src/components/PrimaryButton";
import { KeyboardAvoidingContainer } from "@/src/components/KeyboardAvoidingContainer";
import { AppHeader } from "@/src/components/AppHeader";
import { Toast } from "@/src/contexts/ToastProvider";
import { submitFeedback } from "@/src/services/feedbackServices";

const MIN_LENGTH = 5;
const MAX_LENGTH = 2000;

const FeedbackScreen = () => {
  const { t } = useTranslation();
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const trimmed = message.trim();
  const isValid = trimmed.length >= MIN_LENGTH;

  const handleSubmit = async () => {
    if (!isValid) {
      Toast.error(t("feedback.messages.tooShort"));
      return;
    }
    setLoading(true);
    try {
      const response = await submitFeedback(trimmed);
      if (response?.success) {
        Toast.success(t("feedback.messages.success"));
        setMessage("");
        router.back();
      } else {
        Toast.error(response?.message || t("feedback.messages.failed"));
      }
    } catch (error: any) {
      Toast.error(error.message || t("feedback.messages.failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingContainer style={{ flex: 1 }}>
      <AppHeader
        title={t("feedback.title")}
        subtitle={t("feedback.subtitle")}
        showBack
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.intro}>{t("feedback.intro")}</Text>

        <CustomInput
          label={t("feedback.labels.message")}
          placeholder={t("feedback.placeholder")}
          value={message}
          onChangeText={setMessage}
          multiline
          maxLength={MAX_LENGTH}
          style={{ height: 140, textAlignVertical: "top" }}
          required
        />
        <Text style={styles.counter}>
          {message.length} / {MAX_LENGTH}
        </Text>

        <View style={styles.buttonContainer}>
          <PrimaryButton
            label={t("feedback.submit")}
            onPress={handleSubmit}
            loading={loading}
            disabled={!isValid}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingContainer>
  );
};

export default FeedbackScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFF7ED" },
  scrollContent: { padding: 20, paddingBottom: 40 },
  intro: {
    fontSize: 14,
    color: "#78716C",
    lineHeight: 20,
    marginBottom: 20,
  },
  counter: {
    alignSelf: "flex-end",
    fontSize: 11,
    color: "#A8A29E",
    marginTop: -12,
  },
  buttonContainer: { marginTop: 24 },
});
