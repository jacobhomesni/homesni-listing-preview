(function (global) {
  'use strict';

  function textOf(parent, selector) {
    if (!parent) return '';
    const el = parent.querySelector(selector);
    if (!el) return '';
    return cleanScalar(el.textContent || '');
  }

  function cdataOrText(parent, selector) {
    return textOf(parent, selector);
  }

  function cleanScalar(s) {
    const t = String(s ?? '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
    return t === '[object Object]' ? '' : t;
  }

  function stripHtml(s) {
    let text = String(s || '');
    if (!text) return '';
    if (/&lt;[a-z/]/i.test(text)) {
      text = text
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&amp;/gi, '&')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&quot;/gi, '"');
    }
    if (/<[a-z/!][\s\S]*>/i.test(text)) {
      const d = document.createElement('div');
      d.innerHTML = text;
      text = d.textContent || d.innerText || '';
    }
    return text
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();
  }

  function cleanFeatureLine(s) {
    return stripHtml(s)
      .replace(/^[\s•\-\*]+/, '')
      .replace(/^\/?(strong|p|br|div)\b/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseListingXml(xmlText) {
    const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
    if (doc.querySelector('parsererror')) {
      throw new Error('Could not parse listing XML');
    }
    const root = doc.querySelector('listing') || doc.documentElement;

    // Only top-level key features — not room nested <features>
    const featureParent = Array.from(root.children).find((el) => el.tagName === 'features');
    const features = featureParent
      ? Array.from(featureParent.children)
          .filter((el) => el.tagName === 'feature')
          .map((el) => cleanFeatureLine(el.textContent || ''))
          .filter(Boolean)
      : [];

    const rooms = Array.from(root.querySelectorAll('descriptions > accommodation > room')).map((room) => {
      const name = textOf(room, 'name');
      const dimensions = textOf(room, 'dimensions');
      const roomFeats = Array.from(room.querySelectorAll('features > feature'))
        .map((f) => cleanFeatureLine(f.textContent || ''))
        .filter((f) => f && !/^(n\.?\s*b\.?|ff)$/i.test(f));
      return { name, dimensions, features: roomFeats };
    }).filter((r) => r.name && !/^general$/i.test(r.name));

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
    const sizeVal = textOf(root, 'property > size > value');

    return {
      id: root.getAttribute('id') || '',
      agency: textOf(root, 'agency > name'),
      title,
      status: textOf(root, 'summary > status'),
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
      size: sizeVal && Number(sizeVal) !== 0 ? sizeVal : '',
      sizeUnit: textOf(root, 'property > size > unit'),
      heating: textOf(root, 'property > heating'),
      tenure: textOf(root, 'property > tenure'),
      rates: textOf(root, 'property > rates'),
      epc: textOf(root, 'property > epc > rating'),
      epcReference: textOf(root, 'property > epc > reference'),
      features,
      shortDescription: stripHtml(cdataOrText(root, 'descriptions > short')),
      longDescription: stripHtml(cdataOrText(root, 'descriptions > long')),
      directions: stripHtml(cdataOrText(root, 'descriptions > directions')),
      rooms: rooms.filter((r) => r.name),
      photos,
    };
  }

  function guessAddressParts(listing) {
    const label = listing.title || listing.addressFull || '';
    const parts = label.split(',').map((s) => s.trim()).filter(Boolean);

    if (!listing.houseNumber && !listing.street && parts[0]) {
      const m = parts[0].match(/^(\d+\w*)\s+(.+)$/);
      if (m) {
        listing.houseNumber = m[1];
        listing.street = m[2];
      } else {
        listing.street = listing.street || parts[0];
      }
    }

    if (parts.length > 1) {
      for (let i = 1; i < parts.length; i++) {
        const p = parts[i];
        if (/^[A-Z]{1,2}\d/i.test(p)) {
          listing.postcode = listing.postcode || p.toUpperCase();
        } else if (/tyrone|antrim|down|armagh|fermanagh|londonderry|derry/i.test(p)) {
          listing.county = listing.county || p;
        } else if (!listing.town) {
          listing.town = p;
        }
      }
    }

    // If addressFull was only "Town, County", prefer title street line
    if (listing.houseNumber && listing.street) {
      listing.addressFull = [
        [listing.houseNumber, listing.street].filter(Boolean).join(' '),
        listing.town,
        listing.county,
        listing.postcode,
      ].filter(Boolean).join(', ');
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

  function epcBand(score) {
    const s = cleanScalar(score);
    if (!s) return '';
    if (/^[A-G]\d/i.test(s)) return s.toUpperCase();
    // "61 / 66" or "66"
    if (/\//.test(s)) {
      return s.split('/').map((p) => epcBand(p.trim())).filter(Boolean).join(' / ');
    }
    const n = Number(String(s).replace(/[^\d.]/g, ''));
    if (!Number.isFinite(n)) return s;
    let band = 'G';
    if (n >= 92) band = 'A';
    else if (n >= 81) band = 'B';
    else if (n >= 69) band = 'C';
    else if (n >= 55) band = 'D';
    else if (n >= 39) band = 'E';
    else if (n >= 21) band = 'F';
    return `${band}${Math.round(n)}`;
  }

  const STYLE_LABELS = {
    detachedWithGarage: 'Detached House with Garage',
    detached: 'Detached House',
    detachedBungalow: 'Detached Bungalow',
    semiDetached: 'Semi-Detached',
    semiDetachedWithGarage: 'Semi-Detached with Garage',
    semiDetachedBungalow: 'Semi-Detached Bungalow',
    terrace: 'Terrace',
    terraced: 'Terrace',
    endTerrace: 'End-Terrace',
    townhouse: 'Townhouse',
    townHouse: 'Townhouse',
    apartment: 'Apartment',
    flat: 'Flat',
    cottage: 'Cottage',
    villa: 'Villa',
  };

  function humanizeStyle(value) {
    const raw = cleanScalar(value);
    if (!raw || raw === 'Residential') return '';
    if (STYLE_LABELS[raw]) return STYLE_LABELS[raw];
    if (/\s/.test(raw) && !/[a-z][A-Z]/.test(raw)) return raw;
    const human = raw
      .replace(/_/g, ' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .replace(/\bWith\b/g, 'with');
    if (/^Detached with Garage$/i.test(human)) return 'Detached House with Garage';
    return human;
  }

  function headline(listing) {
    const beds = listing.bedrooms ? `${listing.bedrooms} Bed` : '';
    const style = humanizeStyle(listing.style) || humanizeStyle(listing.propertyType);
    return [beds, style].filter(Boolean).join(' ') || 'Property';
  }

  function addressLineOne(listing) {
    return [listing.houseNumber, listing.street].filter(Boolean).join(' ')
      || listing.title?.split(',')[0]?.trim()
      || listing.addressFull
      || 'Property';
  }

  function addressLineTwo(listing) {
    // Match live Homes NI: "Omagh, BT79 0DB"
    if (listing.town && listing.postcode) {
      return `${listing.town}, ${listing.postcode}`;
    }
    if (listing.town) return listing.town;
    return [listing.postcode, listing.county].filter(Boolean).join(', ');
  }

  function saleStatus(listing) {
    const display = cleanScalar(listing.priceDisplay);
    const status = cleanScalar(listing.status);
    const tx = cleanScalar(listing.transaction);
    if (/for\s*sale|to\s*let|sale agreed|let agreed/i.test(display)) return display;
    if (/for\s*sale|to\s*let|sale agreed|let agreed/i.test(status)) return status;
    if (/rent|let/i.test(tx)) return 'To Let';
    if (/sale/i.test(tx) || /sale/i.test(listing.propertyType || '')) return 'For Sale';
    if (/live/i.test(display) || /live/i.test(status)) return 'For Sale';
    return display || status || 'For Sale';
  }

  function priceQualifierLabel(listing) {
    const q = cleanScalar(listing.priceQualifier);
    if (q) return q.toLowerCase();
    if (listing.priceAmount) return 'offers around';
    return 'price';
  }

  async function loadZip(file) {
    if (!global.JSZip) throw new Error('JSZip failed to load');
    const zip = await JSZip.loadAsync(file);
    const names = Object.keys(zip.files);
    const xmlName = names.find((n) => /\.xml$/i.test(n) && !zip.files[n].dir);
    if (!xmlName) throw new Error('No listing XML found in zip');

    const xmlText = await zip.files[xmlName].async('string');
    let listing = guessAddressParts(parseListingXml(xmlText));
    listing.epc = epcBand(listing.epc);

    // Drop junk "features" that are really HTML crumbs from room bodies
    listing.features = (listing.features || []).filter((f) => {
      const t = cleanFeatureLine(f);
      if (!t || t.length < 3) return false;
      if (/^accommodation comprises/i.test(t)) return false;
      if (/^[\/<]|strong>|<\/|br\/?/i.test(t)) return false;
      return true;
    });

    // Prefer room list as features when top-level features are empty/junk
    if (!listing.features.length && listing.rooms.length) {
      listing.features = listing.rooms
        .filter((r) => r.name && !/^general$/i.test(r.name))
        .slice(0, 8)
        .map((r) => r.dimensions ? `${r.name} (${r.dimensions})` : r.name);
    }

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
    saleStatus,
    priceQualifierLabel,
    stripHtml,
    epcBand,
    humanizeStyle,
  };
})(window);
