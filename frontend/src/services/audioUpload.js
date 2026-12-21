// Override the JSON default so Axios preserves the binary FormData body.
export function postAudioForm(client, path, form) {
  return client.post(path, form, { headers: { "Content-Type": "multipart/form-data" } });
}
