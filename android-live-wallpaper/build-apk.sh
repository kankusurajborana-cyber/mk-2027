#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$ROOT_DIR/.." && pwd)"
BUILD_TOOLS="/opt/android-sdk/build-tools/35.0.0"
ANDROID_JAR="/opt/android-sdk/platforms/android-35/android.jar"
BUILD_OUT="$ROOT_DIR/build"
OUT_APK="$PROJECT_ROOT/public/downloads/carpedium-live-wallpaper.apk"
KEYSTORE="$BUILD_OUT/carpedium-debug.jks"

rm -rf "$BUILD_OUT"
mkdir -p "$BUILD_OUT/gen" "$BUILD_OUT/obj" "$BUILD_OUT/dex" "$BUILD_OUT/res_flat" "$(dirname "$OUT_APK")"

echo "[1/6] Compiling Android resources with aapt2..."
"$BUILD_TOOLS/aapt2" compile --dir "$ROOT_DIR/res" -o "$BUILD_OUT/res_flat/"

echo "[2/6] Linking resources and generating R.java..."
"$BUILD_TOOLS/aapt2" link \
  -o "$BUILD_OUT/unaligned.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$ROOT_DIR/AndroidManifest.xml" \
  --java "$BUILD_OUT/gen" \
  --auto-add-overlay \
  "$BUILD_OUT"/res_flat/*.flat

echo "[3/6] Compiling Java sources..."
find "$ROOT_DIR/src" "$BUILD_OUT/gen" -name "*.java" > "$BUILD_OUT/sources.txt"
javac -source 11 -target 11 -classpath "$ANDROID_JAR" -d "$BUILD_OUT/obj" @"$BUILD_OUT/sources.txt"

echo "[4/6] Converting classes to DEX with d8..."
"$BUILD_TOOLS/d8" --min-api 26 --lib "$ANDROID_JAR" --output "$BUILD_OUT/dex" $(find "$BUILD_OUT/obj" -name "*.class")

echo "[5/6] Packaging classes.dex and aligning APK..."
(cd "$BUILD_OUT/dex" && zip -q "$BUILD_OUT/unaligned.apk" classes.dex)
"$BUILD_TOOLS/zipalign" -f 4 "$BUILD_OUT/unaligned.apk" "$BUILD_OUT/aligned.apk"

echo "[6/6] Signing APK..."
keytool -genkeypair -v \
  -keystore "$KEYSTORE" \
  -storepass carpedium2027 \
  -keypass carpedium2027 \
  -alias carpedium \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "CN=CARPEDIUM, OU=LifeOS, O=CARPEDIUM, L=Mumbai, ST=MH, C=IN" >/dev/null 2>&1

"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-pass pass:carpedium2027 \
  --key-pass pass:carpedium2027 \
  --out "$OUT_APK" \
  "$BUILD_OUT/aligned.apk"

"$BUILD_TOOLS/apksigner" verify --verbose "$OUT_APK"
ls -lh "$OUT_APK"
