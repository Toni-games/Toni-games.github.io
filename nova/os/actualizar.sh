#!/bin/bash
# NOVA OS: con internet, mira si hay versión nueva de NOVA y la deja preparada.
# Se instala sola la próxima vez que enciendas (así nunca se cambia mientras juegas).
URL=https://toni-games.github.io/nova/os
cd /opt/nova || exit 0
for i in $(seq 1 30); do wget -q -T 4 -t 1 -O /tmp/nova-v "$URL/version.txt" && break; sleep 10; done
R=$(tr -d '\r\n ' < /tmp/nova-v 2>/dev/null); L=$(tr -d '\r\n ' < version.txt 2>/dev/null)
[ -n "$R" ] && [ "$R" != "$L" ] || exit 0
[ "$R" = "$(tr -d '\r\n ' < /opt/nova/nueva/version.txt 2>/dev/null)" ] && exit 0
wget -q -T 30 -O /tmp/nova-os.zip "$URL/nova-os.zip" || exit 0
rm -rf /opt/nova/nueva.tmp && mkdir /opt/nova/nueva.tmp && unzip -q /tmp/nova-os.zip -d /opt/nova/nueva.tmp || exit 0
[ -f /opt/nova/nueva.tmp/app/index.html ] || exit 0
for f in nova-servidor.py actualizar.sh aplicar.sh sesion.sh logo.png; do wget -q -T 15 -O "/opt/nova/nueva.tmp/$f" "$URL/$f" && [ -s "/opt/nova/nueva.tmp/$f" ] || rm -f "/opt/nova/nueva.tmp/$f"; done
rm -rf /opt/nova/nueva && mv /opt/nova/nueva.tmp /opt/nova/nueva && rm -f /tmp/nova-os.zip
