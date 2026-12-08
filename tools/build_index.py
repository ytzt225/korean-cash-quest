#!/usr/bin/env python3
"""把 src/style.css + src/game.js + data/bank.json 内联进单文件 assets/index.html"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "app", "src", "main", "assets", "index.html")


def read(p):
    with open(os.path.join(ROOT, p), encoding="utf-8") as f:
        return f.read()


def main():
    tpl = read("src/template.html")
    css = read("src/style.css")
    js = read("src/game.js")
    bank = json.load(open(os.path.join(ROOT, "data", "bank.json"), encoding="utf-8"))

    # 精简字段：只保留游戏需要的 ko/zh/ex
    slim = [{"ko": b["ko"], "zh": b["zh"], "ex": b.get("ex", "")} for b in bank]
    data_js = json.dumps(slim, ensure_ascii=False, separators=(",", ":"))

    # 模板里多了一个 </button>，这里清掉
    tpl = tpl.replace('onclick="go(\'settings\')">⚙</button>\n</button>', 'onclick="go(\'settings\')">⚙</button>')

    html = (tpl
            .replace("/*__CSS__*/", css)
            .replace("/*__DATA__*/", data_js)
            .replace("/*__JS__*/", js))

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(html)
    print("生成 assets/index.html %d 字节  (词库 %d 条)" % (len(html.encode("utf-8")), len(slim)))


if __name__ == "__main__":
    main()
