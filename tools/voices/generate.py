"""Grava as 75 vozes com o Piper (voz pt_BR-faber-medium, treinada com dados CC0).

Precisa de ffmpeg, `pip install "sherpa-onnx==1.12.40" soundfile numpy` e do modelo:
https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-pt_BR-faber-medium.tar.bz2

Uso: python tools/voices/generate.py caminho/do/modelo
"""

import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import sherpa_onnx
import soundfile

MODEL = Path(sys.argv[1])
OUTPUT = Path(__file__).parents[2] / "src/audio/voices"
UNITS = (
    "zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze "
    "quinze dezesseis dezessete dezoito dezenove"
).split()
TENS = {2: "vinte", 3: "trinta", 4: "quarenta", 5: "cinquenta", 6: "sessenta", 7: "setenta"}
LETTERS = ["bê", "i", "ene", "gê", "ó"]


def in_words(number: int) -> str:
    if number < 20:
        return UNITS[number]
    tens, unit = divmod(number, 10)
    return TENS[tens] + (f" e {UNITS[unit]}" if unit else "")


def trim(samples: np.ndarray) -> np.ndarray:
    samples = samples / np.abs(samples).max() * 0.95
    loud = np.where(np.abs(samples) > 0.02)[0]
    speech = samples[max(0, loud[0] - 600) : loud[-1] + 1500]
    return np.concatenate([np.zeros(1500), speech, np.zeros(2500)])


vits = sherpa_onnx.OfflineTtsVitsModelConfig(
    model=str(MODEL / "pt_BR-faber-medium.onnx"),
    tokens=str(MODEL / "tokens.txt"),
    data_dir=str(MODEL / "espeak-ng-data"),
)
tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=vits)))

with tempfile.TemporaryDirectory() as folder:
    for ball in range(1, 76):
        # A frase inteira sai mais clara do que só "bê, sete".
        text = f"Letra {LETTERS[(ball - 1) // 15]}, número {in_words(ball)}."
        audio = tts.generate(text, sid=0, speed=0.95)
        wav = Path(folder) / f"{ball}.wav"
        soundfile.write(wav, trim(np.array(audio.samples)), audio.sample_rate)
        mp3 = OUTPUT / f"{ball}.mp3"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-b:a", "32k", mp3], check=True)
