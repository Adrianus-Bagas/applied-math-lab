"""Sisipkan jeda di akhir kalimat VO (tanpa mengubah kecepatan bicara) dan catat waktu mulai tiap kalimat."""
import json, subprocess, sys, glob
SIL = {  # silence (start, end) dari ffmpeg silencedetect -35dB d=0.25
1:[(2.642,3.053),(4.584,4.954),(10.165,10.513),(11.166,11.503),(14.508,14.793)],
2:[(1.431,1.749),(4.986,5.380),(8.453,8.838),(13.411,13.757),(16.780,17.061),(18.967,19.232),(22.549,22.878),(24.947,25.227),(27.404,27.725)],
3:[(4.761,5.058),(7.335,7.706),(12.224,12.486),(14.028,14.420),(15.124,15.516),(18.369,18.748),(21.255,21.683),(22.836,23.184),(27.098,27.514),(31.066,31.463),(33.745,34.056)],
4:[(2.934,3.316),(9.232,9.583),(12.294,12.684),(21.192,21.617)],
5:[(1.367,1.710),(6.891,7.300),(11.420,11.700),(19.422,19.751),(21.224,21.614),(26.241,26.568),(29.846,30.122)],
6:[(2.073,2.476),(8.446,8.938),(10.060,10.472),(14.052,14.391),(16.523,16.920)],
}
EXTRA = {  # jeda tambahan (detik) setelah tiap segmen; elemen terakhir = ekor
1:[0.3,0.3,0.5,0.7,0.5,0.8],
2:[0,0.3,0.3,0.3,0.3,0.2,0.6,0.6,0.6,1.0],
3:[0,0.3,0,0.6,0.3,0.6,1.0,0.5,1.2,0.8,0.2,1.5],
4:[0.3,0.6,0.3,0.6,1.0],
5:[0.3,0.6,0.3,0.4,1.0,0.5,0.2,1.0],
6:[0.3,0.5,0.2,0,0.6,1.5],
}
HEAD = 0.3
up = "/mnt/user-data/uploads"
cues = {}
for s in range(1, 7):
    src = glob.glob(f"{up}/*-s{s}-gempa.mp3")[0]
    dur = float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",src]))
    cuts = [0.0] + [(a+b)/2 for a,b in SIL[s]] + [dur]
    assert len(cuts)-1 == len(EXTRA[s]), s
    parts, t, starts = [], HEAD, []
    filt = [f"anullsrc=r=44100:cl=mono,atrim=0:{HEAD}[h]"]
    labels = ["[h]"]
    for i,(a,b) in enumerate(zip(cuts[:-1], cuts[1:])):
        starts.append(round(t,2))
        filt.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS[s{i}]")
        labels.append(f"[s{i}]")
        t += b-a
        if EXTRA[s][i] > 0:
            filt.append(f"anullsrc=r=44100:cl=mono,atrim=0:{EXTRA[s][i]}[p{i}]")
            labels.append(f"[p{i}]")
            t += EXTRA[s][i]
    filt.append("".join(labels)+f"concat=n={len(labels)}:v=0:a=1[out]")
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",src,"-filter_complex",";".join(filt),
                    "-map","[out]","-ac","1","-ar","44100",f"vo/S{s}.wav"],check=True)
    cues[f"S{s}"] = {"kalimat": starts, "total": round(t,2), "asli": round(dur,2)}
json.dump(cues, open("vo/cues.json","w"), indent=1)
for k,v in cues.items(): print(k, v["asli"], "->", v["total"], v["kalimat"])
