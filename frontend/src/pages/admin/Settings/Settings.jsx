import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import ProfileView from "../../../components/ProfileView";
import { aiService } from "../../../services/portalServices";

export default function AdminSettingsPage() {
  const [caps, setCaps] = useState(null);
  useEffect(() => {
    aiService.getCapabilities().then(setCaps).catch(() => {});
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <ProfileView />
      <div className="sw-card" style={{ maxWidth: 680 }}>
        <h3 className="sw-card-title" style={{ marginBottom: 10 }}>
          <Sparkles size={18} color="#087F8C" /> Free Open-Source AI Engine Status
        </h3>
        <p className="sw-card-sub" style={{ marginBottom: 14 }}>
          {caps?.policy || "100% Free & Open-Source Only (Zero Paid APIs)"}
        </p>
        {caps && (
          <div className="sw-ai-kv">
            <div className="sw-ai-chip"><span>Language Detection</span><strong>{caps.language_detection?.engine}</strong></div>
            <div className="sw-ai-chip"><span>Classifier &amp; Routing</span><strong>{caps.classification_routing?.engine}</strong></div>
            <div className="sw-ai-chip"><span>Translation</span><strong>Argos / LibreTranslate / Local Lexicon</strong></div>
            <div className="sw-ai-chip"><span>Speech-to-Text</span><strong>{caps.stt?.available_providers?.join(", ")}</strong></div>
          </div>
        )}
      </div>
    </div>
  );
}
