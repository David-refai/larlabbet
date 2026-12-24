/* puts the pieces of a folder together to one file again (pack.py), so that everything can be drawn at once */
import {readFileSync} from "fs"; import {gunzipSync, gzipSync} from "zlib";
export function whole(dir) {
  const all = gunzipSync(readFileSync(dir + "/index.bin")), n = all.readUInt32LE(0), {files, size, ...head} = JSON.parse(all.subarray(4, 4 + n)), raw = Buffer.alloc(size);
  for (const [f, [, at]] of Object.entries(files)) { const b = gunzipSync(readFileSync(`${dir}/${f}.bin`)); for (let i = 0, o = 0; i < at.length; o += at[i + 1], i += 2) b.copy(raw, at[i], o, o + at[i + 1]); }
  const h = Buffer.from(JSON.stringify(head)), len = Buffer.alloc(4); len.writeUInt32LE(h.length); return gzipSync(Buffer.concat([len, h, raw]), {level: 1});
}
