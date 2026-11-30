(function () {
  'use strict';

  const dropShell = document.getElementById('drop-shell');
  const dropZone = document.getElementById('drop-zone');
  const zipInput = document.getElementById('zip-input');
  const statusEl = document.getElementById('status');
  const pageView = document.getElementById('page-view');
  const preview = document.getElementById('preview');
  const btnReset = document.getElementById('btn-reset');

  let current = null;

  function setStatus(msg) {
    statusEl.textContent = msg || '';
  }

  function revokeBlobs(listing) {
    (listing?._blobUrls || []).forEach((url) => {
      try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ }
    });
  }

  function showPage(listing) {
    current = listing;
    dropShell.hidden = true;
    pageView.hidden = false;
    document.body.classList.add('hnlp-showing-page');
    document.title = `${listing.title || 'Property'} for sale with Homes NI`;
    preview.innerHTML = HnlpRender.renderListing(listing);
    window.scrollTo(0, 0);
  }

  async function handleFile(file) {
    if (!file) return;
    if (!/\.zip$/i.test(file.name) && file.type !== 'application/zip') {
      setStatus('Please drop a .zip package.');
      return;
    }
    setStatus(`Opening ${file.name}…`);
    try {
      if (current) revokeBlobs(current);
      const listing = await HnlpParse.loadZip(file);
      showPage(listing);
    } catch (err) {
      console.error(err);
      setStatus(err.message || 'Failed to read zip');
      dropShell.hidden = false;
      pageView.hidden = true;
      document.body.classList.remove('hnlp-showing-page');
    }
  }

  function reset() {
    if (current) revokeBlobs(current);
    current = null;
    pageView.hidden = true;
    dropShell.hidden = false;
    document.body.classList.remove('hnlp-showing-page');
    document.title = 'Homes NI Listing Preview';
    preview.innerHTML = '';
    zipInput.value = '';
    setStatus('');
  }

  function onDragOver(e) {
    e.preventDefault();
    if (pageView.hidden) dropZone.classList.add('is-drag');
  }

  function onDragLeave(e) {
    e.preventDefault();
    dropZone.classList.remove('is-drag');
  }

  function onDrop(e) {
    e.preventDefault();
    dropZone.classList.remove('is-drag');
    if (!pageView.hidden) return;
    handleFile(e.dataTransfer?.files?.[0]);
  }

  ;['dragenter', 'dragover'].forEach((evt) => {
    window.addEventListener(evt, onDragOver);
    dropZone.addEventListener(evt, onDragOver);
  });
  ;['dragleave', 'drop'].forEach((evt) => {
    dropZone.addEventListener(evt, evt === 'drop' ? onDrop : onDragLeave);
  });
  window.addEventListener('drop', onDrop);

  zipInput.addEventListener('change', () => handleFile(zipInput.files?.[0]));
  btnReset.addEventListener('click', reset);
})();
