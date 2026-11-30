# Homes NI Listing Preview

Drop a property package (`.zip` with listing XML + photographs) to preview a Homes NI–style property page. Edit fields in the side panel, then export a standalone HTML file.

## Use

1. Open `index.html` in a browser (local file or any static host).
2. Drag in a property zip.
3. Tweak missing fields if needed.
4. Click **Export HTML**.

## Package format

The zip should contain:

- One `.xml` listing file (`<listing>` root with address, pricing, property, features, descriptions, media)
- Photograph files referenced under `media/photographs/photograph/file`

## Develop

No build step. Static HTML/CSS/JS only.
