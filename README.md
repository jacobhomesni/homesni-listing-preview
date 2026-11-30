# Homes NI Listing Preview

Drop a property package (`.zip` with listing XML + photographs) to preview a Homes NI–style property page. Edit fields in the side panel, then export a standalone HTML file.

## Site

https://jacobhomesni.github.io/homesni-listing-preview/

## Use

1. Open the site (or `index.html` locally).
2. Drag in a property zip.
3. Tweak missing fields if needed.
4. Click **Export HTML**.

## Package format

The zip should contain:

- One `.xml` listing file (`<listing>` root with address, pricing, property, features, descriptions, media)
- Photograph files referenced under `media/photographs/photograph/file`

## Develop

No build step. Static HTML/CSS/JS only.
