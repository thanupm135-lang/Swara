// SpeechRecognition results are cumulative within one session and reset on restart.
export function createSpeechTranscript() {
  let completed = "";
  let current = "";
  const join = (...parts) => parts.map((part) => part.trim()).filter(Boolean).join(" ");
  return {
    update(results) {
      current = Array.from(results, (result) => result[0]?.transcript || "").join(" ").trim();
      return join(completed, current);
    },
    finishSession() {
      completed = join(completed, current);
      current = "";
      return completed;
    },
  };
}

export function hasSelectedSpeechScript(text, language) {
  const scripts = { kn: /[\u0c80-\u0cff]/u, hi: /[\u0900-\u097f]/u, ta: /[\u0b80-\u0bff]/u, te: /[\u0c00-\u0c7f]/u };
  return language === "en" ? !/[\u0900-\u0dff]/u.test(text) : Boolean(scripts[language]?.test(text));
}

export function appendSegmentTranscript(previous, incoming) {
  const left = (previous || "").trim().split(/\s+/).filter(Boolean);
  const right = (incoming || "").trim().split(/\s+/).filter(Boolean);
  const key = (word) => word.toLocaleLowerCase().replace(/[\p{P}\p{S}]+$/u, "");
  for (let size = Math.min(left.length, right.length, 12); size > 0; size--) {
    if (left.slice(-size).map(key).join(" ") === right.slice(0, size).map(key).join(" ")) {
      return [...left, ...right.slice(size)].join(" ");
    }
  }
  return [...left, ...right].join(" ");
}

// Snapshots contain all audio from the start. Preserve the displayed prefix and
// append only the new suffix when the model revises the boundary.
export function mergeCumulativeTranscript(previous, incoming, final = false) {
  const oldWords = (previous || "").trim().split(/\s+/).filter(Boolean);
  const newWords = (incoming || "").trim().split(/\s+/).filter(Boolean);
  if (!oldWords.length) return newWords.join(" ");
  if (!newWords.length) return oldWords.join(" ");
  const key = (word) => word.toLocaleLowerCase().replace(/[\p{P}\p{S}]+$/u, "");
  const oldKeys = oldWords.map(key);
  const newKeys = newWords.map(key);
  for (let size = Math.min(oldWords.length, 8); size >= 2; size--) {
    const suffix = oldKeys.slice(-size).join(" ");
    // Prefer the latest matching boundary in the cumulative hypothesis.
    for (let end = newWords.length; end >= size; end--) {
      if (newKeys.slice(end - size, end).join(" ") === suffix) {
        const prefix = [...oldWords];
        if (end < newWords.length && newWords[end - 1] === newKeys[end - 1]) {
          prefix[prefix.length - 1] = prefix[prefix.length - 1].replace(/[.!?।]+$/u, "");
        }
        return [...prefix, ...newWords.slice(end)].join(" ");
      }
    }
  }
  if (newWords.slice(0, oldWords.length).join(" ") === oldWords.join(" ")) return newWords.join(" ");
  return (final ? newWords : oldWords).join(" ");
}

// Common spoken campus terms are often returned in Latin script by browser STT.
// Keep unknown words intact so the student can review them without losing meaning.
const CAMPUS_WORDS = {
  kn: {
    nanna: "ನನ್ನ", nan: "ನಾನು", nanu: "ನಾನು", naan: "ನಾನು", naanu: "ನಾನು",
    en: "ಏನ್", yenu: "ಏನು", enu: "ಏನು", madbeku: "ಮಾಡ್ಬೇಕು", madbekkuu: "ಮಾಡ್ಬೇಕು",
    madabeku: "ಮಾಡಬೇಕು", madodu: "ಮಾಡೋದು", agtilla: "ಆಗ್ತಿಲ್ಲ", aagtilla: "ಆಗ್ತಿಲ್ಲ",
    agilla: "ಆಗಿಲ್ಲ", barthilla: "ಬರುತ್ತಿಲ್ಲ", neeru: "ನೀರು", namma: "ನಮ್ಮ",
    exam: "ಎಕ್ಸಾಮ್", hall: "ಹಾಲ್", ticket: "ಟಿಕೆಟ್", generate: "ಜನರೇಟ್",
    generated: "ಜನರೇಟ್", generator: "ಜನರೇಟರ್", hostel: "ಹಾಸ್ಟೆಲ್", water: "ವಾಟರ್", fees: "ಫೀಸ್",
    receipt: "ರಿಸೀಟ್", wifi: "ವೈಫೈ", lab: "ಲ್ಯಾಬ್", college: "ಕಾಲೇಜ್",
  },
  hi: { mera: "मेरा", meri: "मेरी", mujhe: "मुझे", nahi: "नहीं", kya: "क्या", karun: "करूँ", exam: "एग्जाम", hall: "हॉल", ticket: "टिकट", generate: "जनरेट", hostel: "हॉस्टल", water: "वॉटर" },
  ta: { en: "என்", naan: "நான்", enna: "என்ன", hall: "ஹால்", ticket: "டிக்கெட்", exam: "எக்ஸாம்", generate: "ஜெனரேட்", hostel: "ஹாஸ்டல்", water: "வாட்டர்" },
  te: { naa: "నా", nenu: "నేను", em: "ఏం", cheyali: "చేయాలి", hall: "హాల్", ticket: "టికెట్", exam: "ఎగ్జామ్", generate: "జనరేట్", hostel: "హాస్టల్", water: "వాటర్" },
};

export function nativeCampusTranscript(text, language) {
  const words = CAMPUS_WORDS[language];
  if (!words) return text;
  return text.replace(/[A-Za-z]+/g, (word) => words[word.toLowerCase()] || word);
}
