#!/usr/bin/env python3
"""Une datos/fuente/fichas.json a las revistas y genera datos/revistas.csv, datos/articulos.csv y datos/datos.js
a partir de los archivos de datos/fuente/ (campos separados por «|»).

Uso:  python3 herramientas/generar_datos.py
"""
import csv
import json
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FUENTE = RAIZ / "datos" / "fuente"

TEORIA = {
    "A": "Un concepto orienta decisiones del hacer",
    "B": "Concepto o método propuesto desde la práctica",
    "C": "Marco para leer lo ya hecho",
    "D": "Método tomado de otra disciplina",
    "E": "Sin marco teórico explícito",
    "N": "Ensayo visual, sin clasificar",
}
LECTURA = {"R": "Solo el resumen, con lectura automatizada", "C": "Texto completo leído",
           "P": "Resumen, método y cierre leídos en el PDF",
           "T": "Solo título y sección: no tiene resumen"}
ACCESO = {"A": "Abierto", "P": "De pago"}


def leer(nombre):
    lineas = (FUENTE / nombre).read_text(encoding="utf-8").splitlines()
    campos = lineas[0].split("|")
    filas = []
    for n, linea in enumerate(lineas[1:], start=2):
        if not linea.strip():
            continue
        partes = linea.split("|")
        assert len(partes) == len(campos), f"{nombre}, línea {n}: {len(partes)} campos"
        filas.append(dict(zip(campos, partes)))
    return filas


def escribir_csv(ruta, filas):
    campos = list(dict.fromkeys(k for fila in filas for k in fila))
    with open(ruta, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=campos, restval="")
        w.writeheader()
        w.writerows(filas)


revistas = leer("revistas.psv")
articulos = leer("articulos.psv")

ids = {r["id"] for r in revistas}
cuenta = Counter(a["revista"] for a in articulos)
for a in articulos:
    assert a["revista"] in ids, a["revista"]
    assert a["teoria"] in TEORIA and a["lectura"] in LECTURA and a["acceso"] in ACCESO
for r in revistas:
    r["ejemplos"] = int(r["ejemplos"])
    assert cuenta[r["id"]] == r["ejemplos"], (r["id"], cuenta[r["id"]], r["ejemplos"])
    r["idiomas_cod"] = r["idiomas_cod"].split(",")

fichas = json.loads((FUENTE / "fichas.json").read_text(encoding="utf-8"))
fichas.pop("_nota")
assert set(fichas) == ids, set(fichas) ^ ids
csv_revistas = [{**r, "idiomas_cod": ",".join(r["idiomas_cod"])} for r in revistas]
for r in revistas:
    r["ficha"] = fichas[r["id"]]

nombres = {r["id"]: r["nombre"] for r in revistas}
for a in articulos:
    a["anio"] = int(a["anio"])

# PDF de cada artículo en la carpeta de Drive del taller.
CARPETA_PDF = "https://drive.google.com/drive/folders/1GVQnV4OZ7LMfoLIF0tbS0X20G15k-FNX"
pdfs = {x["titulo"]: x["drive_id"] for x in leer("pdf.psv")}
assert set(pdfs) <= {a["titulo"] for a in articulos}
for a in articulos:
    if a["titulo"] in pdfs:
        a["pdf_url"] = "https://drive.google.com/file/d/" + pdfs[a["titulo"]] + "/view"

# Datos sacados de leer los PDF (resumen, método y cierre). Se enlazan por título.
lecturas = {x["titulo"]: x for x in leer("lecturas.psv")}
titulos = {a["titulo"] for a in articulos}
assert set(lecturas) <= titulos, set(lecturas) - titulos
for a in articulos:
    x = lecturas.get(a["titulo"])
    assert (x is not None) == (a["lectura"] == "P") or a["lectura"] == "C", a["titulo"]
    if x:
        a["pdf"] = {
            "paginas": int(x["paginas"]) if x["paginas"] else None,
            "palabras": int(x["palabras"]),
            "metodo": x["metodo"],
            "referentes": x["referentes"],
            "nota": x["nota"],
        }

# Resúmenes largos (120 palabras o más), escritos a partir del resumen, el método y el cierre.
resumenes = {x["titulo"]: x["resumen"] for x in leer("resumenes.psv")}
assert set(resumenes) <= titulos, set(resumenes) - titulos
for a in articulos:
    if a["titulo"] in resumenes:
        assert len(resumenes[a["titulo"]].split()) >= 120, a["titulo"]
        a["resumen"] = resumenes[a["titulo"]]

# La idea que decidió algo (A) o que salió del hacer (B). Solo donde la lectura lo respalda.
ideas = {x["titulo"]: x for x in leer("ideas.psv")}
assert set(ideas) <= titulos, set(ideas) - titulos
# Secciones en orden de algunos artículos modelo, tomadas de los PDF.
estructuras = {x["titulo"]: x for x in leer("estructuras.psv")}
assert set(estructuras) <= titulos, set(estructuras) - titulos
for a in articulos:
    if a["titulo"] in ideas:
        assert a["teoria"] in "AB", a["titulo"]
        a["idea"] = ideas[a["titulo"]]["idea"]
        a["idea_efecto"] = ideas[a["titulo"]]["efecto"]
    if a["titulo"] in estructuras:
        a["secciones"] = estructuras[a["titulo"]]["secciones"].split(" > ")
        a["secciones_nota"] = estructuras[a["titulo"]]["nota"]
for r in revistas:
    assert set(r["ficha"]["practico"]) == {"espanol", "cobra", "indices", "formatos", "plazo"}, r["id"]

datos = {
    "fecha": "15 de diciembre de 2026",
    "teoria": TEORIA,
    "carpeta_pdf": CARPETA_PDF,
    "revistas": revistas,
    "articulos": articulos,
}
(RAIZ / "datos" / "datos.js").write_text(
    "// Archivo generado por herramientas/generar_datos.py. No editar a mano.\n"
    "window.DATOS = " + json.dumps(datos, ensure_ascii=False, indent=1) + ";\n",
    encoding="utf-8",
)

escribir_csv(
    RAIZ / "datos" / "revistas.csv",
    csv_revistas,
)
escribir_csv(
    RAIZ / "datos" / "articulos.csv",
    [
        {
            **{k: (" > ".join(v) if k == "secciones" else v) for k, v in a.items() if k != "pdf"},
            "revista": nombres[a["revista"]],
            "teoria": f'{a["teoria"]}. {TEORIA[a["teoria"]]}',
            "lectura": LECTURA[a["lectura"]],
            "acceso": ACCESO[a["acceso"]],
            "pdf_paginas": (a.get("pdf") or {}).get("paginas") or "",
            "pdf_palabras_aprox": (a.get("pdf") or {}).get("palabras", ""),
            "metodo_declarado": (a.get("pdf") or {}).get("metodo", ""),
            "autores_y_conceptos": (a.get("pdf") or {}).get("referentes", ""),
            "nota_de_lectura": (a.get("pdf") or {}).get("nota", ""),
        }
        for a in articulos
    ],
)
print(f"{len(revistas)} revistas, {len(articulos)} artículos")
print("Teoría:", dict(sorted(Counter(a["teoria"] for a in articulos).items())))
