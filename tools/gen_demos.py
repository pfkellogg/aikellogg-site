"""gen_demos.py: the "Show me" lines of each SHRUB lesson, from the video script (the same demo lines and FM-1 actions
as the lesson videos), into ~/claude-apps/shrub-course/demos.json, next to course.json.
  python3 tools/gen_demos.py [path/to/script.py]
Each line: {"text": the caption (CAP spellings turned back), "act": the action name in src/course/shrubDemos.js, or
null (a line with nothing to do on the FM-1: a web page shot, the bridge, or talk only)}. Run gen_course.mjs (site)
and gen_key.mjs (Worker) after it."""
import importlib.util, json, re, sys
from pathlib import Path

HOME = Path.home() / "claude-apps"
src = Path(sys.argv[1]) if len(sys.argv) > 1 else HOME / "aikellogg_videos/shrub-course/tools/script.py"
spec = importlib.util.spec_from_file_location("script", src)
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


def cap(s):
    for k in sorted(m.CAP, key=len, reverse=True):
        s = s.replace(k, m.CAP[k])
    s = re.sub(r"\bshrub dot audio slash ([a-z]+) slash ([a-z]+)", r"shrub.audio/\1/\2", s)
    s = re.sub(r"\bshrub dot audio slash ([a-z]+)", r"shrub.audio/\1", s)
    s = s.replace("S I D", "SID")
    return s


out = {}
for lesson, v in m.L.items():
    out[lesson] = [{"text": cap(text), "act": act if act and ":" not in act else None} for text, act in v["demo"]]
dest = HOME / "shrub-course/demos.json"
dest.write_text(json.dumps(out, indent=1) + "\n")
print(f"wrote {dest}: {sum(len(x) for x in out.values())} lines in {len(out)} lessons")
