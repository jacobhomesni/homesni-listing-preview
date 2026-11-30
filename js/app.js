(function () {
  'use strict';

  const dropShell = document.getElementById('drop-shell');
  const dropZone = document.getElementById('drop-zone');
  const zipInput = document.getElementById('zip-input');
  const statusEl = document.getElementById('status');
  const workspace = document.getElementById('workspace');
  const preview = document.getElementById('preview');
  const editForm = document.getElementById('edit-form');
  const btnReset = document.getElementById('btn-reset');
  const btnExport = document.getElementById('btn-export');

  let current = null;

  function setStatus(msg) {
    statusEl.textContent = msg || '';
  }

  function revokeBlobs(listing) {
    (listing?._blobUrls || []).forEach((url) => {
      try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ }
    });
  }

  function showWorkspace(listing) {
    current = listing;
    dropShell.hidden = true;
    workspace.hidden = false;
    editForm.innerHTML = HnlpRender.renderEditForm(listing);
    preview.innerHTML = HnlpRender.renderListing(listing);
  }

  function refreshPreview() {
    if (!current) return;
    HnlpRender.applyFormToListing(current, editForm);
    preview.innerHTML = HnlpRender.renderListing(current);
  }

  async function handleFile(file) {
    if (!file) return;
    if (!/\.zip$/i.test(file.name) && file.type !== 'application/zip') {
      setStatus('Please drop a .zip package.');
      return;
    }
    setStatus(`Reading ${file.name}…`);
    try {
      if (current) revokeBlobs(current);
      const listing = await HnlpParse.loadZip(file);
      const photoCount = listing.photos.length;
      setStatus(`Loaded ${listing.title || file.name} · ${photoCount} photo(s)`);
      showWorkspace(listing);
    } catch (err) {
      console.error(err);
      setStatus(err.message || 'Failed to read zip');
    }
  }

  function reset() {
    if (current) revokeBlobs(current);
    current = null;
    workspace.hidden = true;
    dropShell.hidden = false;
    preview.innerHTML = '';
    editForm.innerHTML = '';
    zipInput.value = '';
    setStatus('');
  }

  function exportHtml() {
    if (!current) return;
    HnlpRender.applyFormToListing(current, editForm);
    const body = HnlpRender.renderListing(current);
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${(current.title || 'Property').replace(/</g, '')} for sale with Homes NI</title>
<link rel="stylesheet" href="https://use.typekit.net/fcc1ksz.css">
<link rel="stylesheet" href="https://homesni.com/css/main.css?v=1.8.2">
<link rel="stylesheet" href="https://homesni.com/fa/css/fa.min.css?v=1.8.2">
<link rel="stylesheet" href="https://homesni.com/css/main-prop.css?v=1.8.2">
<style>
  body { margin: 0; }
  .hnlp-gallery { display: grid; grid-auto-flow: column; grid-auto-columns: 100%; overflow-x: auto; scroll-snap-type: x mandatory; background: #111; }
  .hnlp-gallery figure { margin: 0; scroll-snap-align: start; }
  .hnlp-gallery img { display: block; width: 100%; height: min(52vh, 520px); object-fit: cover; }
  .hnlp-thumb-strip { display: flex; gap: 0.4rem; overflow-x: auto; padding: 0.6rem 0 0; }
  .hnlp-thumb-strip img { width: 72px; height: 54px; object-fit: cover; border-radius: 4px; }
  .property-det--container { padding: 1.25rem; }
</style>
</head>
<body class="hide-search browser">
${body}
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    const slug = (current._packageName || current.title || 'listing')
      .replace(/[^\w\-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase() || 'listing';
    a.href = URL.createObjectURL(blob);
    a.download = `${slug}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  ;['dragenter', 'dragover'].forEach((evt) => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.add('is-drag');
    });
  });
  ;['dragleave', 'drop'].forEach((evt) => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.remove('is-drag');
    });
  });
  dropZone.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    handleFile(file);
  });
  zipInput.addEventListener('change', () => handleFile(zipInput.files?.[0]));
  editForm.addEventListener('input', refreshPreview);
  editForm.addEventListener('change', refreshPreview);
  btnReset.addEventListener('click', reset);
  btnExport.addEventListener('click', exportHtml);
})();
