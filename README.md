# Creative Cafe

[**Play Creative Cafe online**](https://bard-bober.github.io/creative-cafe/)

To play offline, double-click **index.html**. Keep the files and folders together. The game uses WebGL, the browser feature that draws 3D graphics. The online and offline versions save your cakes separately.

![The starter cake between the blender, fridge, fruit board, blue paws and plates](preview.png)

## Around the table

- **Blender** — Choose an ingredient and tap **+ Add**. Add more ingredients, including whole cakes, or pick an extra color. The blender takes copies. **One color** averages the colors. **Gradient** puts them in order. Tap a jar item to remove it, or **Keep mix** to save the result. Try it in **Frost**, **Decorate**, or **Layers → Layer color** for your next sponge.
- **Fridge** — Open a saved cake, start another, add a sample, stack a copy or delete the current cake. Each cake remembers its own serving dish.
- **Fruit board** — Drag to rotate the fruit or mint. You can peel an orange or kumquat. Choose **Cut**, drag a line and pick a piece below the board. Rotate it to see the inside, cut again or draw icing with **Decorate**. Aim the side you want to show toward you. Press **Use selected piece**, then tap the cake. Choose **Edit fruit** in **My fruit** to make another version.
- **Plates** — Pick a plate or stand. Change the shape, size, dish color, pattern and pattern color separately. Watch the preview on your cake. Press **Keep dish** to save it or close the window to cancel.
- **Blue paws** — Tap or stroke the cat when she visits. As she gets to know you, she comes back sooner, peeks up and sometimes jumps onto the table for a walk.

## Try making a two-tier cake

1. Keep the starter cake on its plate. Open the **Fridge** and choose **New cake**.
2. Choose **Chocolate**, the heart shape and **55%** size. Click **Add layer**.
3. Pick **Decorate → Design a candy**. Draw a shape, add details, then press **Use candy**. Tap the heart to place your creation.
4. In the fridge, switch back to **Cake 1**. Open the fridge again and press **Stack on top** beside Cake 2. A copy lands on the first cake. The original Cake 2 stays on its plate.
5. Drag the table to look around. Try the cube for a view from above. **Photo** lets you save a picture without the controls.

## Try sculpting

![A sphere with candy eyes and a piped smile beside an upside-down pyramid](sculpting.png)

- **Cut → Angled trim** turns the cake sideways. Drag a diagonal line across a corner. The knife cuts through the whole depth of the piece and keeps the side containing its center. Turn 90° and trim another edge. Undo brings back a corner if you change your mind.
- **Cut → Sphere** and **Cut → Upside-down pyramid** carve a shape in one step. Try four equal round or square layers first. A short cake makes a small sphere. A cut removes decorations on the parts you trim away, so try carving before decorating.
- **Straight slice**, **Draw outline** and **Cut a hole** cut vertically through the selected piece. Straight slice keeps both parts.
- **Layers** has a trash button next to **Add layer**. Pick a layer from the list to remove it and its decorations. The layers above it settle down. Deleting the last layer removes that piece.
- **Move** lets you drag, turn, resize, duplicate or delete a piece. A piece drops until it touches another layer or the plate. It stays upright even if it overhangs.
- To cut a single layer, use **Move → Lift off top layer** first. When there are several pieces, use the numbered buttons to choose one.
- **Decorate** and **Frost → Pipe icing** work on the top, sides and sloping faces. Tap **Side view** to look straight at a wall. Use the curved arrows to turn the cake and reach the back. Try placing two stars on a sphere, then pipe a smile below them.
- **Frost → Remove frosting** lets you tap any layer to leave bare sponge. Anything above it settles lower. Choose **Coat a layer**, pick a color and tap the sponge to put the frosting back. The drips follow the outline, even around holes.
- **Decorate → Design a candy** starts a fresh design. Tap **Use candy** to keep it in **My candies**. Choose any thumbnail to place that design. **Edit candy** lets you update it or **Save as new candy** to keep both versions. Candies already on cakes stay as you made them.
- **Erase toppings** removes individual decorations and piped lines. They stay on the cake when you remove a frosting coat.

Undo cake changes with **Ctrl+Z** and redo with **Ctrl+Y**. Your browser saves the cakes and candy collection on this device. Use the same browser and file location to return to them. Clearing browser data or using a private window can lose your work. Undo history lasts until you reload the page.

## Where to change things

| File | What it does |
| --- | --- |
| [index.html](index.html) and [cafe.css](cafe.css) | Lay out the controls and make them fit different screens. |
| [src/recipes.js](src/recipes.js) | Keeps the ingredients, outlines and positions. Handles vertical cuts, layer deletion and where pieces land. |
| [src/sculpt.js](src/sculpt.js) | Trims each layer with a flat knife or curved sphere and closes the newly exposed faces. |
| [src/models.js](src/models.js) | Turns those recipes into 3D sponge, icing and toppings. |
| [src/table.js](src/table.js) and [table.css](table.css) | Make the clickable table objects, cat visits, blender and serving dishes. |
| [src/paint.js](src/paint.js) | Mixes and saves colors. Draws the same gradient in the palette and on 3D objects. |
| [src/fruit.js](src/fruit.js) | Handles dragging, cutting, icing and saving fruit on the board. |
| [src/produce.js](src/produce.js) | Builds the 3D fruit for both the board and the cake, using the same knife as the cake tools. |
| [src/stage.js](src/stage.js) | Builds the kitchen and handles lights, camera and photos. |
| [src/game.js](src/game.js) | Connects player actions to recipes, animates drops, and handles saving and undo. |
| [src/candy.js](src/candy.js) | Turns your drawing into a reusable candy design. |
| [src/icons.js](src/icons.js) | Draws the tool icons and flavor previews. |

For a first code change, add `Lemon: '#ffe264',` just before `Vanilla` in the `flavors` list in **src/recipes.js**. Reload the page. You'll see a new yellow Lemon button, and its layers will be yellow too.

The recipe stores simple numbers, colors and points. For example, a layer outline is a list of points across the plate. The game can save those points, cut the outline, then ask Three.js to draw the new piece. Open [tests.html](tests.html) to check the cutting and stacking rules without changing your cakes.

## Included libraries and fonts

The game uses Three.js 0.160.1 for drawing and polygon-clipping 0.15.7 for cutting the outlines. The game rules and gravity live in this project. The scripts load directly from the folder so that players can start without installing a server or game engine. The licenses are in [vendor](vendor/) and [fonts](fonts/).
