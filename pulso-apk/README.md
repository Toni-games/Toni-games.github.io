# Pulso para Android

Juego de ritmo original (cubo, nave, bola y onda) con launcher, 7 niveles, música propia en cada nivel, logros y editor de niveles.

## Cómo instalarlo en el móvil

1. Desde el móvil, abre https://github.com/Toni-games/Toni-games.github.io/releases/latest/download/Pulso.apk (o el botón «Descargar la app para Android» en https://toni-games.github.io/pulso/).
2. Se descargará **Pulso.apk**.
3. Ábrelo. Si Android lo pide, permite «Instalar aplicaciones desconocidas» para el navegador o el gestor de archivos.
4. Busca el icono de **Pulso** en el móvil y juega. Se juega en horizontal.

Para actualizar, instala la APK nueva encima: tu progreso se conserva.

## Cómo se fabrica

Cada vez que cambia `pulso/` o `pulso-apk/` en la rama `main`, GitHub Actions fabrica la APK con las herramientas oficiales de Android y la publica en Releases. Si algo falla, se abre una incidencia con el registro.

- El juego está en `pulso/index.html` (también se juega en la web) y se copia dentro de la APK al fabricarla.
- La llave de firma de `firma/` está a la vista porque el repositorio es público: vale para un juego personal, pero para subirlo a una tienda haría falta una llave nueva guardada como secreto.
