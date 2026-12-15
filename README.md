# I+C en revistas académicas indexadas (Dic. 2026)

Visualizador para el taller de investigación-creación de la Facultad de Arte y Diseño de la PUCP. Muestra 17 revistas indexadas de arte y diseño y 128 artículos de ejemplo en los que los autores parten de su propia obra, oficio o proyecto.

## Cómo abrirlo

Abre `index.html` en un navegador. No necesita servidor ni conexión. También se puede publicar con GitHub Pages desde la raíz del repositorio.

## Qué muestra

- **Revistas**: las 17 revistas con filtros por índice, acceso, idioma, especialidad y por si la revista declara que recibe investigación-creación o si eso se infiere de lo que publica.
- **Ficha de cada revista**: evidencia de respaldo, indexación, acceso, reparos, lo que la revista dice de sí misma (alcance, tipos de texto, extensión, formatos no textuales, costos, revisión, ISSN, cuartil en Scimago, con fuentes) y sus artículos de ejemplo.
- **Artículos de ejemplo**: los 128 artículos con filtros por cómo entra la teoría (A a E), acceso, idioma y qué se leyó.
- **Cómo leer estos datos**: criterios y límites.

## Límites de los datos

- Casi todos los artículos se clasificaron leyendo solo el resumen, con lectura automatizada. Solo Graham (2017), Sarkar (2022) y Bracey (2026) se leyeron completos.
- Doce ejemplos de ARS son ensayos visuales sin resumen (diez) o con práctica propia parcial; los ensayos visuales no están clasificados por teoría.
- «Inferido» es una lectura nuestra de lo que la revista publica, no una política declarada por la revista.
- Algunos registros están incompletos (falta DOI, autor o el título está abreviado). La nota de cada artículo lo indica.
- Los datos de las páginas de las revistas (`datos/fuente/fichas.json`) se tomaron con lectura automatizada; lo que no se pudo leer está marcado como «sin verificar». Las normas cambian: hay que abrir la página de la revista antes de enviar.
- Datos al 14 de diciembre de 2026.

## Cómo actualizar los datos

Los datos se copiaron de las hojas de cálculo del taller y viven en `datos/fuente/` (un registro por línea, campos separados por `|`). Después de editarlos:

```
python3 herramientas/generar_datos.py
```

Eso regenera `datos/datos.js` (lo que lee el sitio) y las copias `datos/revistas.csv` y `datos/articulos.csv`. El script falla si el número de artículos de una revista no coincide con el declarado.
