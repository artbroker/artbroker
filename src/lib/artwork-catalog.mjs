import captions from '../../public/data/collectie-bijschriften.json';
import en from '../../public/data/i18n/en.json';
import es from '../../public/data/i18n/es.json';
import de from '../../public/data/i18n/de.json';
import it from '../../public/data/i18n/it.json';

export const siteOrigin = 'https://artbroker-int.nl';
export const locales = ['nl', 'en', 'es', 'de', 'it'];
const dictionaries = { nl: {}, en, es, de, it };
const artists = {
  "HermanBrood": [
    "herman-brood",
    "Herman Brood"
  ],
  "HansJochemBakker": [
    "hans-jochem-bakker",
    "Hans Jochem Bakker"
  ],
  "Corneille": [
    "corneille",
    "Corneille"
  ],
  "KarelAppel": [
    "karel-appel",
    "Karel Appel"
  ],
  "Banksy": [
    "banksy",
    "Banksy"
  ],
  "Picasso": [
    "picasso",
    "Pablo Picasso"
  ],
  "AndyWarhol": [
    "andy-warhol",
    "Andy Warhol"
  ],
  "Dali": [
    "dali",
    "Salvador Dalí"
  ]
};
const artistBios = {
  "HermanBrood": "Herman Brood (1946 - 2001) was zanger, kunstschilder, pianist, acteur en dichter. Als zanger onderscheidde Herman Brood zich door zijn herkenbare zangstem en muzikale diversiteit. Hij was de Nederlandse belichaming van het zogenaamde seks, drugs en rock-’n-roll.",
  "HansJochemBakker": "Hans Jochem Bakker (1948) heeft als autodidact een opmerkelijke ontwikkeling ondergaan. Als telg van een kunstenaarsgeslacht liet hij zich aanvankelijk inspireren door de mystieke wereld van Salvador Dalí, waarbij zijn talent niet onderdeed voor dat van zijn geschoolde medekunstenaars.",
  "Corneille": "",
  "KarelAppel": "De Nederlandse kunstschilder, beeldhouwer en dichter Karel Appel werd in 1921 als zoon van een kapper in Amsterdam geboren.",
  "Banksy": "Banksy startte als een graffiti-artiest. Later is hij steeds meer gebruik gaan maken van sjablonen zodat het minder tijd zou kosten om een werk af te maken.",
  "Picasso": "Pablo Ruiz Picasso werd op 25 oktober 1881 geboren te Málaga. Hij was het eerste kind van Ruiz Blanco en Doña Picasso.",
  "AndyWarhol": "Andy Warhol is vooral beroemd om zijn ‘vlakke’ en contrastrijke schilderijen en zeefdrukken van verpakte producten en alledaagse objecten zoals Campbell's-soepblikken.",
  "Dali": "Salvador Dalí wordt beschouwd als één van de belangrijkste vertegenwoordigers van het surrealisme. Als kind was hij al buitengewoon geïnteresseerd in schilderkunst en kreeg hij zijn eerste schilderlessen op tienjarige leeftijd van de impressionistisch werkende kunstenaar Ramón Pichet."
};
export const tr = (locale, text) => dictionaries[locale]?.[text] || text;

// Stable across caption changes and identical to the gallery's browser key.
export const workKey = (name) => {
  let hash = 2166136261;
  for (let i = 0; i < name.length; i++) hash = Math.imul(hash ^ name.charCodeAt(i), 16777619);
  const slug = name.replace(/\.[^.]+$/, "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70).replace(/-$/, "") || "kunstwerk";
  return `${slug}-${(hash >>> 0).toString(16).padStart(8, "0")}`;
};
export const captionFor = (locale, caption) => {
  const [title, ...metadata] = caption.split(" · ");
  const details = metadata.map((detail) => tr(locale, detail).replace(/\((?:beeld|papier|blad|met lijst|zonder lijst)\)/gu, (part) => tr(locale, part)));
  return { title, details, full: [title, ...details].join(" · ") };
};
export const artworkPath = (locale, item) => `/kunstwerk/${locale}/${item.artist}/${item.key}.html`;
export const artworkUrl = (locale, item) => siteOrigin + artworkPath(locale, item);
export const collectionPath = (locale, item) => `/collectie.html?lang=${locale}#${item.artist}`;
export const isSold = (caption) => /\bverkocht\b/i.test(caption) && !/\bniet\s+verkocht\b/i.test(caption);

export const artworks = Object.entries(artists).flatMap(([folder, [artist, artistName]]) =>
  Object.entries(captions[folder] || {}).filter(([name, caption]) =>
    typeof caption === 'string' && caption.trim() && /\.(?:jpe?g|png|webp|gif|avif)$/i.test(name)
  ).map(([name, caption]) => ({
    name, caption: caption.trim(), artist, artistName, key: workKey(name), bio: artistBios[folder],
    image: `https://Artbroker.b-cdn.net/${encodeURIComponent(folder)}/${encodeURIComponent(name)}`,
  }))
);
const keys = artworks.map(item => `${item.artist}/${item.key}`);
if (new Set(keys).size !== keys.length) throw new Error('Duplicate artwork URL; inspect filename keys.');
export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
