#!/usr/bin/env bash
# Remote Android dev: serve debug APK + start Metro with tunnel (hot reload).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APK_DIR="$ROOT/android/app/build/outputs/apk/debug"
APK_FILE="$APK_DIR/app-debug.apk"
APK_PORT="${APK_PORT:-8765}"
METRO_PORT="${METRO_PORT:-8081}"

if [[ ! -f "$APK_FILE" ]]; then
  echo "❌ 找不到 debug APK，请先在本机执行："
  echo "   npx expo run:android --device <你的设备名或序列号>"
  exit 1
fi

LAN_IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || true)"
if [[ -z "$LAN_IP" ]]; then
  echo "⚠️  未检测到局域网 IP，仅 tunnel 模式可用。"
fi

APK_URL_LAN=""
if [[ -n "$LAN_IP" ]]; then
  APK_URL_LAN="http://${LAN_IP}:${APK_PORT}/app-debug.apk"
fi

cleanup() {
  [[ -n "${HTTP_PID:-}" ]] && kill "$HTTP_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo ""
echo "════════════════════════════════════════════════════════"
echo " 7Dollar POS · 远程 Android 调试"
echo "════════════════════════════════════════════════════════"
echo ""
echo "① 安装包（debug，支持热重载）"
echo "   文件: $APK_FILE"
if [[ -n "$APK_URL_LAN" ]]; then
  echo "   同 WiFi 下载: $APK_URL_LAN"
fi
echo ""
echo "   正在启动 APK 下载服务 (端口 ${APK_PORT})..."
cd "$APK_DIR"
python3 -m http.server "$APK_PORT" --bind 0.0.0.0 >/dev/null 2>&1 &
HTTP_PID=$!
sleep 0.5

if [[ -n "$APK_URL_LAN" ]]; then
  echo ""
  echo "   📱 同局域网扫码安装（手机需与 Mac 同一 WiFi）："
  npx --yes qrcode-terminal "$APK_URL_LAN" 2>/dev/null || echo "   请用手机浏览器打开: $APK_URL_LAN"
fi

echo ""
echo "② 热重载 Metro（tunnel，跨网可用）"
echo "   即将启动: npx expo start --tunnel --port ${METRO_PORT}"
echo ""
echo "   安装并打开 App 后："
echo "   - 若白屏/连不上：摇一摇手机 → Dev Menu → Change bundle location"
echo "   - 填入终端里 tunnel 显示的 exp:// 地址"
echo "   - 或在 Dev Menu 里开启 Fast Refresh，保存代码会自动刷新"
echo ""
echo "   ⚠️  不要用 7Dollar-POS-v1.0.0-vc3.apk（正式包，无法连本地 Metro）"
echo "════════════════════════════════════════════════════════"
echo ""

cd "$ROOT"
exec npx expo start --tunnel --port "$METRO_PORT" --clear
