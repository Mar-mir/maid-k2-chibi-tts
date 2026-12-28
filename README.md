# AI Maid K2-3481 · chibi-tts Web Edition

Japanese text-to-speech that runs entirely in the browser (WebAssembly), with an English / Persian interface.

**Live:** https://mar-mir.github.io/maid-k2-chibi-tts/

## Credits

- Voice model by **uezo**: https://huggingface.co/uezo/maid-k2-3481-chibi-tts (Apache-2.0, see `licenses/`)
- Base model: [simulacra-inc/chibi-tts](https://huggingface.co/simulacra-inc/chibi-tts), reader: [chibi-yomi](https://huggingface.co/simulacra-inc/chibi-yomi)
- Runtime: [chibi-runtime 0.6.0](https://github.com/simulacra-inc/chibi-runtime) (Apache-2.0)

Model weights are fetched at runtime from the original Hugging Face repository and cached by the browser.
The K2-3481 voice is synthetic; please do not use it to impersonate or mislead anyone.
