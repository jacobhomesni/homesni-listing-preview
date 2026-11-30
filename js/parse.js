(function (global) {
  'use strict';

  function textOf(parent, selector) {
    if (!parent) return '';
    const el = parent.querySelector(selector);
    if (!el) return '';
    return String(el.textContent || '').trim();
  }

  function cdataOrText(parent, selector) {
    if (!parent) return '';
    const el = parent.querySelector(selector);
    if (!el) return '';
    return String(el.textContent || '').trim();
  }

  function parseListingXml(xmlText) {
    const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
    if (doc.querySelector('parsererror')) {
      throw new Error('Could not parse listing XML');
    }
    const root = doc.querySelector('listing') || doc.documentElement;
    const features = Array.from(root.querySelectorAll('features > feature'))
      .map((el) => String(el.textContent || '').trim())
      .filter(Boolean);

    const rooms = Array.from(root.querySelectorAll('descriptions > accommodation > room')).map((room) => ({
      name: textOf(room, 'name'),
      dimensions: textOf(room, 'dimensions'),
      features: Array.from(room.querySelectorAll('features > feature'))
        .map((f) => String(f.textContent || '').trim())
        .filter(Boolean),
    }));

    const photos = Array.from(root.querySelectorAll('media photographs photograph, media > photographs > photograph'))
      .map((photo) => ({
        index: photo.getAttribute('index') || '',
        file: textOf(photo, 'file'),
        source: textOf(photo, 'source'),
        tier: textOf(photo, 'tier'),
      }))
      .filter((p) => p.file);

    const title = textOf(root, 'summary > title') || textOf(root, 'address > full');
    const addressFull = textOf(root, 'address > full') || title;

    return {
      id: root.getAttribute('id') || '',
      agency: textOf(root, 'agency > name'),
      title,
      status: textOf(root, 'summary > status') || textOf(root, 'pricing > display'),
      reference: textOf(root, 'summary > reference'),
      tagLine: textOf(root, 'summary > tagLine'),
      priceDisplay: textOf(root, 'pricing > display'),
      priceQualifier: textOf(root, 'pricing > qualifier'),
      priceAmount: textOf(root, 'pricing > amount'),
      currency: textOf(root, 'pricing > currency') || 'GBP',
      houseNumber: textOf(root, 'address > houseNumber'),
      unit: textOf(root, 'address > unit'),
      buildingName: textOf(root, 'address > buildingName'),
      street: textOf(root, 'address > street'),
      addressLine2: textOf(root, 'address > line2'),
      town: textOf(root, 'address > town'),
      postcode: textOf(root, 'address > postcode'),
      county: textOf(root, 'address > county'),
      country: textOf(root, 'address > country'),
      addressFull,
      latitude: textOf(root, 'coordinates > latitude'),
      longitude: textOf(root, 'coordinates > longitude'),
      propertyType: textOf(root, 'property > category'),
      style: textOf(root, 'property > style'),
      transaction: textOf(root, 'property > transaction'),
      bedrooms: textOf(root, 'property > bedrooms'),
      receptions: textOf(root, 'property > receptions'),
      bathrooms: textOf(root, 'property > bathrooms'),
      size: textOf(root, 'property > size > value'),
      sizeUnit: textOf(root, 'property > size > unit'),
      heating: textOf(root, 'property > heating'),
      tenure: textOf(root, 'property > tenure'),
      rates: textOf(root, 'property > rates'),
      epc: textOf(root, 'property > epc > rating'),
      epcReference: textOf(root, 'property > epc > reference'),
      features,
      shortDescription: cdataOrText(root, 'descriptions > short'),
      longDescription: cdataOrText(root, 'descriptions > long'),
      directions: cdataOrText(root, 'descriptions > directions'),
      rooms,
      photos,
    };
  }

  function guessAddressParts(listing) {
    if (listing.street || listing.town) return listing;
    const full = listing.addressFull || listing.title || '';
    const parts = full.split(',').map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return listing;
    const first = parts[0] || '';
    const m = first.match(/^(\d+\w*)\s+(.+)$/);
    if (m) {
      listing.houseNumber = listing.houseNumber || m[1];
      listing.street = listing.street || m[2];
    } else {
      listing.street = listing.street || first;
    }
    if (parts.length > 1) listing.town = listing.town || parts[1];
    if (parts.length > 2) {
      const maybePost = parts[parts.length - 1];
      if (/^[A-Z]{1,2}\d/i.test(maybePost)) listing.postcode = listing.postcode || maybePost;
      else listing.county = listing.county || maybePost;
    }
    return listing;
  }

  function formatPrice(amount, currency) {
    const n = Number(String(amount || '').replace(/[^\d.]/g, ''));
    if (!Number.isFinite(n) || n <= 0) return '';
    try {
      return new Intl.NumberFormat('en-GB', {
        style: 'currency',
        currency: currency || 'GBP',
        maximumFractionDigits: 0,
      }).format(n);
    } catch (e) {
      return `£${Math.round(n).toLocaleString('en-GB')}`;
    }
  }

  function headline(listing) {
    const beds = listing.bedrooms ? `${listing.bedrooms} Bed` : '';
    const style = listing.style || listing.propertyType || '';
    return [beds, style].filter(Boolean).join(' ') || 'Property';
  }

  function addressLineOne(listing) {
    return [listing.houseNumber, listing.street].filter(Boolean).join(' ')
      || listing.addressFull
      || listing.title
      || 'Property';
  }

  function addressLineTwo(listing) {
    return [listing.town, listing.county, listing.postcode].filter(Boolean).join(', ');
  }

  async function loadZip(file) {
    if (!global.JSZip) throw new Error('JSZip failed to load');
    const zip = await JSZip.loadAsync(file);
    const names = Object.keys(zip.files);
    const xmlName = names.find((n) => /\.xml$/i.test(n) && !zip.files[n].dir);
    if (!xmlName) throw new Error('No listing XML found in zip');

    const xmlText = await zip.files[xmlName].async('string');
    let listing = guessAddressParts(parseListingXml(xmlText));

    const imageNames = names
      .filter((n) => /\.(jpe?g|png|webp|gif)$/i.test(n) && !zip.files[n].dir)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    const blobUrls = {};
    const photos = [];
    for (const name of imageNames) {
      const base = name.split('/').pop();
      const blob = await zip.files[name].async('blob');
      const url = URL.createObjectURL(blob);
      blobUrls[base] = url;
      blobUrls[name] = url;
    }

    if (listing.photos.length) {
      listing.photos.forEach((p) => {
        const url = blobUrls[p.file] || blobUrls[p.file.split('/').pop()];
        if (url) photos.push({ ...p, url });
      });
    }
    if (!photos.length) {
      imageNames.forEach((name, i) => {
        photos.push({
          index: String(i + 1),
          file: name.split('/').pop(),
          url: blobUrls[name],
        });
      });
    }

    listing.photos = photos;
    listing._blobUrls = Object.values(blobUrls);
    listing._packageName = (file.name || 'listing').replace(/\.zip$/i, '');
    return listing;
  }

  global.HnlpParse = {
    loadZip,
    parseListingXml,
    formatPrice,
    headline,
    addressLineOne,
    addressLineTwo,
  };
})(window);
