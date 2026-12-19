"""Generate complete, on-demand Pretendard subsets with fonttools[woff].

Run from any directory: python scripts/subset-fonts.py
The generated fonts/CSS are checked in; normal npm builds need no Python.

한글은 두 단계로 나눈다.
- hangul-core: 지금 블로그 글과 화면 문구에 실제로 쓰인 글자. 거의 모든 페이지가 이것만 받는다.
- hangul-NN: core에 없는 나머지 한글을 코드 순서대로 1,024자 블록으로.
같은 굵기에서 unicode-range가 겹치면 나중에 선언한 규칙을 먼저 찾으므로(CSS Fonts 4),
core를 마지막에 정확한 목록으로 두고 블록은 "U+AC00-AFFF" 같은 한 줄 범위로 둔다.
블록끼리는 겹치지 않아 core에 없는 글자 하나에 블록 파일 하나만 받고, 렌더링을 막는 CSS도 작아진다.
"""

import re
from collections import defaultdict
from pathlib import Path

from fontTools import subset
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src/assets/fonts/pretendard-source"
OUTPUT = ROOT / "src/assets/fonts/pretendard-subsets"
CSS = ROOT / "src/app/styles/pretendard.css"
# core 글자를 모을 곳: 글 본문과 화면 문구. 새 글에 처음 쓰는 글자는 그 글자의 블록 파일에서 받아지므로
# 다시 생성하지 않아도 깨지지 않고, 다시 생성하면 core에 들어간다.
CORE_SOURCES = [(ROOT / "content", ("*.md", "*.mdx")), (ROOT / "src", ("*.ts", "*.tsx"))]
HANGUL_FIRST, HANGUL_LAST = 0xAC00, 0xD7A3
HANGUL_BLOCK = 1024
HANGUL_SYLLABLE = re.compile(f"[{chr(HANGUL_FIRST)}-{chr(HANGUL_LAST)}]")
# Medium(500)은 넣지 않는다: font-weight 500은 브라우저가 Regular(400)로 그린다.
# 굵기 하나가 첫 로드 폰트 약 200KB(당시 latin + 상용 한글)를 차지해서 뺐다.
WEIGHTS = {"Regular": 400, "Bold": 700}


# 거의 모든 페이지에 나오는 한글 외 글자: 영문·숫자, 라틴-1, 문장부호·화살표·수학 기호 일부,
# CJK 문장부호(「」 등), 한글 자모, 전각 기호. 나머지(그리스·키릴·가나·기타 기호)는 "symbols"로
# 따로 묶어, 그 글자가 실제로 나오는 페이지에서만 받게 한다.
LATIN_RANGES = [
    (0x20, 0x7E), (0xA0, 0xFF), (0x131, 0x131), (0x152, 0x153), (0x2BC, 0x2BC),
    (0x2C6, 0x2C6), (0x2DA, 0x2DA), (0x2DC, 0x2DC), (0x2000, 0x206F), (0x2074, 0x2074),
    (0x20AC, 0x20AC), (0x2122, 0x2122), (0x2190, 0x2199), (0x2212, 0x2212), (0x2215, 0x2215),
    (0x3000, 0x303F), (0x3131, 0x318E), (0xFF01, 0xFF60),
    # 글과 화면에 실제로 나오는 기호: ≈ ≤ ≥, 헤더 검색 버튼의 ⌘, 목록 기호 ▪ ● ◦
    (0x2248, 0x2248), (0x2264, 0x2265), (0x2318, 0x2318), (0x25AA, 0x25AA), (0x25CF, 0x25CF), (0x25E6, 0x25E6),
]


def is_latin(codepoint):
    return any(start <= codepoint <= end for start, end in LATIN_RANGES)


# 화면에 나오지 않는 코드 주석: /* … */, 줄 전체 // 주석, 코드 뒤 " // " 주석, JSX {/* … */}
# scripts/font-css.mjs의 usedHangul(npm run fonts:check)도 같은 규칙으로 센다.
CODE_COMMENT = re.compile(r"/\*[\s\S]*?\*/|^\s*//.*$|\s//\s.*$", re.MULTILINE)


def used_hangul():
    """글과 화면 문구에 쓰인 한글 음절. 테스트 파일과 코드 주석은 화면에 나오지 않으므로 뺀다."""
    found = set()
    for folder, patterns in CORE_SOURCES:
        for pattern in patterns:
            for path in folder.rglob(pattern):
                if ".test." in path.name:
                    continue
                text = path.read_text("utf8")
                if path.suffix in (".ts", ".tsx"):
                    text = CODE_COMMENT.sub("", text)
                found.update(ord(ch) for ch in HANGUL_SYLLABLE.findall(text))
    return found


def groups_for(codepoints, core):
    groups = defaultdict(set)
    for codepoint in sorted(codepoints):
        if is_latin(codepoint):
            name = "latin"
        elif not HANGUL_FIRST <= codepoint <= HANGUL_LAST:
            name = "symbols"
        elif codepoint in core:
            name = "hangul-core"
        else:
            name = f"hangul-{(codepoint - HANGUL_FIRST) // HANGUL_BLOCK:02d}"
        groups[name].add(codepoint)
    return groups


def declared_range(group, codepoints):
    """CSS에 적을 unicode-range. 한글 블록은 범위 한 줄로 쓰고,
    그 안의 core 글자는 나중에 선언된 core 규칙이 먼저 맡는다."""
    block = group.removeprefix("hangul-")
    if block.isdigit():
        start = HANGUL_FIRST + int(block) * HANGUL_BLOCK
        return f"U+{start:X}-{min(start + HANGUL_BLOCK - 1, HANGUL_LAST):X}"
    return unicode_ranges(codepoints)


def unicode_ranges(codepoints):
    result = []
    start = end = None
    for codepoint in sorted(codepoints):
        if end is not None and codepoint == end + 1:
            end = codepoint
            continue
        if start is not None:
            result.append(f"U+{start:X}" if start == end else f"U+{start:X}-{end:X}")
        start = end = codepoint
    if start is not None:
        result.append(f"U+{start:X}" if start == end else f"U+{start:X}-{end:X}")
    return ",".join(result)


def outline(glyphs, name):
    pen = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(pen)
    return pen.value


def rename_subset(font, label, group):
    # The upstream OFL reserves "Pretendard"; give modified font files a new name.
    names = {
        1: "Blog Sans", 2: label, 3: f"BlogSans-{label}-{group}",
        4: f"Blog Sans {label}", 6: f"BlogSans-{label}-{group}",
        16: "Blog Sans", 17: label, 18: f"Blog Sans {label}",
        21: "Blog Sans", 22: label,
    }
    for record in font["name"].names:
        if record.nameID in names:
            record.string = names[record.nameID].encode(record.getEncoding())


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    core = used_hangul()
    print(f"core Hangul: {len(core):,} syllables used in content and UI")
    rules = ["/* Generated by scripts/subset-fonts.py; do not edit by hand. */"]
    expected_files = set()
    for label, weight in WEIGHTS.items():
        source = SOURCE / f"Pretendard-{label}.woff2"
        original = TTFont(source)
        cmap = original.getBestCmap()
        original_glyphs = original.getGlyphSet()
        covered = set()
        initial_bytes = 0
        groups = groups_for(cmap, core)
        # core를 마지막에 선언한다(겹치는 범위는 마지막 규칙을 먼저 찾음).
        for group in sorted(groups, key=lambda name: (name == "hangul-core", name)):
            codepoints = groups[group]
            font = TTFont(source)
            options = subset.Options()
            options.layout_features = ["*"]
            options.name_IDs = ["*"]  # Preserve copyright and license metadata.
            options.name_languages = ["*"]
            options.glyph_names = True
            options.notdef_outline = True
            subsetter = subset.Subsetter(options=options)
            subsetter.populate(unicodes=codepoints)
            subsetter.subset(font)
            rename_subset(font, label, group)
            filename = f"BlogSans-{label}-{group}.woff2"
            target = OUTPUT / filename
            font.flavor = "woff2"
            font.save(target)
            expected_files.add(filename)

            # Validate the encoded output, not just the in-memory subset.
            saved = TTFont(target)
            saved_cmap = saved.getBestCmap()
            glyphs = saved.getGlyphSet()
            assert codepoints <= saved_cmap.keys(), f"Missing characters: {filename}"
            for codepoint in codepoints:
                old_name, new_name = cmap[codepoint], saved_cmap[codepoint]
                assert original_glyphs[old_name].width == glyphs[new_name].width
                assert outline(original_glyphs, old_name) == outline(glyphs, new_name)
            assert not covered & codepoints, f"Overlapping unicode ranges: {filename}"
            covered.update(codepoints)
            if group in ("latin", "hangul-core"):
                initial_bytes += target.stat().st_size
            rules.append(
                '@font-face {\n  font-family: "Blog Sans";\n'
                f'  src: url("../../assets/fonts/pretendard-subsets/{filename}") format("woff2");\n'
                f"  font-weight: {weight};\n  font-style: normal;\n  font-display: swap;\n"
                f"  unicode-range: {declared_range(group, codepoints)};\n}}"
            )
            saved.close()
            font.close()
        assert covered == cmap.keys(), f"Incomplete coverage for {label}"
        print(f"{label}: all {len(covered):,} characters and outlines verified; "
              f"latin + core Hangul {initial_bytes:,} / {source.stat().st_size:,} bytes")
        original.close()

    # Retain the Arial metric overrides previously generated by next/font/local.
    rules.append('''@font-face {
  font-family: "Pretendard Fallback";
  src: local("Arial");
  ascent-override: 93.76%;
  descent-override: 23.75%;
  line-gap-override: 0%;
  size-adjust: 101.55%;
}

:root {
  --font-pretendard: "Blog Sans", "Pretendard Fallback";
}''')
    CSS.write_text("\n\n".join(rules) + "\n")
    for stale in OUTPUT.glob("*.woff2"):
        if stale.name not in expected_files:
            stale.unlink()


if __name__ == "__main__":
    main()
