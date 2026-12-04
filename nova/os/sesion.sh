#!/bin/bash
# NOVA OS: lo que se ejecuta al arrancar la pantalla (sin escritorio, solo la consola)
xset s off; xset -dpms; xset s noblank
xsetroot -solid '#05070f' 2>/dev/null
command -v feh >/dev/null && { feh -F -Z --hide-pointer -B black /opt/nova/logo.png & LOGO=$!; }
unclutter -idle 2 -root &
pulseaudio --start --exit-idle-time=-1 2>/dev/null
for c in Master PCM Speaker Headphone; do amixer -q sset "$c" 90% unmute 2>/dev/null; done
DIR="http://127.0.0.1:8080/index.html?lite=1&os=1"
for i in $(seq 1 40); do wget -q -T 1 -t 1 -O /dev/null http://127.0.0.1:8080/index.html && break; sleep 0.5; done
( sleep 120; [ -n "$LOGO" ] && kill $LOGO 2>/dev/null ) &
while true; do
  if command -v chromium >/dev/null; then
    rm -f ~/.config/chromium/Singleton* 2>/dev/null
    sed -i 's/"exited_cleanly":false/"exited_cleanly":true/; s/"exit_type":"[^"]*"/"exit_type":"Normal"/' ~/.config/chromium/Default/Preferences 2>/dev/null
    chromium --kiosk --start-fullscreen --noerrdialogs --disable-infobars --no-first-run --no-default-browser-check \
      --disable-session-crashed-bubble --disable-translate --password-store=basic --disable-features=Translate,MediaRouter \
      --autoplay-policy=no-user-gesture-required --disable-gpu \
      --renderer-process-limit=2 --disk-cache-size=33554432 --check-for-update-interval=31536000 "$DIR" 2>&1 | tail -n 40 > ~/.nova-chromium.log
  else
    firefox-esr --kiosk "$DIR"
  fi
  [ -n "$LOGO" ] && kill $LOGO 2>/dev/null; LOGO=
  sleep 1
done
