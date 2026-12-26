"""Station names as a reader expects them: "ROMA TERMINI" becomes "Roma Termini"."""

import re

SMALL = {
    "di", "del", "della", "dello", "dei", "degli", "delle", "al", "allo", "alla", "ai", "in", "sul", "sulla",
    "e", "la", "le", "da", "a", "ed", "nel", "nella",
}  # fmt: skip
WHOLE = {
    "BOLOGNA C.LE": "Bologna Centrale",
    "FIRENZE S.MARIA NOVELLA": "Firenze Santa Maria Novella",
    "VENEZIA S.LUCIA": "Venezia Santa Lucia",
    "FORLI'": "Forlì",
    "Casalnuovo(new)": "Casalnuovo",
    "NA Afragola PES": "Napoli Afragola",
    "REGGIO EMILIA AV": "Reggio Emilia AV",
}
ACCENTS = {"A'": "à", "E'": "è", "I'": "ì", "O'": "ò", "U'": "ù"}


def capital(word: str) -> str:
    return re.sub(r"(^|[.'(])(\w)", lambda m: m[1] + m[2].upper(), word.lower())


def accented(name: str) -> str:
    """An accent on the last letter is often written as an apostrophe."""
    name = re.sub(r"(?<=\w)([AEIOUaeiou]')(?=\W|$)", lambda m: ACCENTS[m[1].upper()], name)
    return name.replace(" D'", " d'")


def tidy(name: str) -> str:
    if name in WHOLE:
        return WHOLE[name]
    name = re.sub(r"^(?:Stazione di|Fermata) ", "", " ".join(name.split()))
    name = re.sub(r" Fermata \(SA\)$", "", name)
    if not (name.upper() == name or name.lower() == name):
        return accented(name)
    words = [[capital(part) for part in word.split("-")] for word in name.split(" ")]
    parts = ["-".join(word) for word in words]
    shown = [part.lower() if k and part.lower() in SMALL else part for k, part in enumerate(parts)]
    return accented(re.sub(r"\bS\.(?=\w)", "S. ", " ".join(shown)))
