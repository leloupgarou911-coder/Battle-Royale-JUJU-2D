import assert from 'node:assert/strict';

const bbox = '35.6951,-0.6328,35.6991,-0.6288'; // Central Oran, Algeria; approximately 400 m across.
const query = `[out:json][timeout:20];(
  way[building](${bbox});
  way[highway](${bbox});
  node[natural=tree](${bbox});
  way[leisure=park](${bbox});
  way[landuse~"grass|forest|recreation_ground"](${bbox});
  node[amenity~"bench|waste_basket|bicycle_parking|drinking_water"](${bbox});
);out geom;`;
const endpoints = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
];
let payload;
let source;
let lastError;
for (const endpoint of endpoints) {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded;charset=UTF-8',
        accept: 'application/json'
      },
      body: new URLSearchParams({ data: query }),
      signal: AbortSignal.timeout(25000)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const result = await response.json();
    if (!Array.isArray(result.elements)) throw new Error('Invalid Overpass response');
    payload = result;
    source = new URL(endpoint).hostname;
    break;
  } catch (error) {
    lastError = error;
    process.stderr.write(`Overpass endpoint ${new URL(endpoint).hostname} failed: ${error.message}\n`);
  }
}
if (!payload) throw lastError || new Error('No Overpass endpoint returned data');

const elements = payload.elements;
const counts = {
  buildings: elements.filter(e => e.type === 'way' && (e.tags?.building || e.tags?.['building:part'])).length,
  roads: elements.filter(e => e.type === 'way' && e.tags?.highway).length,
  trees: elements.filter(e => e.type === 'node' && e.tags?.natural === 'tree').length,
  parks: elements.filter(e => e.type === 'way' && (e.tags?.leisure === 'park' || /^(grass|forest|recreation_ground)$/.test(e.tags?.landuse || ''))).length,
  furniture: elements.filter(e => e.type === 'node' && /^(bench|waste_basket|bicycle_parking|drinking_water)$/.test(e.tags?.amenity || '')).length
};
assert.ok(counts.buildings > 0, 'Live OSM data should contain buildings in central Oran');
assert.ok(counts.roads > 0, 'Live OSM data should contain roads in central Oran');
console.log('LIVE OSM SOURCE:', source);
console.log('LIVE OSM COUNTS:', JSON.stringify(counts));
console.log('PASS: live OpenStreetMap data is reachable and contains mapped city structures');
