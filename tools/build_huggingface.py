"""Builds the folder to upload to Hugging Face from the files of this repository: python tools/build_huggingface.py

Nothing in huggingface/ is written by hand. Change the originals and run this again.
"""

import hashlib
import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).parents[1]
OUTPUT = ROOT / "huggingface"
REPOSITORY = "https://github.com/SilenceKatharos/pianohear"

HEADER = """---
license: mit
library_name: pianohear
pipeline_tag: audio-classification
tags:
- piano
- music-transcription
- onset-detection
- audio
- onnx
datasets:
- openslr/librispeech_asr
- facebook/multilingual_librispeech
---

"""

USE = f"""
## Use

```sh
pip install huggingface_hub git+https://github.com/SilenceKatharos/pianohear@v0.3.0
```

The first command needs git.

```python
%s```

For the browser, Node, iOS and Android, see [{REPOSITORY.removeprefix('https://')}]({REPOSITORY}).

| File | For |
|---|---|
| `model.onnx` | Python and native applications: sound at 24 kHz in, probabilities out ([how to use it]({REPOSITORY}/blob/main/docs/onnx.md)) |
| `weights.bin` | the JavaScript library |
| `model.json` | shape, version and thresholds, needed by both |
"""

COPIED = [
    *(f"models/{model}/{name}" for model in ("standard", "small") for name in ("model.json", "weights.bin", "model.onnx")),
    "LICENSE",
    "CREDITS.md",
    "docs/noise-credits.txt",
    *(f"docs/images/{picture}-{version}.svg" for picture in ("hero", "highlights", "comparison") for version in ("light", "dark", "light-still", "dark-still")),
    *(f"docs/images/{picture}{width}-{mode}.svg" for picture in ("kinds", "comparison-chords", "comparison-table") for width in ("", "-narrow") for mode in ("light", "dark")),
]
# On the site, the page and its files have different addresses: relative ones do not work in every tag.
FILES = "https://huggingface.co/SilenceKatharos/pianohear/resolve/main"


def model_card() -> str:
    """MODEL_CARD.md with the header Hugging Face needs, a picture and an example."""
    title, body = (ROOT / "MODEL_CARD.md").read_text().split("\n", 1)
    assert title == "# Model card"
    picture = re.search(r"<p><picture>.*?</picture></p>\n", (ROOT / "README.md").read_text(), re.S)[0]
    first, rest = body.split("\n## What it is for", 1)
    example = USE % (ROOT / "examples/python/from_huggingface.py").read_text()
    page = "# pianohear\n\n" + picture + absolute_links(first) + example + "\n## What it is for" + absolute_links(rest)
    return HEADER + re.sub(r'(srcset|src)="(docs/images/)', rf'\1="{FILES}/\2', page)


def absolute_links(text: str) -> str:
    """Links to files that stay on GitHub."""
    copied = {path.removeprefix("models/") for path in COPIED}

    def replace(match):
        path = match[1]
        return match[0] if path in copied or "://" in path else f"]({REPOSITORY}/blob/main/{path}{match[2] or ''})"

    return re.sub(r"\]\(([^)#]+)(#[^)]*)?\)", replace, text)


def config() -> str:
    """Where the files of each model are. Hugging Face counts a download each time this file is asked for."""
    models = {
        name: {
            "version": json.loads((ROOT / f"models/{name}/model.json").read_text())["version"],
            "config": f"{name}/model.json",
            "weights": f"{name}/weights.bin",
            "onnx": f"{name}/model.onnx",
        }
        for name in ("standard", "small")
    }
    return json.dumps({"library_name": "pianohear", "models": models}, indent=2) + "\n"


def main():
    for source in COPIED:
        target = OUTPUT / source.removeprefix("models/")
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / source, target)
    (OUTPUT / "README.md").write_text(model_card())
    (OUTPUT / "config.json").write_text(config())
    files = sorted(path for path in OUTPUT.rglob("*") if path.is_file() and path.name != "SHA256SUMS")
    sums = [f"{hashlib.sha256(path.read_bytes()).hexdigest()}  {path.relative_to(OUTPUT)}" for path in files]
    (OUTPUT / "SHA256SUMS").write_text("\n".join(sums) + "\n")
    print(OUTPUT, len(files) + 1, "files")


if __name__ == "__main__":
    main()
