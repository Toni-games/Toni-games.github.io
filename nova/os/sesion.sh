#!/bin/bash
# NOVA OS: sesión gráfica (sin escritorio, solo la consola)
LOG=~/.nova-chromium.log
xset s off; xset -dpms; xset s noblank
xsetroot -solid '#05070f' 2>/dev/null
command -v feh >/dev/null && { feh -F -Z --hide-pointer -B black /opt/nova/logo.png & LOGO=$!; }
unclutter -idle 2 -root &
# sonido: búfer un poco más grande (sin cortes) y sin ajustes raros que puedan dejarlo mudo
mkdir -p ~/.config/pulse; printf 'default-fragments = 4\ndefault-fragment-size-msec = 25\n' > ~/.config/pulse/daemon.conf
pulseaudio -k 2>/dev/null; sleep 0.5
pulseaudio --start --exit-idle-time=-1 2>/dev/null
if ! pactl info >/dev/null 2>&1; then rm -f ~/.config/pulse/daemon.conf; pulseaudio -k 2>/dev/null; sleep 0.5; pulseaudio --start --exit-idle-time=-1 2>/dev/null; echo "$(date +%T) pulseaudio no arrancaba: config por defecto" >> "$LOG"; fi
for c in Master PCM Speaker Headphone Front 'Beep'; do amixer -q sset "$c" 90% unmute 2>/dev/null; done
amixer -q sset 'Auto-Mute Mode' Enabled 2>/dev/null
pactl set-sink-mute @DEFAULT_SINK@ 0 2>/dev/null; pactl set-sink-volume @DEFAULT_SINK@ 90% 2>/dev/null
echo "$(date +%T) sonido: $(pactl info 2>/dev/null | grep -i 'default sink' || echo 'pulseaudio NO funciona')" >> "$LOG"
# Resolución interna más baja (640x376): la tarjeta gráfica la amplía a toda la pantalla gratis,
# y Chromium dibuja 2,5 veces menos píxeles. La consola se sigue viendo con el mismo tamaño.
ESCALA=1
if [ -f ~/.nova-res-baja ]; then   # desactivado por defecto: en algunos portátiles deja la pantalla en negro
  OUT=$(xrandr 2>/dev/null | awk '/ connected/{print $1; exit}')
  if [ -n "$OUT" ]; then
    ML=$(cvt 640 376 60 2>/dev/null | awk '/Modeline/{for(i=3;i<=NF;i++) printf "%s ", $i}')
    [ -n "$ML" ] || ML="19.00 640 656 720 784 376 379 383 393 -hsync +vsync"
    xrandr --newmode nova640 $ML 2>/dev/null; xrandr --addmode "$OUT" nova640 2>/dev/null
    xrandr --output "$OUT" --set "scaling mode" "Full" 2>/dev/null
    if xrandr --output "$OUT" --mode nova640 2>/dev/null; then ESCALA=0.625; echo "$(date +%T) resolucion interna 640x376" >> "$LOG"; fi
  fi
fi
DIR="http://127.0.0.1:8080/index.html?lite=1&os=1"
for i in $(seq 1 40); do wget -q -T 1 -t 1 -O /dev/null http://127.0.0.1:8080/index.html && break; sleep 0.5; done
# el logo se queda hasta que la consola avisa de que está lista (como mucho 2 min)
( for i in $(seq 1 240); do [ -f /run/nova-listo ] && break; sleep 0.5; done; sleep 1; [ -n "$LOGO" ] && kill $LOGO 2>/dev/null ) &
# Vigilante: si se acaba la memoria (1 GB), cierra Chromium antes de que se congele todo el portátil
( while sleep 2; do
    a=$(awk '/MemAvailable/{m=$2} /SwapFree/{s=$2} END{print int((m+s)/1024)}' /proc/meminfo)
    if [ "$a" -lt 90 ]; then echo "$(date +%T) poca memoria (${a} MB): cierro Chromium" >> "$LOG"; pkill -9 -f /usr/lib/chromium; sleep 15; fi
  done ) &
BASE="--kiosk --start-fullscreen --noerrdialogs --disable-infobars --no-first-run --no-default-browser-check --test-type
 --disable-session-crashed-bubble --password-store=basic --autoplay-policy=no-user-gesture-required --disable-gpu
 --disable-extensions --disable-background-networking --disable-component-update --disable-sync --disable-default-apps
 --disable-features=Translate,MediaRouter,OptimizationHints,AutofillServerCommunication --renderer-process-limit=1 --num-raster-threads=2 --disable-smooth-scrolling --audio-buffer-size=2048
 --enable-low-end-device-mode --disk-cache-size=16777216 --js-flags=--max-old-space-size=160 --check-for-update-interval=31536000"
MODOS=("" "--no-zygote --no-sandbox" "--single-process --no-sandbox")
fallos=0
while true; do
  m=$(( fallos < 2 ? fallos : 2 )); [ $fallos -ge 2 ] && m=$(( fallos >= 4 ? 2 : 1 ))
  if command -v chromium >/dev/null; then
    rm -f ~/.config/chromium/Singleton* 2>/dev/null
    sed -i 's/"exited_cleanly":false/"exited_cleanly":true/; s/"exit_type":"[^"]*"/"exit_type":"Normal"/' ~/.config/chromium/Default/Preferences 2>/dev/null
    echo "$(date +%T) abro Chromium (modo $m) memoria: $(free -m | awk '/Mem/{print $7}') MB" >> "$LOG"
    t0=$(date +%s); chromium $BASE --force-device-scale-factor=$ESCALA ${MODOS[$m]} "$DIR" >> "$LOG" 2>&1; rc=$?
  else
    t0=$(date +%s); firefox-esr --kiosk "$DIR" >> "$LOG" 2>&1; rc=$?
  fi
  dur=$(( $(date +%s) - t0 ))
  echo "$(date +%T) se ha cerrado tras ${dur}s (codigo $rc)" >> "$LOG"
  [ -n "$LOGO" ] && kill $LOGO 2>/dev/null; LOGO=
  if [ $dur -lt 90 ]; then fallos=$((fallos+1)); else fallos=0; fi
  tail -n 400 "$LOG" > "$LOG.t" 2>/dev/null && mv "$LOG.t" "$LOG"
  [ $fallos -ge 6 ] && exit 1     # tras 6 fallos seguidos se cierra para que se vea el error en pantalla
  sleep 2
done
