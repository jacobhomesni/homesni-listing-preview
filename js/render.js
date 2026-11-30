(function (global) {
  'use strict';

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function nl2br(s) {
    return esc(s).replace(/\n/g, '<br>');
  }

  function overviewRow(label, value) {
    if (!value) return '';
    return `<li><span>${esc(label)}</span>${esc(value)}</li>`;
  }

  function renderGallery(listing) {
    const photos = listing.photos || [];
    if (!photos.length) {
      return `<div class="property-det-gallery"><p style="padding:2rem;opacity:.7">No photographs in this package.</p></div>`;
    }
    const slides = photos.map((p, i) => `
      <figure>
        <img src="${esc(p.url)}" alt="${esc(listing.title || 'Property')} photo ${i + 1}" loading="${i ? 'lazy' : 'eager'}">
      </figure>`).join('');
    const thumbs = photos.map((p) => `
      <img src="${esc(p.url)}" alt="">`).join('');
    return `
      <div class="property-det-gallery">
        <div class="hnlp-gallery">${slides}</div>
        <div class="hnlp-thumb-strip">${thumbs}</div>
      </div>`;
  }

  function renderFeatures(listing) {
    const feats = listing.features || [];
    if (!feats.length && !listing.shortDescription && !listing.longDescription) {
      return '';
    }
    const featHtml = feats.length
      ? `<div class="prop-det-feats">${feats.map((f) => `
          <div class="feat"><i class="fa fa-check"></i>${esc(f)}</div>`).join('')}</div>`
      : '';
    const desc = listing.shortDescription || listing.longDescription;
    const descHtml = desc
      ? `<div class="prop-det-text u-margin-top-20"><strong style="font-size:1.8rem">Description</strong><br>${nl2br(desc)}</div>`
      : '';
    return `
      <div id="prop-det-features-description" class="prop-det-main-block">
        <header><h2 class="prop-det-title">Key Features &amp; Description</h2></header>
        <div class="prop-det-main-block--outer">
          ${featHtml}
          ${descHtml}
        </div>
      </div>`;
  }

  function renderRooms(listing) {
    const rooms = listing.rooms || [];
    if (!rooms.length) return '';
    const rows = rooms.map((r) => `
      <div class="room-row">
        <span class="room-name">${esc(r.name)}${r.dimensions ? `<span> ${esc(r.dimensions)}</span>` : '<span> </span>'}</span>
        <span class="room-desc"><span>${esc((r.features || []).join(', '))}</span></span>
      </div>`).join('');
    return `
      <div id="prop-det-rooms" class="prop-det-main-block">
        <header><h2 class="prop-det-title">Rooms</h2></header>
        <div class="prop-det-main-block--outer">
          <div class="prop-det-rooms">${rows}</div>
        </div>
      </div>`;
  }

  function renderDirections(listing) {
    if (!listing.directions) return '';
    return `
      <div id="prop-det-directions" class="prop-det-main-block">
        <header><h2 class="prop-det-title">Directions</h2></header>
        <div class="prop-det-main-block--outer">
          <div class="prop-det-text">${nl2br(listing.directions)}</div>
        </div>
      </div>`;
  }

  function renderAgent(listing) {
    const name = listing.agency || 'Contact Agent';
    return `
      <div class="prop-det-agent-block">
        <header><h2 class="prop-det-title">Contact Agent</h2></header>
        <div class="prop-det-agent--outer">
          <div class="prop-det-agent--card">
            <div class="prop-det-agent--details">
              <div class="prop-det-agent--name"><h3>Contact ${esc(name)}</h3></div>
            </div>
          </div>
        </div>
      </div>`;
  }

  function renderListing(listing) {
    const P = global.HnlpParse;
    const price = P.formatPrice(listing.priceAmount, listing.currency);
    const qualifier = (listing.priceQualifier || '').toLowerCase() || 'price';
    const status = listing.priceDisplay || listing.status || 'For Sale';
    const line1 = P.addressLineOne(listing);
    const line2 = P.addressLineTwo(listing);
    const head = P.headline(listing);

    return `
<header id="top">
  <div class="topbar">
    <div class="inner cf">
      <div class="top-container">
        <div class="logo-container">
          <a href="#" aria-label="Home">
            <img class="desktop" src="https://homesni.com/images/logo-landscape-white.svg?ver=1.1" alt="Homes NI" width="120" height="60">
          </a>
        </div>
        <div class="navigation-container">
          <nav class="navigation">
            <ul>
              <li><a class="active" href="#">For Sale</a></li>
              <li><a href="#">For Rent</a></li>
              <li><a href="#">Area Guides</a></li>
            </ul>
          </nav>
        </div>
      </div>
    </div>
  </div>
</header>

<main>
<section id="property-details">
  <div class="inner cf">
    <div class="grid-1">
      <div class="property-det--container property-det--container-top">
        <div class="property-det-left">
          ${renderGallery(listing)}
        </div>
        <div class="property-det-right">
          <div class="property-det-top-right">
            <div class="property-det-address-outer">
              <span class="prop-det-headline">${esc(head)}</span>
              <h1 class="prop-det-address-one">${esc(line1)}</h1>
              <h2 class="prop-det-address-two">${esc(line2)}</h2>
            </div>
            <div class="property-det-price-outer">
              <span class="prop-det-price-text">${esc(qualifier)}</span>
              <span class="prop-det-price-amount">${esc(price || 'Price on application')}</span>
            </div>
          </div>
          <div class="property-det-overview-block">
            <ul class="prop-det-overview">
              ${overviewRow('Status', status)}
              ${overviewRow('Property Type', listing.style || listing.propertyType)}
              ${overviewRow('Bedrooms', listing.bedrooms)}
              ${overviewRow('Receptions', listing.receptions)}
              ${overviewRow('Bathrooms', listing.bathrooms)}
              ${overviewRow('Interior Area', listing.size ? `${listing.size}${listing.sizeUnit ? ' ' + listing.sizeUnit : ''}` : '')}
              ${overviewRow('Heating', listing.heating)}
              ${overviewRow('EPC Rating', listing.epc)}
              ${overviewRow('Tenure', listing.tenure)}
              ${overviewRow('Rates', listing.rates ? `£${listing.rates}` : '')}
            </ul>
          </div>
        </div>
      </div>

      <div class="property-det--container property-det--container-bottom">
        <div class="property-det-left">
          ${renderFeatures(listing)}
          ${renderRooms(listing)}
          ${renderDirections(listing)}
        </div>
        <div class="property-det-right">
          <div class="property-det-right-contact">
            <div class="property-det-right-contact-form">
              ${renderAgent(listing)}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
</main>`;
  }

  function renderEditForm(listing) {
    const field = (name, label, value, type = 'text') => `
      <label>${esc(label)}
        <input name="${esc(name)}" type="${esc(type)}" value="${esc(value || '')}">
      </label>`;
    const area = (name, label, value) => `
      <label>${esc(label)}
        <textarea name="${esc(name)}">${esc(value || '')}</textarea>
      </label>`;

    return `
      ${field('agency', 'Agency', listing.agency)}
      ${field('title', 'Title', listing.title)}
      <div class="hnlp-row-2">
        ${field('houseNumber', 'House No.', listing.houseNumber)}
        ${field('street', 'Street', listing.street)}
      </div>
      ${field('town', 'Town', listing.town)}
      <div class="hnlp-row-2">
        ${field('county', 'County', listing.county)}
        ${field('postcode', 'Postcode', listing.postcode)}
      </div>
      <div class="hnlp-row-2">
        ${field('priceQualifier', 'Price qualifier', listing.priceQualifier)}
        ${field('priceAmount', 'Price', listing.priceAmount)}
      </div>
      <div class="hnlp-row-2">
        ${field('status', 'Status', listing.status)}
        ${field('propertyType', 'Property type', listing.propertyType)}
      </div>
      ${field('style', 'Style', listing.style)}
      <div class="hnlp-row-2">
        ${field('bedrooms', 'Bedrooms', listing.bedrooms)}
        ${field('receptions', 'Receptions', listing.receptions)}
      </div>
      <div class="hnlp-row-2">
        ${field('bathrooms', 'Bathrooms', listing.bathrooms)}
        ${field('heating', 'Heating', listing.heating)}
      </div>
      <div class="hnlp-row-2">
        ${field('epc', 'EPC', listing.epc)}
        ${field('size', 'Size', listing.size)}
      </div>
      ${area('featuresText', 'Key features (one per line)', (listing.features || []).join('\n'))}
      ${area('shortDescription', 'Description', listing.shortDescription || listing.longDescription)}
      ${area('directions', 'Directions', listing.directions)}
    `;
  }

  function applyFormToListing(listing, form) {
    const data = new FormData(form);
    const get = (k) => String(data.get(k) || '').trim();
    listing.agency = get('agency');
    listing.title = get('title');
    listing.houseNumber = get('houseNumber');
    listing.street = get('street');
    listing.town = get('town');
    listing.county = get('county');
    listing.postcode = get('postcode');
    listing.priceQualifier = get('priceQualifier');
    listing.priceAmount = get('priceAmount');
    listing.status = get('status');
    listing.priceDisplay = listing.status;
    listing.propertyType = get('propertyType');
    listing.style = get('style');
    listing.bedrooms = get('bedrooms');
    listing.receptions = get('receptions');
    listing.bathrooms = get('bathrooms');
    listing.heating = get('heating');
    listing.epc = get('epc');
    listing.size = get('size');
    listing.shortDescription = get('shortDescription');
    listing.directions = get('directions');
    listing.features = get('featuresText').split(/\r?\n+/).map((s) => s.trim()).filter(Boolean);
    listing.addressFull = [
      [listing.houseNumber, listing.street].filter(Boolean).join(' '),
      listing.town,
      listing.county,
      listing.postcode,
    ].filter(Boolean).join(', ');
    return listing;
  }

  global.HnlpRender = {
    renderListing,
    renderEditForm,
    applyFormToListing,
  };
})(window);
