"""离线检查 HTML 依赖、本地图片路径和脚本语法。无需浏览器。"""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json
import re
import subprocess

PROJECT = Path(__file__).resolve().parents[1] / "HouChang_M0"
CSS_URL = re.compile(r"""(?<![\w-])url\(\s*(?:"([^"]*)"|'([^']*)'|([^()\s]+))\s*\)""", re.I)
TRIAL_PNG = re.compile(r"""(?:\.\./)+assets/[\w/.-]+\.png""")
issues = []


def check_link(source, link, optional=False):
    url = urlsplit(link)
    if url.scheme == "data" or unquote(link).startswith("#"):
        return
    if url.scheme or url.netloc:
        if not optional:
            issues.append(f"{source.name} 需要外部资源 {link[:100]}")
        return
    path = (source.parent / unquote(url.path)).resolve()
    if not path.is_relative_to(PROJECT) or not path.is_file():
        issues.append(f"{source.relative_to(PROJECT)} 找不到 {link[:120]}")


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.in_script = None
        self.js = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in ("src", "href", "poster"):
            if attrs.get(key):
                check_link(self.path, attrs[key], optional=(tag == "a"))
        if tag == "script":
            self.in_script = attrs.get("type", "text/javascript")

    def handle_data(self, text):
        if self.in_script == "application/json":
            json.loads(text)
        elif self.in_script and text.strip():
            self.js.append(text)

    def handle_endtag(self, tag):
        if tag == "script":
            self.in_script = None


def check_js(path, src):
    result = subprocess.run(["node", "--check", "-"], input=src, text=True,
                            encoding="utf-8", capture_output=True)
    if result.returncode:
        issues.append(f"{path.relative_to(PROJECT)}\n{result.stderr[:1200]}")


def main():
    pages = scripts = 0
    for path in sorted(PROJECT.rglob("*")):
        if path.suffix not in (".html", ".css", ".js", ".cjs") or not path.is_file():
            continue
        src = path.read_text("utf-8")
        if path.suffix in (".js", ".cjs"):
            check_js(path, src)
            scripts += 1
            continue
        if path.suffix == ".html":
            page = Page(path)
            page.feed(src)
            page.close()
            pages += 1
            for js in page.js:
                check_js(path, js)
                scripts += 1
            # 站台页用 JS 动态加载图片，无法仅靠 HTML 标签发现。
            if path.is_relative_to(PROJECT / "trials"):
                for link in TRIAL_PNG.findall(src):
                    check_link(path, link)
        for params in CSS_URL.findall(src):
            link = next((p for p in params if p), "")
            if link:
                check_link(path, link)
    if not pages or not scripts:
        raise SystemExit("未找到工程页面或脚本")
    if issues:
        raise SystemExit("\n".join(issues))
    print(f"静态检查通过 · {pages} 个页面 · {scripts} 段内联或独立脚本")


if __name__ == "__main__":
    main()
