# Sydney terraces

Ten low-detail terrace houses with flat colours.

- 1 unit = 1 metre, street side faces +Z, ground at y = 0
- The side walls are flat, so houses can stand side by side. Each model is centred on x = 0.
- The front boundary is at z = 4.2 on every house, so fences line up. The corner shop's front wall also sits on that line, and its awning covers the footpath to z = 6.9.
- `terraces.json` lists each file's name, width, triangle count, bounds and colour slots.

## Building a street

    let x = 0;
    for (const t of street) {            // entries from terraces.json, in any order
      const home = models[t.file].clone();
      paint(home, randomPalette('terrace'));
      home.position.x = x + t.width / 2;
      x += t.width;
      scene.add(home);
    }

The corner shop has its windowed side on the right (+X), so use it as the right-hand end.
For the left-hand end, set `home.scale.x = -1`.

## Colouring

Slots: `walls` `walls_2` (brick side walls) `roof` `roof_2` `trim` `iron` (lace and fences) `door` `windows` `wood` `paving` `leaves`

    import { paint, randomPalette, bake } from './paint.js';
    paint(home, { walls: '#b9c3bd', iron: '#2c3a38', door: '#7a2f2a' });
    bake(home);   // optional: merges the house to cut draw calls. Paint first.

Parts ending in `_ink` are the black outlines; hide them if you don't want them.
