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
