# ATREZZO — Candidata comercial del lunes 28/12/2026

Base: `caa7b9c472e6723aab466953d84eae4ac3c8fca7`, revisión del diseño del 26/12. Esta rama no cambia la Home pública Coming Soon, DNS, Workers ni los originales de motion.

## Cambios realizados
- Portada: propuesta comercial más concreta (web, tiendas y rediseños); enlaces de las tres tarjetas al caso correspondiente dentro del único portfolio; contacto directo y enlaces a privacidad y aviso legal.
- Servicios: Shopify y mantenimiento/actualizaciones como alcance separado, sin alterar precio Express de 399 USD, condiciones ni fechas comprometidas.
- Portfolio: TLG y Print Dept. conservados y detalle abierto; Premium Energy Solutions como colaboración real en visualización, dibujo técnico y comunicación, web en desarrollo (no sitio final). Propuestas independientes separadas de trabajos de clientes.
- Contacto: el formulario deshabilitado se reemplaza por un CTA de correo real y visible sin JavaScript. No se afirma que el mensaje se envíe automáticamente; se abre el cliente de correo y el visitante decide enviarlo.
- Generador de paquete para `atrezzostudios.com` con `/es/` y `/en/`, rutas internas normalizadas, recursos originales y licencias conservados, sin publicar pruebas históricas. `noindex` se mantiene en toda la candidata hasta que el dueño apruebe los datos legales y publicación.

## Comprobaciones
- Primera prueba CI: 50/50 casos Chromium correctos. Capturas revisadas: se ajusta la retícula a tres casos de cliente en escritorio, el bloque de próximos pasos y el CTA visible de portada. La segunda prueba verifica estos ajustes.
- 17 HTML (incluida raíz), 712 referencias internas y recursos: cero enlaces/archivos/fragmentos ausentes en análisis estático del build.
- CI en rama independiente para verificar navegación y renderizado Chromium, móvil/tablet/escritorio, casos y contacto. Revisar resultados antes de aprobar publicación. El equipo actual no tiene binario Chromium y la descarga de Playwright está bloqueada, no se declara revisión visual local.

## Paso final de lanzamiento
1. Revisar el resultado de CI y capturas. No reabrir diseño aprobado ni añadir fases nuevas.
2. Confirmar texto legal y titularidad real del sitio (no publicar identidades societarias o políticas inventadas); la candidata conserva las dos páginas legales pendientes.
3. Aprobar vista de lanzamiento y URL de portfolio. Generar artefacto con `python3 scripts/build-commercial-candidate.py ruta-nueva`. **No es un despliegue.** Cuando el propietario apruebe, preparar configuración de producción y retirar noindex solamente de las rutas finales, preservar la vista previa y las DNS de correo. Comprobar el dominio y que el CTA permite iniciar un correo a `atrezzostudiosv@gmail.com` antes de usar el enlace para clientes.
