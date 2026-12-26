"""Writes the figures of the final test (docs/final-exam.json) into the documents: python tools/final_exam.py

The figures live in one file. Each place that shows them sits between markers, `<!-- exam:table -->` and
`<!-- /exam -->` (English table), `exam:table-fr` (French table), `exam:cell` (the cell of the present `standard` in the changelog).
For a new model: replace the numbers in the JSON file, change "model", run this again.
"""

import json
import re
from pathlib import Path

ROOT = Path(__file__).parents[1]
EXAM = json.loads((ROOT / "docs/final-exam.json").read_text())
PUBLISHED = "standard " + json.loads((ROOT / "models/standard/model.json").read_text())["version"]
IS_CURRENT = EXAM["model"] == PUBLISHED  # the test takes hours: a new model can be ready before its figures

TEXT = {
    "en": dict(
        thousands=",", decimal=".", percent="%", of="of", median="Median delay", unit="s",
        head="Final test of `{model}`, score known", main="Main set", single="Single notes found",
        chords="Chords and two hands, every note found", wrong="Wrong notes played that are noticed",
        alarms="Right steps with a wrong note reported",
        devices="Devices (phones, tablets, poor microphones, out-of-tune pianos)", worst="worst family",
        videos="Real videos of a digital piano", notes="Notes found", chords_short="Chords found",
        note=(
            "`standard`, on recordings kept apart from the start and never used to choose anything. The figures come "
            "through the decision logic of the application that first used the model. It computes the same as "
            "this library, and gives the same counts on 424 other scenes: "
            "only the half second of silence that this library adds before each sound moves some notes by 0.02 s."
        ),
        older="**These figures are not those of `{published}`**, whose test is not finished, but of the version before it, `{model}`, which was never published.",
    ),
    "fr": dict(
        thousands="\u00a0", decimal=",", percent=" %", of="sur", median="Délai médian", unit="s",
        head="Examen final de `{model}`, partition connue", main="Ensemble principal", single="Notes seules trouvées",
        chords="Accords et deux mains, toutes les notes trouvées", wrong="Fausses notes jouées et signalées",
        alarms="Étapes justes avec une fausse note signalée",
        devices="Appareils (téléphones, tablettes, micros médiocres, pianos désaccordés)", worst="pire famille",
        videos="Vraies vidéos d'un piano numérique", notes="Notes trouvées", chords_short="Accords trouvés",
        note=(
            "`standard`, sur des enregistrements mis de côté depuis le début et jamais utilisés pour régler quoi que "
            "ce soit. Les chiffres passent par la logique de décision de l'application qui a d'abord employé le "
            "modèle. Elle calcule la même chose que cette bibliothèque et donne les mêmes comptes sur 424 autres "
            "scènes : seule la demi-seconde de silence que la bibliothèque ajoute avant chaque "
            "son déplace quelques notes de 0,02 s."
        ),
        older="**Ces chiffres ne sont pas ceux de `{published}`**, dont l'examen n'est pas fini, mais ceux de la version précédente, `{model}`, jamais publiée.",
    ),
}


def number(value, t, digits=0):
    text = f"{value:,.{digits}f}".replace(",", "\0").replace(".", t["decimal"]).replace("\0", t["thousands"])
    return text


def share(found, total, t, digits=1):
    return f"{number(100 * found / total, t, digits)}{t['percent']} ({number(found, t)} {t['of']} {number(total, t)})"


def table(language: str) -> str:
    t, main, devices, videos = TEXT[language], EXAM["main"], EXAM["devices"], EXAM["videos"]
    name = "worstName" if language == "en" else "worstNameFr"
    rows = [
        f"**{t['main']}** | ",
        f"{t['single']} | {share(*main['single'], t)}",
        f"{t['chords']} | {share(*main['chords'], t)}",
        f"{t['wrong']} | {share(*main['wrongNoticed'], t)}",
        f"{t['alarms']} | {share(*main['falseAlarms'], t, 2)}",
        f"{t['median']} | {number(main['medianDelay'], t, 2)} {t['unit']}",
        f"**{t['devices']}** | ",
        f"{t['single']} | {number(devices['single']['percent'], t, 1)}{t['percent']} ({t['of']} {number(devices['single']['of'], t)}), "
        f"{t['worst']} {number(devices['single']['worst'], t, 1)}{t['percent']}",
        f"{t['chords']} | {number(devices['chords']['percent'], t, 1)}{t['percent']} ({t['of']} {number(devices['chords']['of'], t)}), "
        f"{t['worst']} {number(devices['chords']['worst'], t, 1)}{t['percent']} ({devices['chords'][name]})",
        f"**{t['videos']}** | ",
        f"{t['notes']} | {number(videos['single'][0], t)} {t['of']} {number(videos['single'][1], t)}",
        f"{t['chords_short']} | {number(videos['chords'][0], t)} {t['of']} {number(videos['chords'][1], t)}",
    ]
    lines = [f"| | {t['head'].format(model=EXAM['model'])} |", "|---|--:|", *(f"| {row} |" for row in rows), "", t["note"]]
    if not IS_CURRENT:
        lines = [t["older"].format(published=PUBLISHED, model=EXAM["model"]), "", *lines]
    return "\n".join(lines)


def cell() -> str:
    if not IS_CURRENT:
        return "to come"
    t, main = TEXT["en"], EXAM["main"]
    return f"{number(100 * main['chords'][0] / main['chords'][1], t, 1)}% of chords, {number(100 * main['single'][0] / main['single'][1], t, 1)}% of notes"


def fill(path: str, kind: str, content: str) -> None:
    file = ROOT / path
    pattern = re.compile(rf"(<!-- exam:{kind} -->)(.*?)(<!-- /exam -->)", re.S)
    text = file.read_text()
    assert pattern.search(text), f"{path}: no marker exam:{kind}"
    file.write_text(pattern.sub(lambda m: f"{m[1]}\n{content}\n{m[3]}" if kind != "cell" else f"{m[1]}{content}{m[3]}", text))


if __name__ == "__main__":
    for path in ("README.md", "MODEL_CARD.md"):
        fill(path, "table", table("en"))
    fill("README.fr.md", "table-fr", table("fr"))
    fill("CHANGELOG.md", "cell", cell())
