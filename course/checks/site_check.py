"""Checks the participant site and the decks before they are published.

Usage: `uv run python course/checks/site_check.py`, from the repository root. Standard library only.
"""

from urllib.parse import urlsplit
from pathlib import Path
from typing import Any
import json
import sys
import re


SITE = Path("site")
LANGUAGES = ("fr", "en")

FENCE = re.compile(r"^[ \t]*```(\S*)[^\n]*\n(.*?)^[ \t]*```[ \t]*$", re.MULTILINE | re.DOTALL)
HEADING = re.compile(r"^(#{1,4}) (.*)$", re.MULTILINE)
DURATION = re.compile(r"\((\d+) min\)")
MARKDOWN_LINK = re.compile(r"\]\(([^)\s]+)\)")
HTML_LINK = re.compile(r'\b(?:href|src|data-src)="([^"]+)"')
CSS_LINK = re.compile(r'url\("([^")]+)"\)')
SLIDE = re.compile(r'<section class="slide[ "].*?</section>', re.DOTALL)
PLACEHOLDER = re.compile(r"\{\w+\}")

errors: list[str] = []


def check(condition: bool, message: str) -> None:
    """Records a failure when the condition is false."""
    if not condition:
        errors.append(message)


def read(path: Path) -> str:
    """Reads a text file, or records that it is missing."""
    check(path.is_file(), f"{path}: missing file")
    return path.read_text(encoding="utf-8") if path.is_file() else ""


def load(path: Path) -> Any:  # noqa: ANN401
    """Reads a JSON file; an invalid or missing file is recorded and read as empty."""
    try:
        return json.loads(read(path) or "{}")
    except json.JSONDecodeError as error:
        errors.append(f"{path}: invalid JSON ({error})")
        return {}


def outline(text: str) -> dict[str, Any]:
    """The structure that must be the same in both languages."""
    prose = FENCE.sub("", text)
    return {
        "headings": [(len(level), DURATION.findall(title)) for level, title in HEADING.findall(prose)],
        "code blocks": [language for language, _ in FENCE.findall(text)],
        "checkboxes": prose.count("- [ ]"),
        "callouts": len(re.findall(r"^> \*\*", prose, re.MULTILINE)),
    }


def check_link(target: str, source: Path, base: Path, steps: set[int]) -> None:
    """Checks one internal link, relative to the folder of the page that shows it."""
    if target.startswith("#/"):
        parts = target[2:].split("/")
        known = parts[0] in {"", "backlog", "animer", "fichiers", "suivi"}
        if parts[0] == "etape":
            known = len(parts) > 1 and parts[1].isdigit() and int(parts[1]) in steps
        check(known, f"{source}: unknown route {target}")
        return
    url = urlsplit(target)
    if url.scheme or url.netloc or not url.path:
        return
    # Screenshots are optional: the slide keeps its placeholder until the file exists.
    if url.path.startswith("captures/") and url.path.endswith(".png"):
        return
    check((base / url.path).exists(), f"{source}: broken link {target}")


def check_course() -> set[int]:
    """Steps, sessions and one page and quiz per step in each language."""
    course = load(SITE / "content/parcours.json")
    steps = course.get("steps", [])
    numbers = [step["n"] for step in steps]
    check(numbers == list(range(len(steps))) and bool(steps), "parcours.json: steps must be numbered from 0")
    for item in [*course.get("sessions", []), *steps]:
        for field in ("title", "short", "heading", "summary"):
            if field in item:
                check(all(item[field].get(lang) for lang in LANGUAGES), f"parcours.json: {field} of {item['n']}")

    pages = {
        lang: {p.relative_to(SITE / "content" / lang) for p in (SITE / "content" / lang).rglob("*.md")}
        for lang in LANGUAGES
    }
    check(pages["fr"] == pages["en"], f"content: pages differ between languages: {pages['fr'] ^ pages['en']}")
    for step in steps:
        page = Path("etapes") / f"{step['slug']}.md"
        check(page in pages["fr"], f"content: no page for step {step['n']} ({page})")
    for page in sorted(pages["fr"] & pages["en"]):
        french, english = (outline(read(SITE / "content" / lang / page)) for lang in LANGUAGES)
        for key, value in french.items():
            check(value == english[key], f"content/{page}: {key} differ between languages")
    return set(numbers)


def check_quizzes(steps: set[int]) -> None:
    """Both languages ask the same questions and accept the same answers."""
    for n in sorted(steps):
        french, english = (load(SITE / "quiz" / lang / f"etape-{n}.json").get("questions", []) for lang in LANGUAGES)
        check(bool(french) and len(french) == len(english), f"quiz {n}: question count differs or is zero")
        for i, pair in enumerate(zip(french, english, strict=False), start=1):
            for lang, question in zip(LANGUAGES, pair, strict=True):
                complete = all(question.get(field) for field in ("q", "options", "answer", "hint", "explain"))
                check(complete, f"quiz/{lang}/etape-{n}.json: question {i} is incomplete")
                in_range = all(0 <= a < len(question.get("options", [])) for a in question.get("answer", []))
                check(in_range, f"quiz/{lang}/etape-{n}.json: question {i} has an answer out of range")
            first, second = pair
            same = first.get("answer") == second.get("answer")
            same = same and len(first.get("options", [])) == len(second.get("options", []))
            check(same, f"quiz {n}: question {i} differs between languages")


def check_strings() -> None:
    """Interface strings exist in both languages and every key the site uses is defined."""
    french, english = (load(SITE / "i18n" / f"{lang}.json") for lang in LANGUAGES)
    check(french.keys() == english.keys(), f"i18n: keys differ: {sorted(french.keys() ^ english.keys())}")
    for key in french.keys() & english.keys():
        same = sorted(PLACEHOLDER.findall(french[key])) == sorted(PLACEHOLDER.findall(english[key]))
        check(same, f"i18n: placeholders of {key} differ")

    used = set(re.findall(r'data-i18n(?:-aria-label)?="([^"]+)"', read(SITE / "index.html")))
    for script in SITE.glob("*.js"):
        code = read(script)
        used.update(re.findall(r"\bt\('([\w.]+)'", code))
        used.update(f"{key}.{form}" for key in re.findall(r"\btn\('([\w.]+)'", code) for form in ("one", "other"))
    check(used <= french.keys(), f"i18n: undefined keys: {sorted(used - french.keys())}")


def check_decks() -> None:
    """Every slide carries the same number of French and English texts."""
    decks = sorted((SITE / "deck").glob("*.html"))
    check(bool(decks), "deck: no slides found")
    for deck in decks:
        slides = SLIDE.findall(read(deck))
        check(bool(slides), f"{deck}: no slides found")
        for number, slide in enumerate(slides, start=1):
            french, english = (slide.count(f' lang="{lang}"') for lang in LANGUAGES)
            check(french == english > 0, f"{deck}: slide {number} has {french} French and {english} English texts")
            same = slide.count("data-fr=") == slide.count("data-en=")
            check(same, f"{deck}: slide {number} has a block name in one language only")


def check_links(steps: set[int]) -> None:
    """No broken internal link, and no reference to a course file that does not exist."""
    for page in [SITE / "index.html", *(SITE / "deck").glob("*.html")]:
        for target in HTML_LINK.findall(read(page)):
            if target != "#main-content":
                check_link(target, page, page.parent, steps)
    for sheet in [SITE / "style.css", SITE / "deck/deck.css"]:
        for target in CSS_LINK.findall(read(sheet)):
            check_link(target, sheet, sheet.parent, steps)
    for page in (SITE / "content").rglob("*.md"):
        text = read(page)
        # Markdown pages are rendered inside index.html, so their links are relative to the site root.
        for target in MARKDOWN_LINK.findall(FENCE.sub("", text)):
            check_link(target, page, SITE, steps)
        for language, body in FENCE.findall(text):
            if language == "diagram":
                for target in re.findall(r"^src:\s*(\S+)", body, re.MULTILINE):
                    check_link(target, page, SITE, steps)
        for path in re.findall(r"\bcourse/[\w./-]*[\w/]", text):
            check(Path(path).exists(), f"{page}: {path} does not exist in the repository")


def main() -> int:
    """Runs every check and prints the failures."""
    steps = check_course()
    check_quizzes(steps)
    check_strings()
    check_decks()
    check_links(steps)
    for message in errors:
        print(f"FAIL  {message}")  # noqa: T201
    print(f"{len(errors)} problem(s) found" if errors else "Site OK")  # noqa: T201
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
