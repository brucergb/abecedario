# Ficha de Google Play: Abecedario

Material para dar de alta la app en Play Console. La guía general (cuenta, los 10 formularios de
contenido, consejos con Claude in Chrome) está en `C:\Repo\ci-plantillas\docs\google-play.md`.

- **Paquete:** `dev.brucers.abecedario`
- **Política de privacidad:** https://brucers.dev/abecedario/privacidad/
- **Categoría:** Educación · **Etiquetas:** Educativo, Aprender a leer, Infantil
- **Correo de contacto:** hola@brucers.dev · **Sitio web:** https://brucers.dev
- **Países:** México y Latinoamérica (decisión 4 A del README)
- **Precio:** gratis; el desbloqueo único (compra dentro de la app) llega en la fase 3, antes de producción

## Gráficos (`docs/play/`)

| Archivo | Uso |
| --- | --- |
| `icono-512.png` | Ícono de la app (512×512) |
| `destacada-1024x500.png` | Gráfico destacado |
| `capturas/01…06-*.png` | Capturas de teléfono (1080×1920, 9:16) |

Se regeneran con `docs/play/fuente/pantallas.py` (pantallas reales de la app con un perfil de ejemplo
"Leo", nunca el nombre de los niños) y `docs/play/fuente/capturas.py` (marco y título).

## Textos

**Nombre (máx. 30):** Abecedario: letras y sonidos

**Descripción breve (máx. 80):** Aprende el abecedario jugando: letras, sonidos, trazos y stickers.

**Descripción completa:**

> Abecedario ayuda a niñas y niños a conocer las letras, sus sonidos y sus primeras palabras, con una voz
> clara en español de México.
>
> 🔤 LAS 27 LETRAS
> Cada letra con su nombre, su sonido, sus sílabas (ma, me, mi, mo, mu) y una palabra con dibujo. Vocales en
> rojo y consonantes en azul, como en la escuela.
>
> 🎮 8 JUEGOS
> • ¿Dónde está? — escucha y toca la letra
> • Mayúscula y minúscula
> • ¿Con qué empieza? — la letra inicial de cada dibujo
> • Pinta la letra — con flechas y números que enseñan el trazo
> • Memorama, En orden, Sílabas y Arma la palabra
>
> Los juegos repasan más las letras que le cuestan a cada niño.
>
> ⭐ MOTIVACIÓN SIN PRESIÓN
> Estrellas en cada acierto y un sobre sorpresa al terminar cada actividad, con stickers para llenar el
> álbum.
>
> 👨‍👩‍👧 ZONA DE PAPÁS
> • Elige qué letras practica (vocales, de pocas en pocas o todas)
> • Mayúsculas, minúsculas o ambas
> • Avance por letra: cuáles domina y cuáles le cuestan
> • Varios perfiles para hermanos
>
> 🔒 SEGURA PARA NIÑOS
> Sin anuncios, sin cuentas y sin internet: la app no recopila ni envía datos. Funciona sin conexión.

## Formularios de contenido (respuestas previstas)

> Los consentimientos y declaraciones los confirma el usuario antes de marcarlos.

1. **Política de privacidad:** la URL de arriba.
2. **Acceso a la app:** toda la funcionalidad está disponible sin restricciones (sin cuentas). Cuando
   exista el desbloqueo, indicar que la zona de papás se abre manteniendo presionado el engrane 1.5 s.
3. **Anuncios:** no contiene anuncios.
4. **Clasificación de contenido (IARC):** categoría "Referencia, noticias o educación"; todas las
   preguntas de violencia, sexo, lenguaje, drogas, etc. → No. Sin interacción entre usuarios, sin compartir
   ubicación. Compras digitales: sí (cuando exista el desbloqueo).
5. **Público objetivo:** 5 años o menos y 6 a 8 años. → Entra a la **política de Familias**.
   - ¿Atrae involuntariamente a niños? No aplica (está dirigida a niños).
   - Programa "Aprobado por profesores": opcional, se puede pedir después.
6. **Seguridad de los datos:** no se recopilan ni comparten datos (sin permiso de internet). Cifrado en
   tránsito: no aplica. Solicitud de eliminación: los datos se borran al desinstalar.
7. **Apps gubernamentales:** no. **Funciones financieras:** ninguna. **Salud:** no.
8. **Noticias:** no.
9. **Declaración de familias:** sin SDK de anuncios ni de analítica; cumple la política de Familias.
10. **Permisos sensibles:** ninguno.

## Prueba cerrada

- Cuentas personales nuevas: **12 testers durante 14 días** antes de pedir producción.
- Lista de correos de familia y amigos con niños (Gmail de cada uno) → pista "Prueba cerrada" (alpha).
- Pedirles que la abran varios días (Play revisa que haya uso real) y que dejen comentarios privados.
