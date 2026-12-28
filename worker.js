// Runs the voice in a Web Worker so the page stays responsive.
import { load } from "./vendor/chibi-runtime/js/tts.mjs";

const REPO = "uezo/maid-k2-3481-chibi-tts";
const speakers = new Map();

async function speakerFor(quant) {
  if (!speakers.has(quant)) {
    const promise = load(`${REPO}:${quant}`, {
      progress: (p) => postMessage({ type: "progress", value: p }),
    }).catch((e) => { speakers.delete(quant); throw e; });
    speakers.set(quant, promise);
  }
  return speakers.get(quant);
}

onmessage = async ({ data }) => {
  const { id, type, quant = "int4", text, speed = 1 } = data;
  try {
    if (type === "load") {
      await speakerFor(quant);
      postMessage({ id, type: "ready", quant });
      return;
    }
    const speaker = await speakerFor(quant);
    postMessage({ id, type: "ready", quant });
    const t0 = performance.now();
    const { audio, sampleRate } = speaker.speak(text, { voice: "maid-k2-3481", speed });
    const ms = performance.now() - t0;
    postMessage({ id, type: "audio", audio, sampleRate, ms }, [audio.buffer]);
  } catch (error) {
    postMessage({ id, type: "error", message: String(error?.message ?? error) });
  }
};
