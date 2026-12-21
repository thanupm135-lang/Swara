"""Optional local IndicTrans2 inference. Model files must already exist on disk."""
import logging
import os
import re
from functools import lru_cache
from pathlib import Path
from threading import Lock

logger = logging.getLogger(__name__)
LANG_CODES = {"kn": "kan_Knda", "hi": "hin_Deva", "ta": "tam_Taml", "te": "tel_Telu"}
_inference_lock = Lock()


@lru_cache(maxsize=1)
def _load_onnx(model_dir: str):
    from services.ai.onnx_inference import IndicTransONNX
    if not Path(model_dir, "encoder_model.onnx").is_file():
        raise FileNotFoundError("Local ONNX translation model is missing")
    return IndicTransONNX(model_dir)


def translate_onnx(text: str, source_code: str) -> str | None:
    if source_code not in LANG_CODES:
        return None
    default_dir = Path(__file__).resolve().parents[2] / "models" / "indictrans2-onnx-int8"
    model_dir = os.getenv("INDICTRANS_ONNX_DIR", str(default_dir))
    if not Path(model_dir, "encoder_model.onnx").is_file():
        return None
    try:
        with _inference_lock:
            model = _load_onnx(model_dir)
            sentences = re.split(r"(?<=[.!?।])\s+|\n+", text.strip())
            chunks = []
            for sentence in sentences:
                words = sentence.split()
                while words:
                    chunk = []
                    while words and (not chunk or len(" ".join(chunk)) + len(words[0]) < 500):
                        chunk.append(words.pop(0))
                    chunks.append(" ".join(chunk))
            results = [model.translate(chunk, src_lang=LANG_CODES[source_code], tgt_lang="eng_Latn", max_new_tokens=512).strip() for chunk in chunks]
            return " ".join(results) if results and all(results) else None
    except Exception:
        logger.exception("Local ONNX translation failed")
        return None


@lru_cache(maxsize=1)
def _load_model(model_dir: str):
    import torch
    from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
    from IndicTransToolkit.processor import IndicProcessor

    if not Path(model_dir).is_dir():
        raise ValueError("INDICTRANS_MODEL_DIR must point to an existing local model directory")
    tokenizer = AutoTokenizer.from_pretrained(model_dir, trust_remote_code=True, local_files_only=True)
    model = AutoModelForSeq2SeqLM.from_pretrained(
        model_dir, trust_remote_code=True, local_files_only=True
    ).to("cpu").eval()
    return torch, tokenizer, model, IndicProcessor(inference=True)


def translate_locally(text: str, source_code: str) -> str | None:
    model_dir = os.getenv("INDICTRANS_MODEL_DIR", "").strip()
    if not model_dir or source_code not in LANG_CODES:
        return None
    try:
        # The processor and model are shared across requests.
        with _inference_lock:
            torch, tokenizer, model, processor = _load_model(model_dir)
            batch = processor.preprocess_batch([text], src_lang=LANG_CODES[source_code], tgt_lang="eng_Latn")
            inputs = tokenizer(batch, padding=True, return_tensors="pt", truncation=False)
            with torch.inference_mode():
                tokens = model.generate(**inputs, max_new_tokens=512, num_beams=5)
            decoded = tokenizer.batch_decode(tokens, skip_special_tokens=True, clean_up_tokenization_spaces=True)
            result = processor.postprocess_batch(decoded, lang="eng_Latn")[0].strip()
            return result or None
    except Exception:
        logger.exception("Local IndicTrans2 translation failed")
        return None
