# Run from any directory after building the stage. Python 3.9+.
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

here = Path(__file__).resolve().parent
root = here.parent
archive = here / 'Bailong-Zhiyue-v021.zip'
files = {
    'Zhiyue-v021.html': here / 'app/Stage21.html',
    'LICENSE-Zhiyue.txt': here / 'LICENSE',
    'LICENSE-classic-MIT.txt': root / 'LICENSES/classic-MIT.txt',
    'LICENSE-project.txt': root / 'LICENSE',
    'LICENSE-three-MIT.txt': root / 'LICENSES/three-MIT.txt',
    'LICENSE-CC-BY-4.0.md': root / 'LICENSES/CC-BY-4.0.md',
    'START.txt': here / 'START.txt',
}
if not all(f.is_file() for f in files.values()):
    raise SystemExit('Build first with node zhiyue/zhi/build.cjs --release')
with ZipFile(archive, 'w') as out:
    for name, file in files.items():
        info = ZipInfo(name, (2026, 12, 17, 0, 0, 0))
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        out.writestr(info, file.read_bytes().replace(b'\r\n', b'\n'), compress_type=ZIP_DEFLATED, compresslevel=9)
with ZipFile(archive) as z:
    assert z.testzip() is None
    digest = sha256(z.read('Zhiyue-v021.html')).hexdigest()
text = sha256(archive.read_bytes()).hexdigest() + '  ' + archive.name + '\n'
text += digest + '  Zhiyue-v021.html\n'
(here / 'SHA256SUMS.txt').write_bytes(text.encode('ascii'))
print(text)
