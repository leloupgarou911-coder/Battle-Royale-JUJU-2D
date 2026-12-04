import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
const errors = [];
const fixture = [
  {type:'way',id:91001,tags:{building:'house','building:levels':'2','roof:shape':'gabled','roof:material':'tile','roof:colour':'#a65f48',colour:'#d6b18b'},geometry:[{lat:35.69700,lon:-0.63091},{lat:35.69700,lon:-0.63082},{lat:35.69708,lon:-0.63082},{lat:35.69708,lon:-0.63091},{lat:35.69700,lon:-0.63091}]},
  {type:'way',id:91002,tags:{building:'commercial','building:levels':'3','roof:shape':'flat',colour:'#9aa6ad'},geometry:[{lat:35.69700,lon:-0.63075},{lat:35.69700,lon:-0.63066},{lat:35.69709,lon:-0.63066},{lat:35.69709,lon:-0.63075},{lat:35.69700,lon:-0.63075}]},
  {type:'way',id:91003,tags:{leisure:'park',name:'Visual test park'},geometry:[{lat:35.69716,lon:-0.63097},{lat:35.69716,lon:-0.63062},{lat:35.69734,lon:-0.63062},{lat:35.69734,lon:-0.63097},{lat:35.69716,lon:-0.63097}]},
  {type:'way',id:91004,tags:{highway:'tertiary',name:'Test Avenue'},geometry:[{lat:35.69694,lon:-0.63105},{lat:35.69694,lon:-0.63055}]},
  {type:'way',id:91005,tags:{highway:'footway'},geometry:[{lat:35.69718,lon:-0.63090},{lat:35.69729,lon:-0.63068}]},
  {type:'node',id:91011,lat:35.69720,lon:-0.63088,tags:{natural:'tree',height:'7'}},
  {type:'node',id:91012,lat:35.69725,lon:-0.63078,tags:{natural:'tree',leaf_type:'broadleaved'}},
  {type:'node',id:91013,lat:35.69727,lon:-0.63068,tags:{natural:'tree'}},
  {type:'node',id:91014,lat:35.69703,lon:-0.63096,tags:{amenity:'bench'}},
  {type:'node',id:91015,lat:35.69704,lon:-0.63061,tags:{amenity:'waste_basket'}},
  {type:'node',id:91016,lat:35.69712,lon:-0.63060,tags:{highway:'bus_stop'}},
  {type:'node',id:91017,lat:35.69710,lon:-0.63095,tags:{highway:'street_lamp'}},
  {type:'node',id:91025,lat:35.69710,lon:-0.63080,tags:{highway:'crossing','crossing:markings':'zebra'}},
  // Dense-neighbourhood fixtures: varied footprints, roof profiles and facade types.
  {type:'way',id:91006,tags:{building:'residential','building:levels':'4','roof:shape':'gabled','roof:material':'tile',colour:'#c08b69'},geometry:[[35.69684,-0.63125],[35.69684,-0.63112],[35.69696,-0.63112],[35.69696,-0.63125],[35.69684,-0.63125]].map(([lat,lon])=>({lat,lon}))},
  {type:'way',id:91007,tags:{building:'commercial','building:levels':'2','roof:shape':'flat','building:material':'brick'},geometry:[[35.69702,-0.63125],[35.69702,-0.63112],[35.69714,-0.63112],[35.69714,-0.63125],[35.69702,-0.63125]].map(([lat,lon])=>({lat,lon}))},
  {type:'way',id:91008,tags:{building:'industrial','building:levels':'1','roof:shape':'shed','roof:material':'metal'},geometry:[[35.69720,-0.63125],[35.69720,-0.63112],[35.69732,-0.63112],[35.69732,-0.63125],[35.69720,-0.63125]].map(([lat,lon])=>({lat,lon}))},
  {type:'way',id:91009,tags:{building:'house','building:levels':'3','roof:shape':'hipped','roof:material':'slate',colour:'#b78d73'},geometry:[[35.69684,-0.63048],[35.69684,-0.63035],[35.69696,-0.63035],[35.69696,-0.63048],[35.69684,-0.63048]].map(([lat,lon])=>({lat,lon}))},
  {type:'way',id:91010,tags:{building:'office','building:levels':'5','roof:shape':'flat','building:material':'concrete'},geometry:[[35.69702,-0.63048],[35.69702,-0.63035],[35.69714,-0.63035],[35.69714,-0.63048],[35.69702,-0.63048]].map(([lat,lon])=>({lat,lon}))},
  {type:'way',id:91018,tags:{building:'detached','building:levels':'2','roof:shape':'pyramidal','roof:material':'thatch'},geometry:[[35.69720,-0.63048],[35.69720,-0.63035],[35.69732,-0.63035],[35.69732,-0.63048],[35.69720,-0.63048]].map(([lat,lon])=>({lat,lon}))},
  {type:'node',id:91020,lat:35.69690,lon:-0.63102,tags:{natural:'tree',height:'9'}},
  {type:'node',id:91021,lat:35.69708,lon:-0.63102,tags:{natural:'tree',leaf_type:'needleleaved'}},
  {type:'node',id:91022,lat:35.69728,lon:-0.63102,tags:{natural:'tree'}},
  {type:'node',id:91023,lat:35.69690,lon:-0.63054,tags:{natural:'tree'}},
  {type:'node',id:91024,lat:35.69728,lon:-0.63054,tags:{natural:'tree',height:'6'}},
];
page.on('pageerror', e => errors.push(e.message));
try {
  const css = await readFile('node_modules/leaflet/dist/leaflet.css','utf8');
  const js = await readFile('node_modules/leaflet/dist/leaflet.js','utf8');
  await page.route('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', r=>r.fulfill({status:200,contentType:'text/css',body:css}));
  await page.route('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', r=>r.fulfill({status:200,contentType:'application/javascript',body:js}));
  await page.route('https://unpkg.com/globe.gl', r=>r.fulfill({status:200,contentType:'application/javascript',body:`window.Globe=function(){return function(host){const api={globeImageUrl(){return api},backgroundColor(){return api},showAtmosphere(){return api},atmosphereColor(){return api},atmosphereAltitude(){return api},width(){return api},height(){return api},onGlobeClick(fn){window.__earthClick=fn;return api},pointOfView(){return api},pointsData(){return api},pointAltitude(){return api},pointRadius(){return api},pointColor(){return api},labelsData(){return api},labelText(){return api},labelColor(){return api},labelSize(){return api},labelDotRadius(){return api},controls(){return {autoRotate:false,enableZoom:true}}};return api}}`}));
  await page.route('https://photon.komoot.io/**',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({features:[{geometry:{coordinates:[-0.6308,35.6971]},properties:{name:'Oran',country:'Algeria'}}]})}));
  await page.route('https://nominatim.openstreetmap.org/**',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{lat:'35.6971',lon:'-0.6308',display_name:'Oran, Algeria'}])}));
  for(const endpoint of ['https://overpass-api.de/**','https://overpass.private.coffee/**','https://maps.mail.ru/osm/tools/overpass/**']) {
    await page.route(endpoint,r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({elements:fixture})}));
  }
  await page.route('https://api.open-meteo.com/**',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({elevation:Array(25).fill(25)})}));
  await page.route('https://*.tile.openstreetmap.org/**',r=>r.fulfill({status:200,contentType:'image/svg+xml',body:`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><rect width="256" height="256" fill="#dce4d7"/><path d="M0 44H256M0 180H256M68 0V256M198 0V256" stroke="#fff" stroke-width="13"/><path d="M0 44H256M0 180H256M68 0V256M198 0V256" stroke="#c6cfc5" stroke-width="1"/><path d="M95 70h62v48H95zM14 205h38v32H14zM214 8h34v28h-34z" fill="#b8d5aa"/><path d="M110 85h24v16h-24zM20 215h18v12H20z" fill="#d5c9b9"/></svg>`}));
  await page.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.L&&document.querySelector('#map.leaflet-container'),null,{timeout:20000});
  await page.locator('#playBtn').click();
  await page.locator('#earthPicker.open').waitFor({state:'visible'});
  await page.waitForFunction(()=>typeof window.__earthClick==='function',null,{timeout:10000});
  await page.evaluate(()=>window.__earthClick({lat:35.6971,lng:-0.6308}));
  await page.locator('#confirmEarthLocation').click();
  await page.waitForFunction(()=>document.querySelector('[data-world-status]')?.textContent.includes('Carte prête'),null,{timeout:20000});
  await page.waitForTimeout(1000);
  const neonTiles=await page.evaluate(()=>Object.values(window.__jujuMap._layers).map(layer=>layer._url).filter(Boolean));
  assert.ok(neonTiles.some(url=>url.includes('tile.openstreetmap.org')),'NEON must use a cartographic basemap');
  assert.ok(neonTiles.every(url=>!url.includes('World_Imagery')),'NEON must not use satellite imagery');
  const counts=await page.evaluate(()=>({buildings:buildingPolys.length,trees:treePoints.length,parks:greenPolys.length,furniture:streetFurniturePoints.length,roads:roadLines.length,crossings:crossingPoints.length,roofShapes:[...new Set(buildingMeta.map(meta=>String(meta.tags?.['roof:shape']||'default')))],buildingTypes:[...new Set(buildingMeta.map(meta=>meta.tags?.building||meta.tags?.['building:part']||'unknown'))]}));
  assert.ok(counts.buildings>=8,'Expected dense neighbourhood with at least eight buildings: '+JSON.stringify(counts));
  assert.ok(counts.roofShapes.length>=5,'Expected varied roof profiles in the dense fixture: '+JSON.stringify(counts.roofShapes));
  assert.ok(counts.buildingTypes.length>=5,'Expected varied building categories in the dense fixture: '+JSON.stringify(counts.buildingTypes));
  assert.ok(counts.trees>=8,'Expected a tree cluster: '+JSON.stringify(counts));
  assert.ok(counts.parks>=1,'Expected a park polygon: '+JSON.stringify(counts));
  assert.ok(counts.furniture>=3,'Expected street furniture: '+JSON.stringify(counts));
  assert.ok(counts.roads>=2,'Expected roads and paths: '+JSON.stringify(counts));
  assert.ok(counts.crossings>=1,'Expected a parsed mapped crossing node: '+JSON.stringify(counts));
  // Spy on actual Canvas fill operations instead of sampling screen pixels:
  // Leaflet's map container can be offset from the fixed game canvas.
  const cyberTerrainFills = await page.evaluate(() => {
    let fills=0; const original=ctx.fill.bind(ctx);
    ctx.fill=function(...args){if(this.fillStyle==='#174c43')fills++;return original(...args)};
    render(); ctx.fill=original; return fills;
  });
  assert.ok(cyberTerrainFills>0,'Park fill should be drawn in NEON mode');
  const roofDetailStrokes = await page.evaluate(() => {
    let strokes=0; const original=ctx.stroke.bind(ctx);
    ctx.stroke=function(...args){if(this.strokeStyle==='rgba(38, 49, 48, 0.48)'||this.strokeStyle==='rgba(38,49,48,.48)')strokes++;return original(...args)};
    render(); ctx.stroke=original; return strokes;
  });
  assert.ok(roofDetailStrokes>=3,'Expected actual roof ridge/hip detail strokes to be rendered: '+roofDetailStrokes);
  const rooftopFixtures = await page.evaluate(() => {
    let fixtures=0; const original=ctx.fillRect.bind(ctx);
    ctx.fillRect=function(x,y,w,h,...args){
      if((w===5&&h===4&&this.fillStyle==='#455c63')||(w===5&&h===8&&(this.fillStyle==='#8a6252'||this.fillStyle==='#9a7661'))||(w===5&&h===3&&String(this.fillStyle).includes('165, 199, 197')))fixtures++;
      return original(x,y,w,h,...args);
    };
    render(); ctx.fillRect=original; return fixtures;
  });
  assert.ok(rooftopFixtures>=6,'Expected building-specific HVAC units, chimneys and skylights: '+rooftopFixtures);
  const renderedEntrances = await page.evaluate(() => {
    let doors=0; const original=ctx.fillRect.bind(ctx);
    ctx.fillRect=function(x,y,w,h,...args){if(w>=3&&w<=6&&h>=6&&h<=11)doors++;return original(x,y,w,h,...args)};
    render(); ctx.fillRect=original; return doors;
  });
  assert.ok(renderedEntrances>=8,'Expected a visible procedural entrance on each test building: '+renderedEntrances);
  const crosswalkStripes = await page.evaluate(() => {
    let stripes=0; const original=ctx.stroke.bind(ctx);
    ctx.stroke=function(...args){if(Math.abs(this.lineWidth-3.2)<0.01)stripes++;return original(...args)};
    drawUrbanDetails(); ctx.stroke=original; return stripes;
  });
  assert.ok(crosswalkStripes>=7,'Expected a complete zebra crossing aligned to its nearby road: '+crosswalkStripes);
  const treeCanopyDetails = await page.evaluate(() => {
    let arcs=0; const original=ctx.arc.bind(ctx);
    ctx.arc=function(...args){arcs++;return original(...args)};
    drawUrbanDetails(); ctx.arc=original; return arcs;
  });
  assert.ok(treeCanopyDetails>=16,'Expected layered canopy and highlight details for the mapped tree cluster: '+treeCanopyDetails);
  const streetObjectDetails = await page.evaluate(() => {
    let lampHeads=0, outlinedFurniture=0; const round=ctx.roundRect.bind(ctx), outline=ctx.strokeRect.bind(ctx);
    ctx.roundRect=function(...args){lampHeads++;return round(...args)};
    ctx.strokeRect=function(...args){outlinedFurniture++;return outline(...args)};
    drawUrbanDetails(); ctx.roundRect=round; ctx.strokeRect=outline;
    return {lampHeads,outlinedFurniture};
  });
  assert.ok(streetObjectDetails.lampHeads>=1,'Expected detailed lamp heads with a light housing: '+JSON.stringify(streetObjectDetails));
  assert.ok(streetObjectDetails.outlinedFurniture>=2,'Expected outlined bins and/or transit furniture: '+JSON.stringify(streetObjectDetails));
  const roomLabelChecks = await page.evaluate(() => ['maison','immeuble','commerce','hangar','bureau'].map(type => ({type,labels:interiorRoomLabels({type})})));
  for (const entry of roomLabelChecks) {
    assert.ok(entry.labels.length>=3,'Each interior category should label its rooms: '+entry.type);
    assert.ok(entry.labels.every(room=>room.name&&room.x>0&&room.x<1&&room.y>0&&room.y<1),'Room labels must remain inside the normalized floor plan: '+entry.type);
  }
  assert.ok(roomLabelChecks.find(entry=>entry.type==='maison').labels.some(room=>room.name==='CUISINE'));
  assert.ok(roomLabelChecks.find(entry=>entry.type==='hangar').labels.some(room=>room.name==='ATELIER'));
  const currentRoomChecks = await page.evaluate(() => ({
    salon:interiorRoomNameAt({type:'maison'},.24,.28),
    atelier:interiorRoomNameAt({type:'hangar'},.24,.55),
    archives:interiorRoomNameAt({type:'bureau'},.62,.72)
  }));
  assert.deepEqual(currentRoomChecks,{salon:'SALON',atelier:'ATELIER',archives:'ARCHIVES'},'Interior HUD should identify the room around the player');
  await page.evaluate(()=>setMapStyle('street'));
  const streetTerrainFills = await page.evaluate(() => {
    let fills=0; const original=ctx.fill.bind(ctx);
    ctx.fill=function(...args){if(this.fillStyle==='#83ad79')fills++;return original(...args)};
    render(); ctx.fill=original; return fills;
  });
  assert.ok(streetTerrainFills>0,'Park fill should be drawn in CARTE mode');
  await page.evaluate(()=>{setMapStyle('cyber');render()});
  await page.waitForTimeout(150);
  assert.deepEqual(errors,[],'Browser errors: '+errors.join(' | '));
  await page.screenshot({path:'juju-world-visual-check.png',fullPage:false});
  console.log('VISUAL FIXTURE COUNTS:',JSON.stringify(counts));
  console.log('PASS: isolated renderer visual fixture');
} finally { await browser.close(); }
