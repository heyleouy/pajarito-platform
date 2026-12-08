#!/usr/bin/env python3
"""Demo video assets and final mix. Standard library + ffmpeg + macOS `say`.

  build.py voice     narration.json -> out/voice/<scene>.aiff + out/durations.json
  build.py music     original ambient track -> out/music.wav (generated here, no licensing)
  build.py compose   out/raw video + out/timeline.json + voice + music -> out/pajarito-demo.mp4 (+ .srt)
"""
import json
import math
import struct
import subprocess
import sys
import wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "out"
NARRATION = json.loads((HERE / "narration.json").read_text())
VOICE_LEAD = 0.3  # default seconds between a scene starting and its narration starting
LEAD = {s["id"]: s.get("lead", VOICE_LEAD) for s in NARRATION["scenes"]}


def probe_duration(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        check=True, capture_output=True, text=True,
    ).stdout
    return float(out.strip())


def voice() -> None:
    (OUT / "voice").mkdir(parents=True, exist_ok=True)
    durations = {}
    for s in NARRATION["scenes"]:
        f = OUT / "voice" / f"{s['id']}.aiff"
        subprocess.run(["say", "-v", NARRATION["voice"], "-r", str(NARRATION["rate"]), "-o", str(f), s["text"]], check=True)
        durations[s["id"]] = round(probe_duration(f) + LEAD[s["id"]], 2)
    (OUT / "durations.json").write_text(json.dumps(durations, indent=2))
    print(f"voice: {len(durations)} clips, {sum(durations.values()):.0f}s of narration")


# --- music -------------------------------------------------------------------------------
RATE = 22050
BPM = 84
BAR = 4 * 60 / BPM
CHORD_LEN = 2 * BAR
NOTE = {n: i for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}


def hz(name: str) -> float:
    pitch, octave = name[:-1], int(name[-1])
    return 440.0 * 2 ** ((NOTE[pitch] + 12 * (octave + 1) - 69) / 12)


# Fmaj7 - Am7 - Cmaj7 - G6: warm, unresolved, loops cleanly.
PROGRESSION = [
    ("F2", ["F3", "A3", "C4", "E4"]),
    ("A2", ["E3", "A3", "C4", "G4"]),
    ("C3", ["E3", "G3", "C4", "B4"]),
    ("G2", ["D3", "G3", "B3", "E4"]),
]


def render(length: float, partials, env) -> list:
    n = int(length * RATE)
    return [env(i / RATE) * sum(a * math.sin(2 * math.pi * f * i / RATE + ph) for f, a, ph in partials) for i in range(n)]


def pad(notes) -> list:
    release = 1.6
    length = CHORD_LEN + release
    partials = []
    for k, name in enumerate(notes):
        f = hz(name)
        partials += [(f * 0.998, 0.5, k), (f * 1.002, 0.5, k + 1.3), (2 * f, 0.12, k + 0.7)]

    def env(t):
        if t < 1.4:
            return t / 1.4
        if t > CHORD_LEN:
            return max(0.0, 1 - (t - CHORD_LEN) / release)
        return 1.0

    return render(length, partials, env)


def pluck(name: str) -> list:
    f = hz(name)
    return render(1.2, [(f, 1.0, 0), (2 * f, 0.25, 0), (3 * f, 0.08, 0)], lambda t: min(1.0, t / 0.008) * math.exp(-t * 4.5))


def bass(name: str) -> list:
    f = hz(name)
    return render(BAR * 2, [(f, 1.0, 0), (2 * f, 0.2, 0)], lambda t: min(1.0, t / 0.05) * math.exp(-t * 0.6))


def mix_into(buf: list, clip: list, at: float, gain: float) -> None:
    start = int(at * RATE)
    for i, v in enumerate(clip[: max(0, len(buf) - start)]):
        buf[start + i] += v * gain


def music(seconds: float) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    buf = [0.0] * int(seconds * RATE)
    pads = [pad(notes) for _, notes in PROGRESSION]
    basses = [bass(root) for root, _ in PROGRESSION]
    plucks: dict = {}
    eighth = 60 / BPM / 2
    pattern = [0, 1, 2, 3, 2, 1, 2, 3]
    t, k = 0.0, 0
    while t < seconds:
        root, notes = PROGRESSION[k % 4]
        mix_into(buf, pads[k % 4], t, 0.09)
        mix_into(buf, basses[k % 4], t, 0.22)
        mix_into(buf, basses[k % 4], t + BAR, 0.18)
        for j in range(int(CHORD_LEN / eighth)):
            name = notes[pattern[j % 8]]
            up = name[:-1] + str(int(name[-1]) + 1)
            plucks.setdefault(up, pluck(up))
            mix_into(buf, plucks[up], t + j * eighth, 0.07 if j % 2 == 0 else 0.045)
        t += CHORD_LEN
        k += 1
    peak = max(abs(v) for v in buf) or 1.0
    with wave.open(str(OUT / "music-dry.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(v / peak * 0.8 * 32767)) for v in buf))
    # Room, warmth and stereo width.
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(OUT / "music-dry.wav"), "-af",
         "aresample=48000,lowpass=f=4500,aecho=0.8:0.6:70|130|210:0.35|0.25|0.15,"
         "pan=stereo|c0=c0|c1=c0,stereowiden=delay=18:feedback=0.2:crossfeed=0.3,volume=0.9",
         str(OUT / "music.wav")],
        check=True,
    )
    print(f"music: {seconds:.0f}s")


# --- compose -----------------------------------------------------------------------------
def srt_time(t: float) -> str:
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"


def compose() -> None:
    timeline = json.loads((OUT / "timeline.json").read_text())
    scenes = timeline["scenes"]
    raw = Path(timeline["video"])
    start = max(0.0, scenes[0]["at"] - 0.1)
    length = probe_duration(raw) - start
    texts = {s["id"]: s["text"] for s in NARRATION["scenes"]}

    music(length + 1)

    srt, inputs, chains, labels = [], ["-i", str(raw), "-i", str(OUT / "music.wav")], [], []
    for n, s in enumerate(scenes):
        at = s["at"] - start + LEAD[s["id"]]
        clip = OUT / "voice" / f"{s['id']}.aiff"
        inputs += ["-i", str(clip)]
        ms = int(at * 1000)
        chains.append(f"[{n + 2}:a]aresample=48000,pan=stereo|c0=c0|c1=c0,adelay={ms}|{ms}[v{n}]")
        labels.append(f"[v{n}]")
        srt.append(f"{n + 1}\n{srt_time(at)} --> {srt_time(at + s['dur'] - LEAD[s['id']])}\n{texts[s['id']]}\n")
    (OUT / "pajarito-demo.srt").write_text("\n".join(srt))
    inputs += ["-i", str(OUT / "pajarito-demo.srt")]

    fade_out = max(0.0, length - 3)
    graph = ";".join(
        [
            f"[0:v]trim=start={start:.3f},setpts=PTS-STARTPTS,fps=30,format=yuv420p,fade=t=in:st=0:d=0.8,fade=t=out:st={length - 1.2:.2f}:d=1.2[v]",
            *chains,
            f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0,highpass=f=70,acompressor=threshold=0.1:ratio=3:attack=5:release=120,volume=1.8,asplit=2[voice][key]",
            f"[1:a]atrim=0:{length:.3f},afade=t=in:st=0:d=1.5,afade=t=out:st={fade_out:.2f}:d=3,volume=0.8[mus]",
            "[mus][key]sidechaincompress=threshold=0.05:ratio=6:attack=20:release=700:makeup=1,asplit=2[bed][bedcheck]",
            "[bed][voice]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]",
        ]
    )
    sub_index = len(scenes) + 2
    out = OUT / "pajarito-demo.mp4"
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", *inputs, "-filter_complex", graph,
         "-map", "[v]", "-map", "[a]", "-map", f"{sub_index}:s",
         "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
         "-c:s", "mov_text", "-metadata:s:s:0", "language=spa", "-metadata:s:a:0", "language=spa",
         "-movflags", "+faststart", "-t", f"{length:.3f}", str(out),
         "-map", "[bedcheck]", "-t", f"{length:.3f}", str(OUT / "bed.wav")],
        check=True,
    )
    print(f"video: {out} ({length:.0f}s)")


if __name__ == "__main__":
    {"voice": voice, "music": lambda: music(float(sys.argv[2]) if len(sys.argv) > 2 else 30), "compose": compose}[sys.argv[1]]()
