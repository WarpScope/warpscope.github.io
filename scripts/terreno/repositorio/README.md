# WarpScope terrain data

Static terrain tiles read by [WarpScope](https://warpscope.github.io/). No application code lives here.

- `lua/v2/`: Moon relief and colour, whole globe, levels 0 to 3. Relief from LOLA/LRO, colour from LROC WAC/LRO (ASU), both through the NASA SVS CGI Moon Kit (4720); polar albedo from LOLA LDAM (NASA PDS). `indice.json` holds the sources, the format and the grid.
- `pacotes.txt` lists each package with its sha256; `monta.sh` downloads, checks and unpacks them. A published folder is never rewritten: new data goes into a new folder.
