# Speech and translation setup

The complaint form first uses browser Web Speech recognition and Google Translate through `deep-translator`. Browser recognition may send audio to its provider, and Google receives the finalized text. Both require internet access in many browsers. The Google adapter is unofficial and can be rate limited. No API key is required.

If browser recognition fails, the form tries local faster-whisper for speech. If Google translation fails or is rate limited, the backend tries the local IndicTrans2 ONNX model. The models run on the CPU and load on first use.

From `Swara/backend`, install the dependencies into the backend virtual environment and download the model once.

```powershell
.\venv\Scripts\python.exe -m pip install -r requirements-translation.txt
.\venv\Scripts\hf.exe download hari31416/indictrans2-indic-en-dist-200M-ONNX-int8 --local-dir .\models\indictrans2-onnx-int8
```

The model is already downloaded in this workspace. Its files are ignored by Git due to their size. Restart the backend after installing dependencies or changing code. To use another local directory, set `INDICTRANS_ONNX_DIR` in `backend/.env`.

The [ONNX model bundle](https://huggingface.co/hari31416/indictrans2-indic-en-dist-200M-ONNX-int8) is published as MIT-licensed. The Python inference and preprocessing adaptations are attributed in their source files and `services/ai/INDICTRANS_LICENSE.txt`.

When both translation services fail, the API returns an empty translation and the form displays an availability message. Students can enter or edit the English complaint independently. The original transcript remains separate.

## Full recording transcription

Browser speech recognition may omit words. Install the local speech model from the backend directory when full-recording transcription is needed.

```powershell
.\venv\Scripts\python.exe -m pip install -r requirements-speech.txt
.\venv\Scripts\hf.exe download Systran/faster-whisper-medium --local-dir .\models\faster-whisper-medium
```

The backend automatically detects this directory after restart. For another location, set `STT_PROVIDER=faster_whisper` and `WHISPER_MODEL_SIZE` to its absolute directory in `backend/.env`. Local recognition can update in segments when the browser supports AudioWorklet. The full recording is processed after Stop. Review the transcript before submitting.
