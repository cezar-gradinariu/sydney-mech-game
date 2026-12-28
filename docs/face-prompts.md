# The prompt for the faces

One prompt for all 17 people, for a tool that can build models in Blender. Sunny, Nan and Voss were made with it. Save the files in `tools/models/faces`.

````text
Make 17 character busts for a graphic novel, one GLB file per person. They are all invented people: do not base any of them on a real person.

WORK ORDER
Do sunny, nan and voss first, with all expressions, and show me a front view of every expression. Wait for my OK, then do the rest in the order listed. If I attach an existing sunny or nan GLB, keep that face and only add what is missing.

EVERY BUST
- Head, neck and shoulders, cut off at mid-chest. No base or stand.
- Realistic adult proportions and a detailed sculpt, in the style of a realistic graphic novel. Not cartoon, not chibi, not a doll.
- Each person must be recognisable from the outline alone: vary skull shape, jaw, nose, ears, neck and shoulders. Do not reuse one head with different hair.
- Slightly asymmetrical faces. Clear planes on the cheeks, brow, nose and jaw, so hard light gives clean shadow shapes.
- Eyes, eyebrows, hair, facial hair, glasses, hats, teeth, tongue, skin and clothes are separate, named meshes.
- Hair is solid sculpted clumps. No loose strands, no hair cards, no transparent hair.
- Model the inside of the mouth, with upper and lower teeth and a tongue, hidden when the mouth is closed.
- Colours are flat and even, with no shadows or highlights painted in.
- Default pose is calm: mouth closed, eyes open, looking straight ahead.

EXPRESSIONS
Build these into each file as shape keys (glTF morph targets), with exactly these names. The default pose with every key at 0 is the calm face. At 1, each key is the full expression. The same key name must exist on every mesh that has to move with it: skin, eyebrows, eyelids, facial hair, teeth, tongue, glasses.
- pleased: warm smile, upper teeth showing, cheeks raised, slight crinkle beside the eyes
- worried: inner ends of the eyebrows raised, forehead creased, mouth slightly open, corners down
- angry: eyebrows pulled down and together, eyes narrowed, nostrils flared, jaw clenched
- hurt: one eye squeezed shut, the other narrowed, teeth gritted, head muscles tense
- surprised: eyebrows high, eyes wide, jaw dropped a little
- smirk: one corner of the mouth raised, one eyebrow up, mouth closed
- talk: mouth open as in the middle of a word, rest of the face calm
- blink: both eyes fully closed
Also add a separate mesh named "Cut": a small cut on the forehead, which I show only with hurt.
Expressions must be readable from across a room but still natural. No mesh may poke through another in any expression. Moustaches and beards follow the lips.

PEOPLE (file name: description. Personality, to guide the expressions)

1. sunny.glb: man about 50, olive skin, lean face, nose once broken, slicked-back black hair, thin moustache, small goatee, narrow dark sunglasses, slightly shabby blue-grey suit, open white collar. A charming black-market fixer; the smirk matters most. The eyebrows must show above the glasses.

2. nan.glb: woman about 75, fair weathered skin, deep wrinkles, strong cheekbones, softer jaw, sharp blue eyes, short white hair in full loose curls, thin old scar through one eyebrow down the cheek, worn brown leather work jacket. Tough, dry and warm underneath.

3. voss.glb: elegant woman about 50, fair skin, high cheekbones, cool blue eyes, sleek chin-length blonde hair parted at the side, dark red lipstick, sharp raspberry-pink jacket with a high collar, black top. Cold and controlled; her expressions are small.

4. fergus.glb: stocky man about 62, ruddy skin, broad nose, tired kind blue eyes, bushy grey eyebrows, full grey beard, green tweed flat cap, thick navy fisherman's jumper. Gruff, fatherly, always a little worried.

5. dot.glb: sturdy woman about 45, fair freckled skin, round friendly face, green eyes, red hair in a messy bun, round black glasses, oil smudge on one cheek, cream work shirt, green overalls. A cheerful mechanic; big, open expressions.

6. pham.glb: Vietnamese woman about 42, slim face, calm serious dark brown eyes, straight black chin-length bob, faint tired lines under the eyes, white doctor's coat over a soft green shirt. Quiet, precise, exhausted.

7. wren.glb: slim androgynous person about 30, brown skin, high cheekbones, watchful amber eyes, short black hair mostly hidden, dark grey hooded cloak with the hood up and the whole face visible. Guarded; gives little away.

8. priya.glb: Indian woman about 33, brown skin, large dark eyes, strong eyebrows, long straight black hair, square black glasses, slightly crumpled white lab coat over an ochre shirt. Brilliant, anxious, honest.

9. halloran.glb: distinguished man about 60, fair skin, long narrow face, hooked nose, grey-green eyes, neatly combed steel-grey hair, trimmed grey moustache, dark plum jacket, raspberry-pink shirt. Polite and dangerous.

10. minh.glb: Vietnamese man about 28, broad square jaw, thick eyebrows, dark eyes, short spiky black hair, light stubble, thick neck, raspberry-pink pilot's jacket with a stand-up collar. Loud and confident. Mai's twin.

11. mai.glb: Vietnamese woman about 28, sharp cheekbones, dark eyes, short spiky black hair, thin scar on one cheek, athletic build, raspberry-pink pilot's jacket with a stand-up collar. Quiet and sharp. Minh's twin: a clear family likeness in the eyes and nose, but not the same head.

12. sparrow.glb: woman aged 22, clearly an adult, fair skin, light freckles, wary green eyes, messy short brown hair with a ragged fringe, oversized faded mauve pilot's jacket with a stand-up collar. Nervous, brave when it counts.

13. mayor.glb: large man about 58, ruddy skin, round cheeks, broad nose, bald, big brown beard, small round glasses, red checked shirt, brown braces, the look of a gentle country woodcutter. Kind and stubborn.

14. joss.glb: handsome tired man about 38, light tan skin, blue-grey eyes, short dark blond hair, stubble, strong jaw, new dark office suit that sits a little wrong, white shirt, open collar. Likeable, with something to hide.

15. len.glb: man about 76, weathered ruddy skin, long wrinkled face, large nose, pale blue eyes, thick white eyebrows, white moustache, cream hard hat, ochre work jacket, pale shirt. Proud, sour, hurt by an old quarrel.

16. bess.glb: strong woman about 40, deep brown skin, broad nose, full lips, steady dark eyes, short curly black hair, sun-worn face, rust-orange canvas driver's jacket with a stand-up collar. Fearless; laughs easily.

17. auditor.glb: thin man about 52, pale skin, long narrow bony face, thin lips, pale grey eyes, bald with short grey hair at the sides, square black glasses, grey suit with a high collar, raspberry-pink shirt. No warmth at all; even the smile is wrong.

FILES
- GLB (glTF 2.0), textures packed inside, 1 to 3 MB each. No Draco or Meshopt compression.
- 40,000 to 80,000 triangles each, most of them in the face. Textures at most 1024 x 1024.
- Y is up, the face looks along +Z, real size in metres, centred left to right, all at the same scale.
- Export morph targets with their normals and names. No skeleton, animation, lights or cameras.

CHECK BEFORE HANDING OVER
Load each GLB again and render the calm face and all eight expressions from the front and from 35 degrees to the side. Fix anything that pokes through, any mouth that does not close, and any expression that cannot be told from calm. Then list each file with its size, triangle count and shape key names.
````
