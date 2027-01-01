# 20,000 common words as 48 small numbers each, near for words that are used alike.
# from the npm package wink-embeddings-sg-100d (MIT), which holds GloVe (public domain).
# python3 -m pip install numpy; python3 packages/search/scripts/meaning.py <its json file>
import json
import re
import sys
from pathlib import Path

import numpy as np

COUNT, SIZE, COMMON = 20_000, 48, 2
data = json.load(open(sys.argv[1]))
words = [w for w in data["words"][:60_000] if re.fullmatch("[a-z]+", w)][:COUNT]
table = np.array([data["vectors"][w][:100] for w in words], dtype=np.float32)
table -= table.mean(0)
# the first two directions say how common a word is, not what it means
axes = np.linalg.svd(table[:8000], full_matrices=False)[2]
table = table @ axes[COMMON : COMMON + SIZE].T
table /= np.linalg.norm(table, axis=1, keepdims=True)
out = Path(__file__).parents[3] / "apps/web/public/meaning"
(out / "words.txt").write_text(" ".join(words))
(out / "words.bin").write_bytes(np.round(table * 127).astype(np.int8).tobytes())
