# Australian homes: background set

32 GLB models: 8 shape variations each of `harbour`, `cottage`, `station` and `queenslander`.

- 1 unit = 1 metre, front faces +Z, ground at y = 0
- Harbour jetty posts go 2.4 m below ground, so place those homes at the water's edge
- `homes.json` lists each file's triangle count, bounds and colour slots

## Colouring

Every part is a separate material named after its slot:

`walls` `walls_2` `roof` `roof_2` `trim` `door` `windows` `wood` `metal` `paving` `pool` `leaves` `hay`

Use `paint.js`, or set a colour yourself:

    home.traverse(o => { if (o.isMesh && o.material.name === 'roof') o.material.color.set('#7a3b2e'); });

Clones of a model share materials. `paint()` gives each home its own, so do the same if you colour clones by hand.

`bake(home)` merges a painted home into one mesh per moving part. Paint first, because a baked home can't be repainted.

## Other notes

- Ink lines are separate parts ending in `_ink`. Hide them for fewer draw calls.
- Station windmills have a `windmill_rotor` node. Turn it on its z axis to spin it.
- For a mirrored version, set `home.scale.x = -1`.
