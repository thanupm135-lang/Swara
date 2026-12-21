import { appendSegmentTranscript, nativeCampusTranscript } from "./speechTranscript.js";

// Process windows in capture order even when a request is slow.
export function createLiveTranscription({ language, transcribe, onText, onError, isActive = () => true }) {
  let queue = Promise.resolve();
  let transcript = "";
  let failed = false;
  return {
    enqueue(blob) {
      queue = queue.then(async () => {
        if (!isActive()) return;
        try {
          const result = await transcribe(blob, language);
          if (!result.success || !result.transcript?.trim()) { failed = true; return; }
          transcript = appendSegmentTranscript(transcript, nativeCampusTranscript(result.transcript, language));
          if (isActive()) onText(transcript);
        } catch {
          failed = true;
          if (isActive()) onError?.();
        }
      });
    },
    async finish() {
      await queue;
      return { transcript, failed };
    },
  };
}
