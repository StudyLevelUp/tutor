# Noto Sans Sinhala

`noto-sans-sinhala.woff2` is the Sinhala file Google Fonts serves, cut down to
the weights the apps use (400 to 700, variable). Same letters and same shaping,
65 KB instead of 127 KB. Latin letters come from Geist.

To make it again from a newer Google file (Python, `pip install fonttools brotli`):

```sh
fonttools varLib.instancer google.woff2 wght=400:700 -o noto-sans-sinhala.woff2
```

Need a weight below 400 or above 700? Make the file again with a wider range and
change `weight` in `src/app/[locale]/layout.tsx`. Licence: `OFL.txt`.
