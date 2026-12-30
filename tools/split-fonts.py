#!/usr/bin/env python3
"""글꼴 파일을 나눠요: 자주 쓰는 글자 묶음(.0) 하나와 나머지 한글 묶음(.1~). 브라우저가 화면에 나온 글자가 든 묶음만 받아요(unicode-range).
글자 모양은 원본에서 그대로 옮겨요. 원본(fonts/*.woff2)은 지우지 않아요. 글꼴을 바꿨을 때만 저장소 맨 위에서 실행: python3 tools/split-fonts.py
필요한 것: pip install fonttools brotli"""
import re, sys, glob, json, os
from concurrent.futures import ProcessPoolExecutor
from fontTools import subset
from fontTools.ttLib import TTFont

FONTS = [ # (이름, 굵기, 원본)
    ('NanumGothicWeb', '400', 'NanumGothic.subset'), ('NanumGothicWeb', '700', 'NanumGothicBold.subset'),
    ('IBM Plex Sans KR', '400', 'IBMPlexSansKR-Regular.subset'), ('IBM Plex Sans KR', '500', 'IBMPlexSansKR-Medium.subset'),
    ('IBM Plex Sans KR', '600', 'IBMPlexSansKR-SemiBold.subset'), ('IBM Plex Sans KR', '700', 'IBMPlexSansKR-Bold.subset'),
    ('Pretendard', '400', 'Pretendard-Regular.subset'), ('Pretendard', '500', 'Pretendard-Medium.subset'),
    ('Pretendard', '600', 'Pretendard-SemiBold.subset'), ('Pretendard', '700', 'Pretendard-Bold.subset'),
    ('NanumSquareRound', '600 800', 'NanumSquareRoundEB'),
]
PARTS = 7
HAN = lambda c: 0xAC00 <= c <= 0xD7A3
# 이름에 자주 나오는 글자 (화면 글에는 잘 안 나와서 따로 적어요)
NAMES = '가강건경고공곽구국권규균근금기길김나남노누다단담도동라람래량려련렬령로록루류륜률리린림마만매맹명모목묘무문미민박반방배백범변별병보복봉빈빛사상새서석선설섭성세소손솔송수숙순슬승시신심아안애양언엄여연열영예오옥온완왕용우욱운웅원월위유윤율은을음의이익인일임자작장재전정제조종주준중지진찬창채천철초최추춘충치탁태택표하한함해향허헌혁현형혜호홍화환황회효후훈휘휴희'


def common():
    """화면 글(코드 속 문장)과 단어 뜻에 나온 한글"""
    text = ''
    for f in ['app.js', 'demo.js', 'store.js', 'records.js', 'order.js']:
        src = open(f, encoding='utf8').read()
        text += re.sub(r'/\*.*?\*/|(?m:(?:^|\s)//.*$)', ' ', src, flags=re.S)
    for f in glob.glob('imports/*.json') + ['CLAUDE.md', 'README.md', 'test/index.html', 'mbest/index.html']: text += open(f, encoding='utf8').read()
    n = {}
    for c in text:
        if HAN(ord(c)): n[c] = n.get(c, 0) + 1
    return {ord(c) for c in n} | {ord(c) for c in NAMES}


def ranges(cs):
    cs = sorted(cs); out = []; a = b = cs[0]
    for c in cs[1:] + [None]:
        if c is not None and c == b + 1: b = c; continue
        out.append(f'U+{a:X}' if a == b else f'U+{a:X}-{b:X}'); a = b = c
    return ','.join(out)


def one(job):
    src, i, cs = job
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['ccmp', 'locl', 'mark', 'mkmk', 'kern', 'liga', 'clig', 'calt', 'tnum'] # 저절로 켜지는 것 + 표의 숫자(tabular-nums); o.name_IDs = ['*']; o.notdef_outline = True; o.glyph_names = False
    o.passthrough_tables = True; o.recalc_average_width = False; o.recalc_bounds = False; o.prune_unicode_ranges = False; o.legacy_kern = True; o.hinting = True
    f = subset.load_font(f'fonts/{src}.woff2', o); s = subset.Subsetter(o); s.populate(unicodes=cs); s.subset(f)
    p = f'fonts/split/{src.replace(".subset", "")}.{i}.woff2'; subset.save_font(f, p, o); return p, os.path.getsize(p)


def main():
    os.makedirs('fonts/split', exist_ok=True); core = common(); jobs = []; css = []
    for fam, w, src in FONTS:
        have = set(TTFont(f'fonts/{src}.woff2').getBestCmap()); han = {c for c in have if HAN(c)}
        first = (have - han) | (han & core); rest = sorted(han - core); k = -(-len(rest) // PARTS)
        # 자주 쓰는 묶음에 없는 글자는 가나다순으로 나눠요
        # 범위가 겹치면 뒤에 적은 묶음이 이겨요. 그래서 나머지 묶음은 범위를 짧게 적고, 자주 쓰는 묶음을 맨 뒤에 적어요
        parts = [rest[j:j + k] for j in range(0, len(rest), k)]
        for i, cs in [*enumerate(parts, 1), (0, first)]:
            jobs.append((src, i, sorted(cs)))
            rng = ranges(cs) if not i else f'U+{0xAC00 if i == 1 else cs[0]:X}-{(0xD7A3 if i == len(parts) else parts[i][0] - 1):X}'
            css.append(f"@font-face{{font-family:'{fam}';font-weight:{w};font-display:swap;src:url('fonts/split/{src.replace('.subset', '')}.{i}.woff2') format('woff2');unicode-range:{rng}}}")
    with ProcessPoolExecutor(3) as ex:
        for p, n in ex.map(one, jobs):
            if '.0.' in p or '.1.' in p: print(p, round(n / 1024), 'KB')
    print('자주 쓰는 한글', len(core))
    return css


if __name__ == '__main__':
    css = '\n'.join(main()); s = open('style.css', encoding='utf8').read()
    s = re.sub(r'(/\*글꼴 시작.*?\*/\n).*?(/\*글꼴 끝\*/)', lambda m: m[1] + css + '\n' + m[2], s, flags=re.S)
    open('style.css', 'w', encoding='utf8').write(s)
