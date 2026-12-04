#!/bin/bash
# NOVA OS — convierte un Debian 12 (32 bits) recién instalado en la consola NOVA.
# Uso (como root):  wget -qO- https://toni-games.github.io/nova/os/instalar.sh | bash
set -e
URL=https://toni-games.github.io/nova/os
if [ "$(id -u)" != 0 ]; then echo "Tienes que ser root. Escribe:  su -   (pon la contraseña de root) y repite el comando."; exit 1; fi
U=$(getent passwd 1000 | cut -d: -f1)
if [ -z "$U" ]; then useradd -m -s /bin/bash nova; U=nova; fi
H=$(getent passwd "$U" | cut -d: -f6)
paso() { echo; echo "=== NOVA OS ($1/6): $2 ==="; }
paso 1 "Preparando (usuario: $U). Tarda un rato, no apagues el portátil."
export DEBIAN_FRONTEND=noninteractive
apt-get update
paso 2 "Instalando la pantalla y el sonido"
apt-get install -y --no-install-recommends xserver-xorg-core xserver-xorg-input-libinput xserver-xorg-video-fbdev \
  xinit x11-xserver-utils unclutter feh libgl1-mesa-dri mesa-utils python3 unzip wget ca-certificates \
  pulseaudio alsa-utils fonts-dejavu-core fonts-noto-color-emoji dbus-x11 zram-tools plymouth plymouth-themes
apt-get install -y --no-install-recommends fonts-symbola || true   # símbolos de la interfaz (⏻, ⛶...) que no traen las otras fuentes
paso 3 "Instalando el navegador de la consola"
apt-get install -y --no-install-recommends chromium || apt-get install -y --no-install-recommends firefox-esr
paso 4 "Descargando NOVA"
mkdir -p /opt/nova && cd /opt/nova
for f in nova-servidor.py actualizar.sh aplicar.sh sesion.sh logo.png; do wget -q -O "$f" "$URL/$f"; done
chmod +x /opt/nova/*.sh /opt/nova/*.py
wget -q -O /tmp/nova-os.zip "$URL/nova-os.zip"
rm -rf /opt/nova/app && unzip -q -o /tmp/nova-os.zip -d /opt/nova && rm -f /tmp/nova-os.zip
paso 5 "Configurando el arranque directo a NOVA"
cat > /etc/systemd/system/nova-servidor.service <<X
[Unit]
Description=NOVA consola
After=local-fs.target nova-aplicar.service
[Service]
ExecStart=/usr/bin/python3 /opt/nova/nova-servidor.py
Restart=always
[Install]
WantedBy=multi-user.target
X
cat > /etc/systemd/system/nova-aplicar.service <<X
[Unit]
Description=Instalar actualizacion de NOVA ya descargada
After=local-fs.target
Before=nova-servidor.service getty@tty1.service
[Service]
Type=oneshot
ExecStart=/opt/nova/aplicar.sh
[Install]
WantedBy=multi-user.target
X
cat > /etc/systemd/system/nova-actualizar.service <<X
[Unit]
Description=Descargar actualizaciones de NOVA
After=network.target
[Service]
Type=oneshot
Nice=15
IOSchedulingClass=idle
ExecStart=/opt/nova/actualizar.sh
[Install]
WantedBy=multi-user.target
X
mkdir -p /etc/systemd/system/getty@tty1.service.d
cat > /etc/systemd/system/getty@tty1.service.d/nova.conf <<X
[Unit]
StartLimitIntervalSec=0
[Service]
Restart=always
RestartSec=2
ExecStart=
ExecStart=-/sbin/agetty --autologin $U --noclear --noissue --skip-login %I \$TERM
X
usermod -aG audio,video,input,plugdev "$U" 2>/dev/null || true
touch "$H/.hushlogin"
grep -q "NOVA OS" "$H/.bash_profile" 2>/dev/null || cat >> "$H/.bash_profile" <<'X'
# NOVA OS: al encender se abre la consola directamente
if [ -z "$DISPLAY" ] && [ "$(tty)" = /dev/tty1 ]; then startx /opt/nova/sesion.sh -- -nolisten tcp vt1 > ~/.nova-x.log 2>&1; clear; echo "NOVA: la pantalla se ha cerrado. Haz una foto de esto para Claude:"; echo; tail -n 10 ~/.nova-x.log; echo ---; tail -n 8 ~/.nova-chromium.log 2>/dev/null; sleep 90; exit; fi
X
chown "$U:$U" "$H/.bash_profile" "$H/.hushlogin"
# memoria comprimida (el portátil solo tiene 1 GB)
printf 'ALGO=lz4\nPERCENT=60\n' > /etc/default/zramswap; systemctl enable zramswap 2>/dev/null || true
paso 6 "Poniendo la pantalla de arranque de NOVA"
T=/usr/share/plymouth/themes/nova; mkdir -p $T; cp /opt/nova/logo.png $T/logo.png
printf '[Plymouth Theme]\nName=NOVA\nDescription=NOVA OS\nModuleName=script\n\n[script]\nImageDir=%s\nScriptFile=%s/nova.script\n' $T $T > $T/nova.plymouth
cat > $T/nova.script <<'X'
Window.SetBackgroundTopColor(0.02, 0.03, 0.06);
Window.SetBackgroundBottomColor(0.02, 0.03, 0.06);
logo = Image("logo.png").Scale(Window.GetWidth(), Window.GetHeight());
s = Sprite(logo); s.SetX(Window.GetX()); s.SetY(Window.GetY());
X
plymouth-set-default-theme nova 2>/dev/null || true
if [ -f /etc/default/grub ]; then
  sed -i 's/^GRUB_TIMEOUT=.*/GRUB_TIMEOUT=0/; s/^GRUB_CMDLINE_LINUX_DEFAULT=.*/GRUB_CMDLINE_LINUX_DEFAULT="quiet splash loglevel=3 vt.global_cursor_default=0"/' /etc/default/grub
  grep -q '^GRUB_TIMEOUT_STYLE' /etc/default/grub && sed -i 's/^GRUB_TIMEOUT_STYLE=.*/GRUB_TIMEOUT_STYLE=hidden/' /etc/default/grub || echo 'GRUB_TIMEOUT_STYLE=hidden' >> /etc/default/grub
  update-grub || true
fi
update-initramfs -u || true
# WiFi guardado por el instalador de Windows (si se instaló con cable, se configura aquí)
if [ -s /root/nova-wifi.txt ]; then
  SSID=$(sed -n 1p /root/nova-wifi.txt); PSK=$(sed -n 2p /root/nova-wifi.txt)
  IF=$(ls -d /sys/class/net/*/wireless 2>/dev/null | head -1 | cut -d/ -f5)
  if [ -n "$SSID" ] && [ -n "$IF" ] && ! grep -rqs "wpa-ssid" /etc/network/interfaces /etc/network/interfaces.d; then
    printf 'allow-hotplug %s\niface %s inet dhcp\n    wpa-ssid "%s"\n    wpa-psk "%s"\n' "$IF" "$IF" "$SSID" "$PSK" > /etc/network/interfaces.d/nova-wifi
    chmod 600 /etc/network/interfaces.d/nova-wifi
  fi
  rm -f /root/nova-wifi.txt
fi
[ -n "$NOVA_CHROOT" ] || systemctl daemon-reload
systemctl enable nova-servidor.service nova-aplicar.service nova-actualizar.service
systemctl set-default multi-user.target
if [ -n "$NOVA_CHROOT" ]; then echo "=== NOVA OS instalado (desde el instalador automático) ==="; exit 0; fi
echo; echo "=== ¡NOVA OS instalado! Se reinicia en 5 segundos y arrancará directamente en NOVA. ==="
sleep 5; systemctl reboot
