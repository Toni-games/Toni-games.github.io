#!/bin/bash
# NOVA OS: sesión gráfica (sin escritorio, solo la consola)
LOG=~/.nova-chromium.log
xset s off; xset -dpms; xset s noblank
xsetroot -solid '#05070f' 2>/dev/null
command -v feh >/dev/null && { feh -F -Z --hide-pointer -B black /opt/nova/logo.png & LOGO=$!; }
unclutter -idle 2 -root &
# D-Bus de la sesión (sin él Chromium da errores y el sonido de systemd no se puede controlar)
export XDG_RUNTIME_DIR=${XDG_RUNTIME_DIR:-/run/user/$(id -u)}
[ -S "$XDG_RUNTIME_DIR/bus" ] && export DBUS_SESSION_BUS_ADDRESS="unix:path=$XDG_RUNTIME_DIR/bus"
# Sonido: UN solo pulseaudio (antes había dos peleándose por la tarjeta y el sonido iba a una salida "nula")
mkdir -p ~/.config/pulse; printf 'default-fragments = 4\ndefault-fragment-size-msec = 25\nexit-idle-time = -1\n' > ~/.config/pulse/daemon.conf
systemctl --user stop pulseaudio.socket pulseaudio.service 2>/dev/null
pkill -9 -x pulseaudio 2>/dev/null; sleep 1
for c in Master PCM Speaker Headphone Front; do amixer -q sset "$c" 90% unmute 2>/dev/null; done
amixer -q sset 'Auto-Mute Mode' Enabled 2>/dev/null
systemctl --user start pulseaudio.socket pulseaudio.service 2>/dev/null || pulseaudio --start 2>/dev/null
for i in $(seq 1 20); do pactl info >/dev/null 2>&1 && break; sleep 0.5; done
if pactl list short sinks 2>/dev/null | grep -q auto_null; then   # la tarjeta estaba ocupada: liberarla y volver a probar
  echo "$(date +%T) sonido en salida nula: libero la tarjeta" >> "$LOG"; for d in /proc/[0-9]*; do ls -l $d/fd 2>/dev/null | grep -q "/dev/snd/pcm" && kill -9 ${d#/proc/} 2>/dev/null; done; sleep 1
  systemctl --user restart pulseaudio.service 2>/dev/null; sleep 2
fi
pactl set-sink-mute @DEFAULT_SINK@ 0 2>/dev/null; pactl set-sink-volume @DEFAULT_SINK@ 90% 2>/dev/null
echo "$(date +%T) sonido: $(pactl list short sinks 2>/dev/null | cut -f2 | tr '\n' ' ')" >> "$LOG"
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
 --disable-features=Translate,MediaRouter,OptimizationHints,AutofillServerCommunication,WebRtcHideLocalIpsWithMdns --renderer-process-limit=1 --num-raster-threads=2 --disable-smooth-scrolling --audio-buffer-size=2048
 --enable-low-end-device-mode --auto-accept-this-tab-capture --disk-cache-size=16777216 --js-flags=--max-old-space-size=160 --check-for-update-interval=31536000"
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
  # Alt + Shift en la consola: escritorio Linux normal. Al cerrar sesión (o "Volver a NOVA") vuelve la consola.
  if [ -f ~/.nova-escritorio ]; then
    rm -f ~/.nova-escritorio; [ -n "$LOGO" ] && kill $LOGO 2>/dev/null; LOGO=
    echo "$(date +%T) abro el escritorio" >> "$LOG"
    if command -v startlxde >/dev/null; then startlxde >> "$LOG" 2>&1; elif command -v lxterminal >/dev/null; then lxterminal; fi
    echo "$(date +%T) vuelvo a la consola" >> "$LOG"
    xsetroot -solid '#05070f' 2>/dev/null; fallos=0; sleep 1; continue
  fi
  echo "$(date +%T) se ha cerrado tras ${dur}s (codigo $rc)" >> "$LOG"
  [ -n "$LOGO" ] && kill $LOGO 2>/dev/null; LOGO=
  if [ $dur -lt 90 ]; then fallos=$((fallos+1)); else fallos=0; fi
  tail -n 400 "$LOG" > "$LOG.t" 2>/dev/null && mv "$LOG.t" "$LOG"
  [ $fallos -ge 6 ] && exit 1     # tras 6 fallos seguidos se cierra para que se vea el error en pantalla
  sleep 2
done
