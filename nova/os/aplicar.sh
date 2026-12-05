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
