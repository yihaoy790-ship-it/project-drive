"""从工程导出两个独立离线包。打包时恢复试验页原有的单文件用法。"""
import base64
from hashlib import sha256
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
PROJECT = ROOT / "HouChang_M0"
MANIFEST = "SHA256SUMS.txt"
IMAGE = re.compile(rb"""(?<=["'(])(?:\.\./)+assets/[\w/.-]+\.png(?=["')])""")


def selected_files():
    """包含版本控制中的工作副本。没有 Git 的解压目录使用发行清单。"""
    if (ROOT / ".git").exists():
        data = subprocess.check_output(["git", "ls-files", "-z", "--", PROJECT.name], cwd=ROOT)
        names = [Path(x.decode("utf-8")).relative_to(PROJECT.name)
                 for x in data.split(b"\0") if x]
    else:
        lines = (PROJECT / MANIFEST).read_text("utf-8").splitlines()
        names = [Path(row.split("  ", 1)[1]) for row in lines]
    paths = {}
    for name in sorted(names):
        if str(name) == MANIFEST:
            continue
        path = PROJECT / name
        if (not path.is_file() or path.resolve() != path or
                not path.resolve().is_relative_to(PROJECT) or ".." in name.parts):
            raise ValueError(f"缺少文件或路径异常 {name}")
        paths[name.as_posix()] = path
    for required in ("index.html", "HC_K1/README.md", "game/index.html", "assets/catalog.js"):
        if required not in paths:
            raise ValueError(f"缺少文件 {required}")
    return paths


def standalone_trial(path, data, sources):
    def embed(match):
        png = (path.parent / match[0].decode("ascii")).resolve()
        key = png.relative_to(PROJECT).as_posix()
        if not key.startswith("assets/") or key not in sources:
            raise ValueError(f"试验页引用了未收录的图片 {key}")
        return b"data:image/png;base64," + base64.b64encode(png.read_bytes())
    return IMAGE.sub(embed, data)


def standalone_index(data):
    # 轻量包不含工程目录的图像和试验，作品目录保留标题与包内工具入口。
    page = data.decode("utf-8").replace("仓库内的作品可离线打开。",
        "当前为独立资料包，试验和图片请在完整工程中查看。")
    page = re.sub(r'<details><summary>([^<]+)（已解包）</summary><a href="\.\./assets/foes/.*?</details>',
                  r'<span class="unbundled">\1</span>', page)
    page = re.sub(r'<a href="\.\./(?:assets|trials)/[^"]+"[^>]*>([^<]+)</a>',
                  r'<span class="unbundled">\1</span>', page)
    return page.encode("utf-8")


def build(out):
    sources = selected_files()
    manifest = []
    with ZipFile(out / "HouChang_M0.zip", "w", ZIP_DEFLATED) as dev, \
            ZipFile(out / "HC_K1.zip", "w", ZIP_DEFLATED) as k1:
        for name, path in sources.items():
            data = path.read_bytes()
            if name.startswith("trials/") and path.suffix == ".html":
                data = standalone_trial(path, data, sources)
            if name.startswith("HC_K1/"):
                k1.writestr(name, standalone_index(data) if name == "HC_K1/第07份更新.html" else data)
            dev.writestr(f"{PROJECT.name}/{name}", data)
            manifest.append(f"{sha256(data).hexdigest()}  {name}\n")
        dev.writestr(f"{PROJECT.name}/{MANIFEST}", "".join(manifest).encode("utf-8"))


def main():
    dist = ROOT / "dist"
    dist.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=dist) as folder:
        out = Path(folder)
        build(out)
        packages = sorted(out.glob("*.zip"))
        for path in packages:
            with ZipFile(path) as z:
                bad = z.testzip()
                if bad:
                    raise ValueError(f"{path.name} 校验失败 {bad}")
                print(f"dist/{path.name} · {len(z.namelist())} 个文件")
        for path in packages:
            path.replace(dist / path.name)


if __name__ == "__main__":
    main()
