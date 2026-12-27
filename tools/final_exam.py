"""Writes the figures of the final test (docs/final-exam.json) into the documents: python tools/final_exam.py

The figures live in one file. Each place that shows them sits between markers, `<!-- exam:table -->` and
`<!-- /exam -->` (English table), `exam:table-fr` (French table), `exam:cell` (the cell of the present `standard` in the changelog).
For a new model: move the present figures to "previous", write the new ones, change "model", run this again.
"""

import json
import re
from pathlib import Path

ROOT = Path(__file__).parents[1]
EXAM = json.loads((ROOT / "docs/final-exam.json").read_text())
BEFORE = EXAM["previous"]
PUBLISHED = "standard " + json.loads((ROOT / "models/standard/model.json").read_text())["version"]
IS_CURRENT = EXAM["model"] == PUBLISHED  # the test takes hours: a new model can be ready before its figures

TEXT = {
    "en": dict(
        thousands=",", decimal=".", percent="%", of="of", median="Median delay", unit="s",
        head="Final test, score known", main="Main set", single="Single notes found",
        chords="Chords and two hands, every note found", wrong="Wrong notes played that are noticed",
        alarms="Right steps with a wrong note reported", accepted="Steps with a mistake taken as right",
        devices="Devices (phones, tablets, poor microphones, out-of-tune pianos)", worst="worst family",
        videos="Real videos of a digital piano", notes="Notes found", chords_short="Chords found",
        note=(
            "**Better than {before}**: complete chords, and wrong notes reported when the player was right. "
            "**Worse**: the model notices fewer of the wrong notes played, {wrong} instead of {wrong_before} and {wrong_devices} instead of "
            "{wrong_devices_before} on devices, where it also takes a step with a mistake as right more often, {accepted} of them instead of {accepted_before}.\n\n"
            "These recordings were kept apart from the start: no model learned from them, and no setting was chosen on them. "
            "But the results of {before} showed what to work on for the next version, so this test is no longer as blind as the first time. "
            "The figures come through the decision logic of the application that first used the model. It computes the same as this library "
            "and gives the same counts on 424 other scenes; the half second of silence that this library adds before each sound only moves some notes by 0.02 s, and changes one note in two of these scenes. "
            "`small` did not take this test."
        ),
        older="**These figures are not those of `{published}`**, whose test is not finished, but of the version before it, `{model}`.",
    ),
    "fr": dict(
        thousands=" ", decimal=",", percent=" %", of="sur", median="Délai médian", unit="s",
        head="Examen final, partition connue", main="Ensemble principal", single="Notes seules trouvées",
        chords="Accords et deux mains, toutes les notes trouvées", wrong="Fausses notes jouées et signalées",
        alarms="Étapes justes avec une fausse note signalée", accepted="Étapes avec une erreur, prises pour justes",
        devices="Appareils (téléphones, tablettes, micros médiocres, pianos désaccordés)", worst="pire famille",
        videos="Vraies vidéos d'un piano numérique", notes="Notes trouvées", chords_short="Accords trouvés",
        note=(
            "**Mieux que {before}** : les accords complets, et les fausses notes signalées alors que le pianiste avait bien joué. "
            "**Moins bien** : le modèle repère moins de fausses notes jouées, {wrong} au lieu de {wrong_before}, et {wrong_devices} au lieu de "
            "{wrong_devices_before} sur les appareils, où il prend aussi plus souvent pour juste une étape avec une erreur, {accepted} au lieu de {accepted_before}.\n\n"
            "Ces enregistrements ont été mis de côté depuis le début : aucun modèle n'a appris dessus, aucun réglage n'y a été choisi. "
            "Mais les résultats de {before} ont montré ce qu'il fallait travailler pour la version suivante : cet examen n'est donc plus aussi neutre que la première fois. "
            "Les chiffres passent par la logique de décision de l'application qui a d'abord employé le modèle. Elle calcule la même chose que cette bibliothèque "
            "et donne les mêmes comptes sur 424 autres scènes ; la demi-seconde de silence que la bibliothèque ajoute avant chaque son déplace seulement quelques notes de 0,02 s, et change une note dans deux de ces scènes. "
            "`small` n'a pas passé cet examen."
        ),
        older="**Ces chiffres ne sont pas ceux de `{published}`**, dont l'examen n'est pas fini, mais ceux de la version précédente, `{model}`.",
    ),
}


def number(value, t, digits=0):
    text = f"{value:,.{digits}f}".replace(",", "\0").replace(".", t["decimal"]).replace("\0", t["thousands"])
    return text


def percent(counts, t, digits=1):
    return f"{number(100 * counts[0] / counts[1], t, digits)}{t['percent']}"


def share(counts, t, digits=1):
    return f"{percent(counts, t, digits)} ({number(counts[0], t)} {t['of']} {number(counts[1], t)})"


def column(exam: dict, language: str) -> list:
    """The cells of one version, from top to bottom. An empty cell stands on the line of a title."""
    t, main, devices, videos = TEXT[language], exam["main"], exam["devices"], exam["videos"]
    name = "worstName" if language == "en" else "worstNameFr"

    def family(kind):
        figures = devices[kind]
        named = f" ({figures[name]})" if name in figures else ""
        return (
            f"{number(figures['percent'], t, 1)}{t['percent']} ({t['of']} {number(figures['of'], t)}), "
            f"{t['worst']} {number(figures['worst'], t, 1)}{t['percent']}{named}"
        )

    def out_of(counts):
        return f"{number(counts[0], t)} {t['of']} {number(counts[1], t)}"

    return [
        "", share(main["single"], t), share(main["chords"], t), share(main["wrongNoticed"], t), share(main["falseAlarms"], t, 2),
        share(main["mistakesAccepted"], t, 2), f"{number(main['medianDelay'], t, 2)} {t['unit']}",
        "", family("single"), family("chords"), share(devices["wrongNoticed"], t), share(devices["falseAlarms"], t, 2),
        share(devices["mistakesAccepted"], t, 2),
        "", out_of(videos["single"]), out_of(videos["chords"]),
    ]


def table(language: str) -> str:
    t = TEXT[language]
    labels = [
        f"**{t['main']}**", t["single"], t["chords"], t["wrong"], t["alarms"], t["accepted"], t["median"],
        f"**{t['devices']}**", t["single"], t["chords"], t["wrong"], t["alarms"], t["accepted"],
        f"**{t['videos']}**", t["notes"], t["chords_short"],
    ]
    rows = zip(labels, column(EXAM, language), column(BEFORE, language))
    note = t["note"].format(
        before=BEFORE["model"].split()[-1],
        wrong=percent(EXAM["main"]["wrongNoticed"], t), wrong_before=percent(BEFORE["main"]["wrongNoticed"], t),
        wrong_devices=percent(EXAM["devices"]["wrongNoticed"], t), wrong_devices_before=percent(BEFORE["devices"]["wrongNoticed"], t),
        accepted=percent(EXAM["devices"]["mistakesAccepted"], t, 2), accepted_before=percent(BEFORE["devices"]["mistakesAccepted"], t, 2),
    )
    lines = [f"| {t['head']} | `{EXAM['model']}` | `{BEFORE['model']}` |", "|---|--:|--:|", *(f"| {' | '.join(row)} |" for row in rows), "", note]
    if not IS_CURRENT:
        lines = [t["older"].format(published=PUBLISHED, model=EXAM["model"]), "", *lines]
    return "\n".join(lines)


def cell() -> str:
    if not IS_CURRENT:
        return "to come"
    t, main = TEXT["en"], EXAM["main"]
    return f"{percent(main['chords'], t)} of chords, {percent(main['single'], t)} of notes"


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
