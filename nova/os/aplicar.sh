#!/bin/bash
# NOVA OS: al encender, si hay una actualización ya descargada, la pone (tarda 1 segundo, no necesita internet)
N=/opt/nova/nueva
if [ -f $N/app/index.html ] && [ -f $N/version.txt ]; then
  rm -rf /opt/nova/app.vieja
  if mv /opt/nova/app /opt/nova/app.vieja && mv $N/app /opt/nova/app; then
    for f in nova-servidor.py actualizar.sh aplicar.sh sesion.sh logo.png r r2; do [ -s $N/$f ] && mv $N/$f /opt/nova/$f; done
    chmod +x /opt/nova/*.sh /opt/nova/*.py 2>/dev/null
    mv $N/version.txt /opt/nova/version.txt; rm -rf $N /opt/nova/app.vieja
  else
    [ -d /opt/nova/app ] || mv /opt/nova/app.vieja /opt/nova/app
  fi
fi

# --- Arreglos del arranque (se aplican solos en cada encendido) ---
U=$(getent passwd 1000 | cut -d: -f1); H=$(getent passwd "$U" | cut -d: -f6)
if [ -n "$H" ] && ! grep -q "Haz una foto" "$H/.bash_profile" 2>/dev/null; then
  sed -i '/NOVA OS/,+1d' "$H/.bash_profile" 2>/dev/null
  cat >> "$H/.bash_profile" <<'X'
# NOVA OS: al encender se abre la consola directamente
if [ -z "$DISPLAY" ] && [ "$(tty)" = /dev/tty1 ]; then startx /opt/nova/sesion.sh -- -nolisten tcp vt1 > ~/.nova-x.log 2>&1; clear; echo "NOVA: la pantalla se ha cerrado. Haz una foto de esto para Claude:"; echo; tail -n 10 ~/.nova-x.log; echo ---; tail -n 8 ~/.nova-chromium.log 2>/dev/null; sleep 90; exit; fi
X
  chown "$U:$U" "$H/.bash_profile"
fi
if ! grep -q StartLimitIntervalSec /etc/systemd/system/getty@tty1.service.d/nova.conf 2>/dev/null; then
  printf '[Unit]\nStartLimitIntervalSec=0\n[Service]\nExecStart=\nExecStart=-/sbin/agetty --autologin %s --noclear --noissue --skip-login %%I $TERM\nRestart=always\nRestartSec=2\n' "$U" > /etc/systemd/system/getty@tty1.service.d/nova.conf
  systemctl daemon-reload
fi

# --- Rendimiento (portátil con 1 GB y Atom) ---
# 1) Memoria comprimida (zram): evita que el disco duro se ponga a trabajar cuando falta RAM (eso da tirones enormes)
if ! grep -q zram /proc/swaps 2>/dev/null && modprobe zram 2>/dev/null; then
  D=$(zramctl -f -s 512M 2>/dev/null) && mkswap "$D" >/dev/null 2>&1 && swapon -p 100 "$D" 2>/dev/null
fi
sysctl -q -w vm.swappiness=100 vm.vfs_cache_pressure=200 2>/dev/null
# 2) El procesador siempre a tope (sin ahorro de energía que lo frena mientras juegas)
for g in /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor; do [ -w "$g" ] && echo performance > "$g" 2>/dev/null; done
# 3) Fuera tareas de Debian que se ponen a trabajar solas en segundo plano (actualizaciones, índices…)
# (solo una vez: hacerlo en cada encendido frenaba el arranque)
if [ ! -f /opt/nova/.ajustes-1 ]; then
  systemctl disable apt-daily.timer apt-daily-upgrade.timer man-db.timer e2scrub_all.timer fstrim.timer unattended-upgrades.service cups.service cups-browsed.service avahi-daemon.service ModemManager.service bluetooth.service >/dev/null 2>&1
  touch /opt/nova/.ajustes-1
fi
true

# --- Arranque más rápido (solo una vez, no en cada encendido) ---
if [ ! -f /opt/nova/.ajustes-2 ]; then
# 1) Menú de GRUB: 1 segundo en vez de 5
if [ -f /etc/default/grub ] && ! grep -q '^GRUB_TIMEOUT=1$' /etc/default/grub; then
  sed -i 's/^GRUB_TIMEOUT=.*/GRUB_TIMEOUT=1/' /etc/default/grub && update-grub >/dev/null 2>&1
fi
# 2) Nada de escritorios ni programas extra que arrancan solos (la consola ya es la pantalla)
systemctl set-default multi-user.target >/dev/null 2>&1
systemctl disable gdm3.service gdm.service lightdm.service sddm.service packagekit.service NetworkManager-wait-online.service systemd-networkd-wait-online.service ifupdown-wait-online.service exim4.service smartmontools.service speech-dispatcher.service >/dev/null 2>&1
systemctl mask plymouth-quit-wait.service >/dev/null 2>&1
# 3) Si no hay cable de red, no esperar 1 minuto a que conteste (máximo 20 s)
if [ -f /etc/dhcp/dhclient.conf ] && ! grep -q '^timeout 20;' /etc/dhcp/dhclient.conf; then
  sed -i 's/^#\?timeout .*//' /etc/dhcp/dhclient.conf; echo 'timeout 20;' >> /etc/dhcp/dhclient.conf
fi
touch /opt/nova/.ajustes-2
fi
true

# zram ya lo pone NOVA: el servicio zramswap de Debian fallaba en cada arranque
if [ ! -f /opt/nova/.ajustes-3 ]; then systemctl disable zramswap.service >/dev/null 2>&1; touch /opt/nova/.ajustes-3; fi
true

# Arranque de 4 minutos: el driver de gráficos esperaba 10 s una y otra vez a una salida de TV que el portátil no tiene.
# Se le dice al núcleo que esa salida no existe (video=SVIDEO-1:d).
if [ ! -f /opt/nova/.ajustes-4 ] && [ -f /etc/default/grub ]; then
  if ! grep -q 'video=SVIDEO-1:d' /etc/default/grub; then
    sed -i 's/^GRUB_CMDLINE_LINUX_DEFAULT="\(.*\)"/GRUB_CMDLINE_LINUX_DEFAULT="\1 video=SVIDEO-1:d video=TV-1:d"/' /etc/default/grub
  fi
  grep -q 'video=SVIDEO-1:d' /etc/default/grub && update-grub >/dev/null 2>&1 && touch /opt/nova/.ajustes-4
fi
true
