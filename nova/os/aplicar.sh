#!/bin/bash
# NOVA OS: al encender, si hay una actualización ya descargada, la pone (tarda 1 segundo, no necesita internet)
N=/opt/nova/nueva
[ -f $N/app/index.html ] && [ -f $N/version.txt ] || exit 0
rm -rf /opt/nova/app.vieja; mv /opt/nova/app /opt/nova/app.vieja && mv $N/app /opt/nova/app || { mv /opt/nova/app.vieja /opt/nova/app; exit 0; }
for f in nova-servidor.py actualizar.sh aplicar.sh sesion.sh logo.png; do [ -s $N/$f ] && mv $N/$f /opt/nova/$f; done
chmod +x /opt/nova/*.sh /opt/nova/*.py 2>/dev/null
mv $N/version.txt /opt/nova/version.txt; rm -rf $N /opt/nova/app.vieja
