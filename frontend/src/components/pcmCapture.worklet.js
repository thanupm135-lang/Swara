class PcmCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Float32Array(2048);
    this.used = 0;
    this.stopped = false;
    this.port.onmessage = ({ data }) => {
      if (data === "flush") {
        this.stopped = true;
        this.send();
        this.port.postMessage({ done: true });
      }
    };
  }
  send() {
    if (!this.used) return;
    const samples = this.buffer.slice(0, this.used);
    this.port.postMessage({ samples }, [samples.buffer]);
    this.used = 0;
  }
  process(inputs) {
    if (this.stopped) return false;
    const channel = inputs[0]?.[0];
    if (channel) for (const sample of channel) {
      this.buffer[this.used++] = sample;
      if (this.used === this.buffer.length) this.send();
    }
    return true;
  }
}
registerProcessor("swara-pcm-capture", PcmCapture);
/* global AudioWorkletProcessor, registerProcessor */
