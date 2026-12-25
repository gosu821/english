"""Biến content/lessons/NN.txt thành MP3 và JSON có mốc thời gian.

  python tools/build_lessons.py MODEL.onnx VOICES.bin [NN ...]

Cần: pip install kokoro-onnx soundfile, và ffmpeg.
"""
import json, os, re, subprocess, sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE = 24000
SILENCE = lambda sec: np.zeros(int(sec * RATE), dtype=np.float32)
# Tên Việt viết lại cho máy đọc kiểu Mỹ; chỉ ảnh hưởng tiếng, không ảnh hưởng chữ.
SAY = {"Nam": "Nahm", "Lan": "Lahn", "Minh": "Min", "Hoa": "Hwah", "Tuan": "Twahn", "Mai": "My",
       "Binh": "Bin", "Thu": "Too", "Phuc": "Fook"}
ANSWER_GAP = 4.0


def parse(path):
    meta, sections, cur = {}, {}, None
    for line in path.read_text("utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        if line.startswith("== "):
            cur = sections.setdefault(line[3:], [])
        elif cur is None:
            k, v = line.split(": ", 1)
            meta[k] = v
        else:
            cur.append([p.strip() for p in line.split(" | ")])
    return meta, sections


def main(model, voices, ids):
    import onnxruntime as ort
    from kokoro_onnx import Kokoro
    opt = ort.SessionOptions()
    opt.intra_op_num_threads = int(os.environ.get("THREADS", "4"))
    tts = Kokoro.from_session(ort.InferenceSession(model, opt, providers=["CPUExecutionProvider"]), voices)

    def say(text, voice, speed):
        for name, spoken in SAY.items():
            text = re.sub(rf"\b{name}\b", spoken, text)
        text = text.replace("GOOD MORNING, EVERYONE", "Good morning, everyone")
        audio, rate = tts.create(text, voice=voice, speed=speed, lang="en-us")
        assert rate == RATE
        return audio.astype(np.float32)

    def track(items, out):
        """items: (chữ, giọng, tốc độ, khoảng lặng sau | None = theo độ dài câu)"""
        chunks, cues, t = [SILENCE(0.4)], [], 0.4
        for text, voice, speed, gap in items:
            a = say(text, voice, speed)
            n = len(a) / RATE
            cues.append([round(t, 2), round(t + n, 2)])
            gap = n + 1.0 if gap is None else gap
            chunks += [a, SILENCE(gap)]
            t += n + gap
        pcm = np.concatenate(chunks)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-",
                        "-af", "loudnorm=I=-17:TP=-1.5", "-ar", str(RATE), "-c:a", "libmp3lame", "-b:a", "48k", str(out)],
                       input=pcm.tobytes(), check=True)
        return {"duration": round(len(pcm) / RATE, 2), "cues": cues}

    for n in ids:
        meta, s = parse(ROOT / f"content/lessons/{n}.txt")
        out = ROOT / "public/audio" / n
        out.mkdir(parents=True, exist_ok=True)
        v = meta["voice"]
        other = "am_michael" if v.startswith("af") else "af_heart"
        narr = lambda lines: [(l[0], v, 0.92, 0.55) for l in lines]
        qa = []
        for q, a in s["qa"]:
            qa += [(q, v, 0.95, ANSWER_GAP + 0.1), (a, other, 0.95, 0.9)]
        phrases = []
        for en, _vi, e1, e2 in s["phrases"]:
            spoken = re.sub(r"\s*\(.*?\)", "", en)
            phrases += [(spoken, v, 0.85, None), (e1, other, 0.92, None), (e2, v, 0.92, None)]
        audio = {
            "story": track(narr(s["story"]), out / "story.mp3"),
            "now": track(narr(s["now"]), out / "now.mp3"),
            "future": track(narr(s["future"]), out / "future.mp3"),
            "phrases": track(phrases, out / "phrases.mp3"),
            "qa": track(qa, out / "qa.mp3"),
        }
        data = {
            "id": n, "title": meta["title"], "titleVi": meta["vi"], "summaryVi": meta["summary"],
            "story": [{"en": e, "vi": vi} for e, vi in s["story"]],
            "now": [l[0] for l in s["now"]], "future": [l[0] for l in s["future"]],
            "phrases": [{"en": e, "vi": vi, "examples": [a, b]} for e, vi, a, b in s["phrases"]],
            "qa": [{"q": q, "a": a} for q, a in s["qa"]],
            "audio": audio,
        }
        dst = ROOT / "src/data/lessons" / f"{n}.json"
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", "utf-8")
        print(n, {k: a["duration"] for k, a in audio.items()}, flush=True)


if __name__ == "__main__":
    ids = sys.argv[3:] or sorted(p.stem for p in (ROOT / "content/lessons").glob("*.txt"))
    main(sys.argv[1], sys.argv[2], ids)
