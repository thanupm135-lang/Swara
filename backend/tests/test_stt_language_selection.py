from pathlib import Path
from types import SimpleNamespace

from services.ai import stt_service


def test_preserves_selected_language_even_when_confidence_is_low(monkeypatch):
    calls = []

    class Model:
        def transcribe(self, path, language=None, **options):
            calls.append((language, options['task']))
            text, score, detected = (
                ('ಅಸ್ಪಷ್ಟ', -1.4, 'kn') if language == 'kn' else
                ('My college Wi-Fi is unavailable.', -0.9, 'en')
            )
            return iter([SimpleNamespace(text=text, avg_logprob=score)]), SimpleNamespace(language=detected)

    monkeypatch.setattr(stt_service.settings, 'STT_PROVIDER', 'faster_whisper')
    monkeypatch.setattr(stt_service, '_HAS_FASTER_WHISPER', True)
    monkeypatch.setattr(stt_service, '_faster_whisper_model', lambda _: Model())
    result = stt_service.transcribe_audio_file(Path('test.webm'), 'kn', True)
    assert calls == [('kn', 'transcribe'), ('kn', 'transcribe')]
    assert result['language'] == 'kn'
    assert result['transcript'] == ''
    assert result['success'] is False


def test_local_language_transcript_and_audio_translation_are_separate(monkeypatch):
    class Model:
        def transcribe(self, path, language=None, **options):
            text = 'My hall ticket is missing.' if options['task'] == 'translate' else 'ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಬಂದಿಲ್ಲ'
            return iter([SimpleNamespace(text=text, avg_logprob=-0.5)]), SimpleNamespace(language='kn')

    monkeypatch.setattr(stt_service.settings, 'STT_PROVIDER', 'faster_whisper')
    monkeypatch.setattr(stt_service, '_HAS_FASTER_WHISPER', True)
    monkeypatch.setattr(stt_service, '_faster_whisper_model', lambda _: Model())
    result = stt_service.transcribe_audio_file(Path('test.webm'), 'kn', True)
    assert result['transcript'] == 'ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಬಂದಿಲ್ಲ'
    assert result['audio_english_translation'] == 'My hall ticket is missing.'
