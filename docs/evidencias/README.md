# Evidencias de pruebas en la nube

Guarda en esta carpeta las capturas de pantalla (asegurándote de **no mostrar contraseñas, claves privadas ni `JWT_SECRET`**):

1. `01_despliegues_render.png` — Panel de Render mostrando los 3 servicios activos (**Live**) y su respectiva rama (`srv-autenticacion`, `srv-gestion`, `srv-reportes`).
2. `02_registro_y_correo.png` — Respuesta de `POST /api/auth/registro` y captura del correo de verificación recibido con el código.
3. `03_oauth_google.png` — Pantalla `/api/auth/oauth/resultado` con el código recibido y canje en `POST /api/auth/oauth/token`.
4. `04_crud_gestion.png` — Al menos una operación exitosa por recurso (`usuarios`, `telefonos`, `redes-sociales`, `perfiles-sociales`) en Render.
5. `05_errores_controlados.png` — Respuestas JSON controladas (`400`, `401`, `403`, `404`, `409`).
6. `06_reporte_pdf.png` — Descarga del reporte PDF desde `https://srv-reportes-31zx.onrender.com/api/reportes/personas` y vista del documento generado.
