"""The shared embedding model: same vectors as ChromaDB's default, one copy in memory."""

from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pytest
from chromadb.utils.embedding_functions import DefaultEmbeddingFunction
from chromadb.utils.embedding_functions.onnx_mini_lm_l6_v2 import ONNXMiniLM_L6_V2

import rag.embedder as embedder
from rag.embedder import SharedEmbeddingFunction
from rag.store import ChunkStore, load_programs

TEXTS = ["help paying for groceries", "family with children aged 4 and 8 who needs health coverage " * 8]


@pytest.fixture(scope="module", autouse=True)
def model_available():
    try:
        DefaultEmbeddingFunction()(["probe"])
    except Exception as exc:  # no network to download the model
        pytest.skip(f"embedding model unavailable: {exc}")


def test_vectors_match_chromadb_default():
    expected = DefaultEmbeddingFunction()(TEXTS)
    np.testing.assert_allclose(SharedEmbeddingFunction()(TEXTS), expected, atol=1e-5)


def test_index_and_concurrent_queries_load_the_model_once(monkeypatch, tmp_path):
    # Counted on ChromaDB's own class, so a copy loaded behind our back is caught too.
    loads = []
    original = ONNXMiniLM_L6_V2.__init__
    monkeypatch.setattr(ONNXMiniLM_L6_V2, "__init__",
                        lambda self, *a, **k: loads.append(1) or original(self, *a, **k))
    embedder._load_model.cache_clear()
    store = ChunkStore(tmp_path / "index")
    store.rebuild(load_programs()[:3])
    with ThreadPoolExecutor(6) as pool:
        results = list(pool.map(lambda _: store.query(TEXTS, 3), range(6)))
    assert all(len(hits) == 3 for result in results for hits in result)
    assert len(loads) == 1
