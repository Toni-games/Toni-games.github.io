#!/bin/bash
# NOVA OS: al encender, si hay una versión nueva de NOVA en GitHub, la descarga y la instala
URL=https://toni-games.github.io/nova/os
cd /opt/nova || exit 0
R=$(wget -q -T 8 -t 1 -O- "$URL/version.txt" | tr -d '\r\n ')
L=$(tr -d '\r\n ' < version.txt 2>/dev/null)
[ -n "$R" ] && [ "$R" != "$L" ] || exit 0
echo "NOVA: actualizando de $L a $R..."
wget -q -T 30 -O /tmp/nova-os.zip "$URL/nova-os.zip" || exit 0
rm -rf /tmp/nova-nueva && mkdir /tmp/nova-nueva && unzip -q /tmp/nova-os.zip -d /tmp/nova-nueva || exit 0
[ -f /tmp/nova-nueva/app/index.html ] || exit 0
rm -rf /opt/nova/app.vieja && mv /opt/nova/app /opt/nova/app.vieja && mv /tmp/nova-nueva/app /opt/nova/app
cp /tmp/nova-nueva/version.txt /opt/nova/version.txt; rm -rf /opt/nova/app.vieja /tmp/nova-nueva /tmp/nova-os.zip
# también se actualizan las piezas del sistema
for f in nova-servidor.py actualizar.sh sesion.sh; do wget -q -T 15 -O "/opt/nova/$f.n" "$URL/$f" && [ -s "/opt/nova/$f.n" ] && mv "/opt/nova/$f.n" "/opt/nova/$f" && chmod +x "/opt/nova/$f"; rm -f "/opt/nova/$f.n"; done
