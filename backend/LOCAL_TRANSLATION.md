# Local translation

The backend translates Kannada, Hindi, Tamil and Telugu with a locally running IndicTrans2 ONNX model. No translation API, billing account or credit card is required. The model runs on the CPU and loads on the first request.

From `Swara/backend`, install the dependencies into the backend virtual environment and download the model once.

```powershell
.\venv\Scripts\python.exe -m pip install -r requirements-translation.txt
.\venv\Scripts\hf.exe download hari31416/indictrans2-indic-en-dist-200M-ONNX-int8 --local-dir .\models\indictrans2-onnx-int8
```

The model is already downloaded in this workspace. Its files are ignored by Git due to their size. Restart the backend after installing dependencies or changing code. To use another local directory, set `INDICTRANS_ONNX_DIR` in `backend/.env`.

The [ONNX model bundle](https://huggingface.co/hari31416/indictrans2-indic-en-dist-200M-ONNX-int8) is published as MIT-licensed. The Python inference and preprocessing adaptations are attributed in their source files and `services/ai/INDICTRANS_LICENSE.txt`.

When the model cannot translate, the API returns an empty translation and the form displays an availability message. Students can enter or edit the English complaint independently. The original transcript remains separate.

## Full recording transcription

Browser speech recognition may omit words. Install the local speech model from the backend directory when full-recording transcription is needed.

```powershell
.\venv\Scripts\python.exe -m pip install -r requirements-speech.txt
.\venv\Scripts\hf.exe download Systran/faster-whisper-medium --local-dir .\models\faster-whisper-medium
```

The backend automatically detects this directory after restart. For another location, set `STT_PROVIDER=faster_whisper` and `WHISPER_MODEL_SIZE` to its absolute directory in `backend/.env`. The complaint form transcribes finished recordings locally when the model is available. Review the transcript before submitting.
