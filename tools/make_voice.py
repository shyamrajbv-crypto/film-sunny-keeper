"""make_voice.py LINES.json OUTDIR [VOICE]
LINES.json: [{"text": "...", "gap": 0.6, "rate": "-4%", "pitch": "+0Hz"}]
-> OUTDIR/voice.mp3, OUTDIR/voice.wav (48 kHz mono), OUTDIR/voice.words.json ([{w,s,e}]),
   OUTDIR/lines.json ([{text, s, e}])
Uses edge-tts WordBoundary events so every word has a real start and end time."""
import asyncio, json, os, subprocess, sys, tempfile
import numpy as np
import edge_tts

SR = 48000

async def synth(text, voice, rate, pitch, out_mp3, out_meta):
    com = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary")
    words, audio = [], bytearray()
    async for ch in com.stream():
        if ch["type"] == "audio":
            audio.extend(ch["data"])
        elif ch["type"] == "WordBoundary":
            words.append({"w": ch["text"], "s": ch["offset"] / 1e7, "e": (ch["offset"] + ch["duration"]) / 1e7})
    open(out_mp3, "wb").write(audio)
    json.dump(words, open(out_meta, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    return words

def decode(mp3, wav):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mp3, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", wav], check=True)
    raw = open(wav, "rb").read()
    return np.frombuffer(raw[44:], dtype=np.int16).astype(np.float32) / 32768.0

def norm(x):
    # gentle loudness target: peak ~ -1.5 dBFS, light speech compression via soft clip
    peak = float(np.max(np.abs(x))) or 1.0
    return x * (0.84 / peak)

async def main():
    lines = json.load(open(sys.argv[1], encoding="utf-8"))
    outdir = sys.argv[2]; os.makedirs(outdir, exist_ok=True)
    voice = sys.argv[3] if len(sys.argv) > 3 else "en-US-AndrewNeural"
    chunks, words_all, lines_out = [], [], []
    t = 0.0
    with tempfile.TemporaryDirectory() as tmp:
        for i, L in enumerate(lines):
            mp3 = f"{tmp}/{i}.mp3"; meta = f"{tmp}/{i}.json"; wav = f"{tmp}/{i}.wav"
            ws = await synth(L["text"], voice, L.get("rate", "-4%"), L.get("pitch", "+0Hz"), mp3, meta)
            pcm = decode(mp3, wav)
            first = ws[0]["s"]; last = ws[-1]["e"]
            # cut a little air around the spoken words so the gaps are exact
            a = max(0, int((first - 0.10) * SR)); b = min(len(pcm), int((last + 0.30) * SR))
            cut = pcm[a:b]
            offset = t - a / SR
            lines_out.append({"text": L["text"], "s": t + (first - a / SR) - 0.0, "e": t + (last - a / SR)})
            for w in ws:
                words_all.append({"w": w["w"], "s": round(w["s"] + offset, 3), "e": round(w["e"] + offset, 3)})
            chunks.append(cut)
            t += len(cut) / SR
            gap = L.get("gap", 0.55)
            if gap > 0:
                chunks.append(np.zeros(int(gap * SR), np.float32)); t += gap
            print(f"line {i}: {first:.2f}-{last:.2f} s ({len(cut)/SR:.2f} s) -> starts {lines_out[-1]['s']:.2f}, ends {lines_out[-1]['e']:.2f}")
    audio = norm(np.concatenate(chunks))
    tail = np.zeros(int(1.6 * SR), np.float32)   # let the last picture live
    audio = np.concatenate([audio, tail])
    wav_out = os.path.join(outdir, "voice.wav")
    raw = (np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes()
    import wave
    with wave.open(wav_out, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(raw)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav_out, "-codec:a", "libmp3lame", "-b:a", "160k", os.path.join(outdir, "voice.mp3")], check=True)
    json.dump(words_all, open(os.path.join(outdir, "voice.words.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    json.dump(lines_out, open(os.path.join(outdir, "lines.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"voice: {len(words_all)} words, {len(audio)/SR:.2f} s, speech ends {lines_out[-1]['e']:.2f} s")

if __name__ == "__main__":
    asyncio.run(main())
