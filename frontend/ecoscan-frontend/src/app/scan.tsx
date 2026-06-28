import React, { useState, useRef } from "react";
import { StyleSheet, Text, View, TouchableOpacity, Image, ActivityIndicator, Alert } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { EcoScanAPI } from "@/services/api";
import { AuthStorage } from "@/services/authStorage";

export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scanMode, setScanMode] = useState<'product' | 'receipt'>('product');

  const cameraRef = useRef<any>(null);
  const router = useRouter();

  if (!permission) {
    return <View style={styles.fallbackContainer}><ActivityIndicator color={colors.gold} /></View>;
  }

  if (!permission.granted) {
    return (
      <View style={styles.fallbackContainer}>
        <Ionicons name="camera-outline" size={64} color={colors.sage} style={{ marginBottom: 16 }} />
        <Text style={styles.permissionText}>We need your permission to show the camera</Text>
        <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
          <Text style={styles.permissionBtnText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          base64: true,
          quality: 0.7,
        });
        setPhotoUri(photo.uri);
        setPhotoBase64(photo.base64);
      } catch (err) {
        console.error("Take picture failed:", err);
      }
    }
  };

  const pickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permissionResult.granted === false) {
        Alert.alert("Permission Required", "You need to allow library access to select a photo.");
        return;
      }

      let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setPhotoUri(asset.uri);
        setPhotoBase64(asset.base64 || null);
      }
    } catch (err) {
      console.error("Gallery picker error:", err);
    }
  };

  const analyzeProduct = async () => {
    if (!photoBase64) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      let result;
      const userObj = await AuthStorage.getUser();
      const userId = userObj ? userObj.id : 1;

      if (scanMode === 'product') {
        result = await EcoScanAPI.scanProductImage(photoBase64, userId);
      } else {
        result = await EcoScanAPI.scanReceiptImage(photoBase64, userId);
      }

      router.replace({
        pathname: "/results",
        params: { 
          data: JSON.stringify(result),
          mode: scanMode 
        }
      });
    } catch (err: any) {
      console.error(err);
      setErrorMsg(`Failed to analyze ${scanMode}. Please try again.`);
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {photoUri ? (
        <View style={styles.previewContainer}>
          <Image source={{ uri: photoUri }} style={styles.previewImage} />
          {loading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color={colors.gold} />
              <Text style={styles.loadingText}>
                {scanMode === 'product' 
                  ? "Analyzing Carbon Footprint with AI..." 
                  : "Scanning and Extracting Receipt Items..."}
              </Text>
            </View>
          )}

          {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

          {!loading && (
            <View style={styles.confirmActionBar}>
              <TouchableOpacity style={styles.retakeBtn} onPress={() => { setPhotoUri(null); setPhotoBase64(null); }}>
                <Ionicons name="refresh" size={18} color={colors.textPrimary} />
                <Text style={styles.btnText}>Retake</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.confirmBtn} onPress={analyzeProduct}>
                <Ionicons name="checkmark-circle" size={18} color={colors.bgPrimary} />
                <Text style={[styles.btnText, { color: colors.bgPrimary }]}>Analyze Carbon</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ) : (
        <CameraView style={styles.camera} ref={cameraRef}>
          <View style={styles.overlayContainer}>
            <View style={styles.headerRow}>
              <TouchableOpacity style={styles.closeBtn} onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/');
                }
              }}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>EcoScan AI</Text>
              <View style={{ width: 40 }} />
            </View>

            {/* Mode Toggle Bar */}
            <View style={styles.toggleBar}>
              <TouchableOpacity 
                style={[styles.toggleBtn, scanMode === 'product' && styles.toggleActive]}
                onPress={() => setScanMode('product')}
              >
                <Ionicons name="barcode-outline" size={16} color={scanMode === 'product' ? colors.bgPrimary : '#fff'} />
                <Text style={[styles.toggleText, scanMode === 'product' && styles.toggleTextActive]}>Single Product</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.toggleBtn, scanMode === 'receipt' && styles.toggleActive]}
                onPress={() => setScanMode('receipt')}
              >
                <Ionicons name="receipt-outline" size={16} color={scanMode === 'receipt' ? colors.bgPrimary : '#fff'} />
                <Text style={[styles.toggleText, scanMode === 'receipt' && styles.toggleTextActive]}>Receipt OCR</Text>
              </TouchableOpacity>
            </View>

            {/* Scanner Frame */}
            <View style={styles.scannerFrame}>
              <View style={styles.cornerTL} />
              <View style={styles.cornerTR} />
              <View style={styles.cornerBL} />
              <View style={styles.cornerBR} />
              <Text style={styles.helperText}>
                {scanMode === 'product' 
                  ? "Align barcode or product image inside" 
                  : "Align the entire receipt inside"}
              </Text>
            </View>

            {/* Capture Actions */}
            <View style={styles.actionContainer}>
              <View style={{ width: 48 }} />
              
              <TouchableOpacity style={styles.captureButton} onPress={takePicture}>
                <View style={styles.captureInnerCircle} />
              </TouchableOpacity>

              <TouchableOpacity style={styles.galleryButton} onPress={pickImage}>
                <Ionicons name="image-outline" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </CameraView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  fallbackContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.bgPrimary, padding: 24 },
  permissionText: { color: colors.textSecondary, textAlign: "center", marginBottom: 24, fontSize: 16 },
  permissionBtn: { backgroundColor: colors.gold, paddingVertical: 12, paddingHorizontal: 24, borderRadius: 24 },
  permissionBtnText: { color: colors.bgPrimary, fontWeight: "700" },
  camera: { flex: 1 },
  overlayContainer: { flex: 1, justifyContent: "space-between", paddingVertical: 24 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20 },
  headerTitle: { color: "#fff", fontSize: 16, fontWeight: "600" },
  closeBtn: { backgroundColor: "rgba(0,0,0,0.5)", padding: 8, borderRadius: 20 },
  toggleBar: {
    flexDirection: "row",
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 24,
    padding: 4,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    marginTop: 10,
  },
  toggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  toggleActive: {
    backgroundColor: colors.gold,
  },
  toggleText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  toggleTextActive: {
    color: colors.bgPrimary,
  },
  scannerFrame: { alignSelf: "center", width: 260, height: 260, justifyContent: "center", alignItems: "center", position: "relative" },
  cornerTL: { position: "absolute", top: 0, left: 0, width: 30, height: 30, borderLeftWidth: 3, borderTopWidth: 3, borderColor: colors.gold },
  cornerTR: { position: "absolute", top: 0, right: 0, width: 30, height: 30, borderRightWidth: 3, borderTopWidth: 3, borderColor: colors.gold },
  cornerBL: { position: "absolute", bottom: 0, left: 0, width: 30, height: 30, borderLeftWidth: 3, borderBottomWidth: 3, borderColor: colors.gold },
  cornerBR: { position: "absolute", bottom: 0, right: 0, width: 30, height: 30, borderRightWidth: 3, borderBottomWidth: 3, borderColor: colors.gold },
  helperText: { color: "#fff", position: "absolute", bottom: -40, fontSize: 13, backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, overflow: "hidden", textAlign: "center", width: 220 },
  actionContainer: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 30, marginBottom: 20 },
  captureButton: { width: 74, height: 74, borderRadius: 37, borderWidth: 4, borderColor: "#fff", justifyContent: "center", alignItems: "center" },
  captureInnerCircle: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.gold },
  galleryButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" },
  previewContainer: { flex: 1, position: "relative" },
  previewImage: { width: "100%", height: "100%", resizeMode: "cover" },
  loadingOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(13,31,23,0.85)", justifyContent: "center", alignItems: "center", padding: 24 },
  loadingText: { color: colors.textPrimary, marginTop: 16, fontSize: 16, fontWeight: "600", textAlign: "center" },
  confirmActionBar: { position: "absolute", bottom: 40, left: 24, right: 24, flexDirection: "row", justifyContent: "space-between", gap: 16 },
  retakeBtn: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)", borderWidth: 1, borderColor: colors.border, paddingVertical: 14, borderRadius: 28, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8 },
  confirmBtn: { flex: 1, backgroundColor: colors.gold, paddingVertical: 14, borderRadius: 28, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8 },
  btnText: { color: colors.textPrimary, fontWeight: "700", fontSize: 14 },
  errorText: { position: "absolute", top: 100, left: 24, right: 24, color: "#d9534f", backgroundColor: "rgba(0,0,0,0.8)", padding: 12, borderRadius: 8, textAlign: "center", fontWeight: "600" },
});
