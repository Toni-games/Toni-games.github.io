#!/bin/bash
# NOVA OS: lo que se ejecuta al arrancar la pantalla (pantalla completa, sin escritorio)
xset s off; xset -dpms; xset s noblank
unclutter -idle 2 -root &
pulseaudio --start --exit-idle-time=-1 2>/dev/null
DIR="http://127.0.0.1:8080/index.html?lite=1&os=1"
for i in $(seq 1 30); do wget -q -T 1 -t 1 -O /dev/null http://127.0.0.1:8080/index.html && break; sleep 0.5; done
while true; do
  if command -v chromium >/dev/null; then
    rm -f ~/.config/chromium/Singleton* 2>/dev/null
    sed -i 's/"exited_cleanly":false/"exited_cleanly":true/; s/"exit_type":"[^"]*"/"exit_type":"Normal"/' ~/.config/chromium/Default/Preferences 2>/dev/null
    chromium --kiosk --start-fullscreen --noerrdialogs --disable-infobars --no-first-run --no-default-browser-check \
      --disable-session-crashed-bubble --disable-translate --password-store=basic --disable-features=Translate,MediaRouter \
      --autoplay-policy=no-user-gesture-required --ignore-gpu-blocklist --enable-gpu-rasterization \
      --renderer-process-limit=2 --check-for-update-interval=31536000 "$DIR"
  else
    firefox-esr --kiosk "$DIR"
  fi
  sleep 1
done
