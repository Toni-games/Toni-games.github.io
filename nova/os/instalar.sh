#!/bin/bash
# NOVA OS — convierte un Debian 12 (32 bits) recién instalado en la consola NOVA.
# Uso (como root):  wget -qO- https://toni-games.github.io/nova/os/instalar.sh | bash
set -e
URL=https://toni-games.github.io/nova/os
if [ "$(id -u)" != 0 ]; then echo "Tienes que ser root. Escribe:  su -   (pon la contraseña de root) y repite el comando."; exit 1; fi
U=$(getent passwd 1000 | cut -d: -f1)
if [ -z "$U" ]; then useradd -m -s /bin/bash nova; U=nova; fi
H=$(getent passwd "$U" | cut -d: -f6)
echo; echo "=== NOVA OS: instalando la consola (usuario: $U). Tarda un rato, no apagues. ==="; echo
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y --no-install-recommends xserver-xorg-core xserver-xorg-input-libinput xserver-xorg-video-fbdev \
  xinit x11-xserver-utils unclutter libgl1-mesa-dri python3 unzip wget ca-certificates \
  pulseaudio alsa-utils fonts-dejavu-core fonts-noto-color-emoji dbus-x11 libinput-tools
apt-get install -y --no-install-recommends xserver-xorg-video-intel || true
apt-get install -y --no-install-recommends chromium || apt-get install -y --no-install-recommends firefox-esr
echo "=== Descargando NOVA... ==="
mkdir -p /opt/nova && cd /opt/nova
for f in nova-servidor.py actualizar.sh sesion.sh; do wget -q -O "$f" "$URL/$f"; chmod +x "$f"; done
wget -q -O /tmp/nova-os.zip "$URL/nova-os.zip"
rm -rf /opt/nova/app && unzip -q -o /tmp/nova-os.zip -d /opt/nova && rm -f /tmp/nova-os.zip
cat > /etc/systemd/system/nova-servidor.service <<X
[Unit]
Description=NOVA consola
After=local-fs.target
[Service]
ExecStart=/usr/bin/python3 /opt/nova/nova-servidor.py
Restart=always
[Install]
WantedBy=multi-user.target
X
cat > /etc/systemd/system/nova-actualizar.service <<X
[Unit]
Description=Actualizar NOVA
Wants=network-online.target
After=network-online.target
Before=getty@tty1.service
[Service]
Type=oneshot
ExecStart=/opt/nova/actualizar.sh
TimeoutStartSec=90
[Install]
WantedBy=multi-user.target
X
mkdir -p /etc/systemd/system/getty@tty1.service.d
cat > /etc/systemd/system/getty@tty1.service.d/nova.conf <<X
[Service]
ExecStart=
ExecStart=-/sbin/agetty --autologin $U --noclear --noissue --skip-login %I \$TERM
X
usermod -aG audio,video,input,plugdev "$U" 2>/dev/null || true
touch "$H/.hushlogin"
grep -q "NOVA OS" "$H/.bash_profile" 2>/dev/null || cat >> "$H/.bash_profile" <<'X'
# NOVA OS: al encender se abre la consola directamente
if [ -z "$DISPLAY" ] && [ "$(tty)" = /dev/tty1 ]; then exec startx /opt/nova/sesion.sh -- -nolisten tcp vt1 >/dev/null 2>&1; fi
X
chown "$U:$U" "$H/.bash_profile" "$H/.hushlogin"
if [ -f /etc/default/grub ]; then
  sed -i 's/^GRUB_TIMEOUT=.*/GRUB_TIMEOUT=0/; s/^GRUB_CMDLINE_LINUX_DEFAULT=.*/GRUB_CMDLINE_LINUX_DEFAULT="quiet loglevel=3 vt.global_cursor_default=0"/' /etc/default/grub
  update-grub || true
fi
systemctl daemon-reload
systemctl enable nova-servidor.service nova-actualizar.service
echo; echo "=== ¡NOVA OS instalado! Reiniciando en 5 segundos... ==="
sleep 5; systemctl reboot
