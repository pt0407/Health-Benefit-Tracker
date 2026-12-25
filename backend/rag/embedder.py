"""ChromaDB's default embedding model, loaded once and shared.

chromadb's DefaultEmbeddingFunction loads a new copy of the model (over 100 MB)
on every call, so a few requests at once went past the 512 MB limit of a small
server and restarted it. This keeps one copy, embeds one text at a time, and
skips padding short texts to 256 tokens. The vectors are the same.
"""

from functools import lru_cache
from threading import Lock

from chromadb.utils.embedding_functions import DefaultEmbeddingFunction
from chromadb.utils.embedding_functions.onnx_mini_lm_l6_v2 import ONNXMiniLM_L6_V2

_lock = Lock()  # held while loading and running, so there is only ever one copy


@lru_cache(maxsize=1)
def _load_model() -> ONNXMiniLM_L6_V2:
    model = ONNXMiniLM_L6_V2()
    model._download_model_if_not_exists()
    model.tokenizer.no_padding()  # safe because texts are embedded one at a time
    return model


class SharedEmbeddingFunction(DefaultEmbeddingFunction):
    """Keeps the "default" name, so it opens indexes built with the original."""

    def __call__(self, input):
        vectors = []
        for text in input:
            # Released between texts so one long request does not block the others.
            with _lock:
                vectors.extend(_load_model()([text]))
        return vectors
