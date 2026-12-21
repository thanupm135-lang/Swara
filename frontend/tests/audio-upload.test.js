import test from "node:test";
import assert from "node:assert/strict";
import axios from "axios";
import { postAudioForm } from "../src/services/audioUpload.js";

test("audio requests retain binary FormData despite the JSON client default", async () => {
  const client = axios.create({
    headers: { "Content-Type": "application/json" },
    adapter: async (config) => {
      assert.ok(config.data instanceof FormData);
      assert.equal(config.data.get("language"), "kn");
      assert.equal(config.data.get("audio").size, 4);
      assert.match(config.headers.get("Content-Type"), /multipart\/form-data/);
      return { data: { success: true }, status: 200, statusText: "OK", headers: {}, config };
    },
  });
  const form = new FormData();
  form.append("audio", new Blob(["wave"], { type: "audio/wav" }), "segment.wav");
  form.append("language", "kn");
  assert.equal((await postAudioForm(client, "/api/ai/speech-snapshot", form)).data.success, true);
});
