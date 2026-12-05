import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
const pageErrors = [];
let overpassMode = 'normal';
let citySearchMode = 'normal';
const overpassCalls = [];
const visualFixture = [
  {type:'way',id:91001,tags:{building:'house','building:levels':'2','roof:shape':'gabled','roof:material':'tile','roof:colour':'#a65f48',colour:'#d6b18b'},geometry:[{lat:35.69700,lon:-0.63091},{lat:35.69700,lon:-0.63082},{lat:35.69708,lon:-0.63082},{lat:35.69708,lon:-0.63091},{lat:35.69700,lon:-0.63091}]},
  {type:'way',id:91002,tags:{building:'commercial','building:levels':'3','roof:shape':'flat',colour:'#9aa6ad'},geometry:[{lat:35.69700,lon:-0.63075},{lat:35.69700,lon:-0.63066},{lat:35.69709,lon:-0.63066},{lat:35.69709,lon:-0.63075},{lat:35.69700,lon:-0.63075}]},
  {type:'way',id:91003,tags:{leisure:'park',name:'Visual test park'},geometry:[{lat:35.69716,lon:-0.63097},{lat:35.69716,lon:-0.63062},{lat:35.69734,lon:-0.63062},{lat:35.69734,lon:-0.63097},{lat:35.69716,lon:-0.63097}]},
  {type:'way',id:91018,tags:{landuse:'orchard',name:'Mapped orchard'},geometry:[{lat:35.69735,lon:-0.63097},{lat:35.69735,lon:-0.63082},{lat:35.69743,lon:-0.63082},{lat:35.69743,lon:-0.63097},{lat:35.69735,lon:-0.63097}]},
  {type:'way',id:91019,tags:{leisure:'flowerbed',name:'Mapped flowerbed'},geometry:[{lat:35.69735,lon:-0.63078},{lat:35.69735,lon:-0.63070},{lat:35.69742,lon:-0.63070},{lat:35.69742,lon:-0.63078},{lat:35.69735,lon:-0.63078}]},
  {type:'way',id:91004,tags:{highway:'tertiary',name:'Test Avenue'},geometry:[{lat:35.69694,lon:-0.63105},{lat:35.69694,lon:-0.63055}]},
  {type:'way',id:91005,tags:{highway:'footway'},geometry:[{lat:35.69718,lon:-0.63090},{lat:35.69729,lon:-0.63068}]},
  {type:'node',id:91011,lat:35.69720,lon:-0.63088,tags:{natural:'tree',height:'7',species:'Pinus halepensis',leaf_type:'needleleaved',leaf_cycle:'evergreen',circumference:'0.8'}},
  {type:'node',id:91012,lat:35.69725,lon:-0.63078,tags:{natural:'tree',leaf_type:'broadleaved',leaf_cycle:'deciduous'}},
  {type:'node',id:91013,lat:35.69727,lon:-0.63068,tags:{natural:'tree'}},
  {type:'node',id:91014,lat:35.69703,lon:-0.63096,tags:{amenity:'bench'}},
  {type:'node',id:91015,lat:35.69704,lon:-0.63061,tags:{amenity:'waste_basket'}},
  {type:'node',id:91016,lat:35.69712,lon:-0.63060,tags:{highway:'bus_stop'}},
  {type:'node',id:91017,lat:35.69710,lon:-0.63095,tags:{highway:'street_lamp'}}
];
page.on('pageerror', error => pageErrors.push(error.message));
// Serve Leaflet from the installed package; avoid cross-protocol URL rewrites in Playwright.
const leafletCss = await readFile('node_modules/leaflet/dist/leaflet.css', 'utf8');
const leafletJs = await readFile('node_modules/leaflet/dist/leaflet.js', 'utf8');
await page.route('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', route => route.fulfill({status:200,contentType:'text/css',body:leafletCss}));
await page.route('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', route => route.fulfill({status:200,contentType:'application/javascript',body:leafletJs}));

await page.route('https://unpkg.com/globe.gl', route => route.fulfill({status:200,contentType:'application/javascript',body:`window.Globe=function(){return function(host){const api={globeImageUrl(url){window.__earthTextureUrl=url;return api},backgroundColor(){return api},showAtmosphere(){return api},atmosphereColor(){return api},atmosphereAltitude(){return api},width(){return api},height(){return api},onGlobeClick(fn){window.__earthClick=fn;return api},pointOfView(){return api},pointsData(){return api},pointAltitude(){return api},pointRadius(){return api},pointColor(){return api},labelsData(){return api},labelText(){return api},labelColor(){return api},labelSize(){return api},labelDotRadius(){return api},controls(){return {autoRotate:false,enableZoom:true}}};return api}}`}));
await page.route('https://photon.komoot.io/**', route => citySearchMode === 'slow' ? route.fulfill({status:503,contentType:'application/json',body:'{}'}) : route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({features:[{geometry:{coordinates:[-0.6308,35.6971]},properties:{name:'Oran',country:'Algeria'}}]})}));
await page.route('https://nominatim.openstreetmap.org/**', async route => {
  if (citySearchMode === 'slow') {
    await new Promise(resolve => setTimeout(resolve, 12000));
    try { await route.fulfill({status:200,contentType:'application/json',body:'[]'}); } catch {}
    return;
  }
  await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{lat:'35.6971',lon:'-0.6308',display_name:'Oran, Algeria'}])});
});
for (const endpoint of ['https://overpass-api.de/**','https://overpass.private.coffee/**','https://maps.mail.ru/osm/tools/overpass/**']) {
  await page.route(endpoint, async route => {
    const url = route.request().url();
    overpassCalls.push(url);
    const isPrimary = url.includes('overpass-api.de');
    const isSecondary = url.includes('overpass.private.coffee');
    if (overpassMode === 'fail-all' || (overpassMode === 'fail-first' && isPrimary) || (overpassMode === 'fail-first-two' && (isPrimary || isSecondary))) {
      await route.fulfill({ status: 503, contentType: 'text/plain', body: 'Temporary test outage' });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ elements: overpassMode === 'visual-fixture' ? visualFixture : [] }) });
  });
}
await page.route('https://api.open-meteo.com/**', route => route.fulfill({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify({ elevation: Array(25).fill(25) })
}));
await page.route('https://{s}.tile.openstreetmap.org/**', route => route.abort());

async function choosePlanetStart(page,lat=35.6971,lng=-0.6308){
  await page.locator('#playBtn').click();
  await page.locator('#earthPicker.open').waitFor({state:'visible'});
  await page.waitForFunction(()=>typeof window.__earthClick==='function',null,{timeout:10000});
  await page.evaluate(({lat,lng})=>window.__earthClick({lat,lng}),{lat,lng});
  await page.locator('#confirmEarthLocation').click();
}

try {
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  try { await page.waitForFunction(() => window.L && document.querySelector('#map.leaflet-container'), null, { timeout: 20000 }); } catch (error) { throw new Error('Leaflet/game initialization timed out. Page errors: ' + pageErrors.join(' | ') + '. ' + error.message); }
  assert.match(await page.locator('#prototypeDisclosure').textContent(), /Prototype solo.*Bots simulés.*2D isométrique/);
  // Language toggle must translate real interface content, not merely relabel itself.
  await page.setViewportSize({ width: 390, height: 500 });
  assert.equal(await page.locator('#homeScreen').evaluate(el => getComputedStyle(el).overflowY), 'auto');
  await page.setViewportSize({ width: 1365, height: 900 });
  await page.locator('#languageBtn').click();
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  assert.match(await page.locator('.home-copy h1').textContent(), /YOUR WORLD/);
  assert.match(await page.locator('#prototypeDisclosure').textContent(), /Single-player prototype.*Simulated bots.*No online multiplayer/);
  assert.equal(await page.locator('#playBtn').innerText().then(v=>v.includes('PLAY')), true);
  await page.locator('#languageBtn').click();
  assert.equal(await page.locator('html').getAttribute('lang'), 'fr');
  await page.locator('#profileBtn').click();
  await page.locator('#profileModal.open').waitFor({ state: 'visible' });
  assert.equal(await page.locator('.profile-stat').count(), 4);
  await page.locator('#closeProfile').click();
  await page.locator('#playBtn').click();
  await page.locator('#earthPicker.open').waitFor({ state: 'visible' });
  await page.waitForFunction(()=>typeof window.__earthTextureUrl==='string');
  assert.match(await page.evaluate(()=>window.__earthTextureUrl),/assets\.science\.nasa\.gov.*21600x10800\.jpg/,'The planet selector must use NASA’s high-resolution global Earth texture');
  assert.equal(await page.locator('#cityModal').count(),0,'The redundant city modal must stay removed');
  // The planet selector is the only start-location screen.
  await page.waitForFunction(() => typeof window.__earthClick === 'function', null, { timeout: 10000 });
  await page.evaluate(()=>window.__earthClick({lat:36.7525,lng:3.042}));
  assert.equal(await page.locator('#confirmEarthLocation').isEnabled(),true);
  assert.match(await page.locator('#earthCoordinates').textContent(),/36.7525.*3.0420/);
  await page.locator('#earthSearchInput').fill('Oran, Algeria');
  // Keyboard gameplay shortcuts must never cancel normal text entry in the location search.
  await page.locator('#earthSearchInput').fill('');
  await page.locator('#earthSearchInput').pressSequentially('Oran, Algeria');
  assert.equal(await page.locator('#earthSearchInput').inputValue(),'Oran, Algeria','Typing in the location search must remain usable while gameplay keyboard listeners are installed');
  await page.locator('#earthSearchForm').evaluate(form=>form.requestSubmit());
  await page.locator('#earthSearchResults button').first().waitFor({state:'visible'});
  await page.locator('#earthSearchResults button').first().click();
  assert.match(await page.locator('#earthCoordinates').textContent(),/Oran|Algeria/);
  await page.locator('#confirmEarthLocation').click();
  await page.locator('body.game-active').waitFor({ state: 'attached' });
  await page.locator('#matchLoading').waitFor({state:'visible'});
  assert.match(await page.locator('#matchLoading').textContent(),/1 KM DE DIAMÈTRE/);
  assert.equal(await page.evaluate(()=>ARENA_RADIUS_METERS),500);
  assert.deepEqual(await page.evaluate(()=>SAFE_ZONE_PHASES.map(p=>p.radius)),[500,430,360,290,230,180,135,90]);
  assert.deepEqual(await page.evaluate(()=>[0,89,90,179,180,629,630,720].map(zoneRadiusAt)),[500,500,430,430,360,135,90,90]);
  assert.equal(await page.evaluate(()=>zoneDistanceToBoundary(offset(zoneCenter,120,0))),380);

  await page.evaluate(()=>showMatchLoading(false));
  assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('cyber-map')),true);
  assert.equal(await page.locator('#mapStyle').textContent(),'NEON');
  const neonTiles = await page.evaluate(()=>Object.values(window.__jujuMap._layers).map(layer=>layer._url).filter(Boolean));
  assert.ok(neonTiles.some(url=>url.includes('tile.openstreetmap.org')), 'NEON mode must use a drawn cartographic basemap');
  assert.ok(neonTiles.every(url=>!url.includes('World_Imagery')), 'NEON mode must not use satellite imagery');
  assert.equal(await page.locator('#map .leaflet-control-zoom').count(),0,'Zoom controls must be hidden during a match');
  assert.equal(await page.evaluate(()=>window.__jujuMap.getZoom()),20,'Gameplay must use the closer fixed camera distance so buildings and streets are larger');
  await page.keyboard.press('-');
  await page.keyboard.press('+');
  assert.equal(await page.evaluate(()=>window.__jujuMap.getZoom()),20,'Gameplay zoom shortcuts must not change the locked view');

  assert.equal(await page.locator('#players').textContent(),'1','A match must start with no bots already spawned');
  assert.equal(await page.locator('.environment-details').count(),1,'Technical environment information must be grouped in one collapsible panel');
  assert.equal(await page.locator('.environment-details').evaluate(el=>el.open),false,'Technical map details must be collapsed by default');
  assert.equal(await page.locator('#objectiveProgress').textContent(),'0/5','The objective counter must be visible in the compact HUD');
  assert.match(await page.locator('.weapon').textContent(),/Aucun équipement.*Sélectionne un objet/,'The equipment panel must show a clear empty state');
  assert.equal(await page.locator('#players').textContent(),'1','The initial HUD must show only the human player before bots spawn');
  assert.equal(await page.locator('.save-actions').count(),1,'Save actions must be grouped into a compact menu');
  assert.equal(await page.locator('.save-actions #saveGameBtn').count(),1,'The quick-save action must remain available in the menu');
  assert.equal(await page.locator('.save-actions #manageSavesBtn').count(),1,'The save library action must remain available in the menu');
  assert.equal(await page.locator('.save-actions').evaluate(el=>el.open),false,'The save menu must be closed by default');
  assert.equal(await page.locator('#inventorySlots .slot').count(),8,'Inventory must expose eight selectable slots');
  assert.match(await page.locator('.inventory-help').textContent(),/1–8/,'Inventory instructions must match all eight slots');
  const gameplayControlsCheck = await page.evaluate(() => {
    hydration=61; nutrition=72; charge=83; equipment[7]='battery'; selectedSlot=7; updateInventoryUI();
    const saved=captureGameSnapshot();
    const pointerEvent=new PointerEvent('pointermove',{clientX:innerWidth*.73,clientY:innerHeight*.31,bubbles:true});
    canvas.dispatchEvent(pointerEvent);
    return {slots:saved.equipment.length,selected:saved.selectedSlot,needs:saved.needs,aimFinite:Number.isFinite(aimAngle),pointerActive:aimPointer.active};
  });
  assert.deepEqual(gameplayControlsCheck,{slots:8,selected:7,needs:{hydration:61,nutrition:72,charge:83},aimFinite:true,pointerActive:true},'Mouse orientation, eight slots and survival values must be represented in the game snapshot');
  const streetFurnitureCheck = await page.evaluate(() => {
    streetFurniturePoints=[{lat:player.lat,lon:player.lng,type:'fountain'}];hydration=40;const savedLoot=loot;loot=[];
    const promptBefore=(()=>{updateInteractionPrompt();return document.querySelector('#interactionPrompt').textContent})();loot=savedLoot;
    const used=interactStreetFurniture();
    const afterFirst={used,hydration,promptBefore};
    const secondUse=interactStreetFurniture();
    return {afterFirst,secondUse,hydration};
  });
  assert.deepEqual(streetFurnitureCheck,{afterFirst:{used:true,hydration:65,promptBefore:'E · UTILISER FONTAINE'},secondUse:false,hydration:65},'Mapped fountains must restore hydration and enforce a short reuse cooldown');


  // Explorer navigation must find a clear detour around a blocked straight path
  // and record the route so the bot does not immediately walk back over it.
  const navigationCheck = await page.evaluate(() => {
    const origin = offset(player, 260, 40);
    const goal = offset(origin, 140, 0);
    const blocker = offset(origin, 18, 0);
    const bot = {pos:origin,goal,goalExpires:Date.now()+10000,targetType:'scout',personality:'scout',state:'explore',memory:{visited:[],stuck:0}};
    const previousObstacles=obstacles,previousLoot=loot,previousBuildings=buildingPolys;
    obstacles = [blocker]; loot = []; buildingPolys = [];
    const next = botNextPosition(bot);
    const result = {moved:distance(origin,next)>1,clear:!isBlocked(next),progress:distance(next,goal)<distance(origin,goal),remembered:bot.memory.visited.length};
    obstacles = previousObstacles; loot = previousLoot; buildingPolys = previousBuildings;
    return result;
  });
  assert.deepEqual(navigationCheck,{moved:true,clear:true,progress:true,remembered:1},'Bots must choose a safe detour and remember their movement');

  // Player movement must sample the full segment, not only its endpoint,
  // and slide along a building footprint when diagonal movement is blocked.
  const playerMovementCheck = await page.evaluate(() => {
    const origin=offset(player,260,40),previousBuildings=buildingPolys,previousMeta=buildingMeta,previousObstacles=obstacles;
    const corner=[offset(origin,1,.4),offset(origin,3,.4),offset(origin,3,2.4),offset(origin,1,2.4)].map(p=>[p.lat,p.lng]);
    buildingPolys=[corner];buildingMeta=[{}];obstacles=[];
    const diagonal=offset(origin,4.2/Math.sqrt(1.25),4.2*.5/Math.sqrt(1.25));
    const directBlocked=!movementPathClear(origin,diagonal);
    const slid=resolveMovementCandidate(origin,1,.5,4.2);
    const slideClear=!!slid&&!isBlocked(slid)&&distance(origin,slid)>2;
    buildingPolys=[];buildingMeta=[];
    const roadClear=movementPathClear(origin,offset(origin,4.2,0));
    buildingPolys=previousBuildings;buildingMeta=previousMeta;obstacles=previousObstacles;
    return {directBlocked,slideClear,roadClear};
  });
  assert.deepEqual(playerMovementCheck,{directBlocked:true,slideClear:true,roadClear:true},'Player movement must not tunnel through buildings and must remain free on roads');

  assert.equal(await page.locator('#map').evaluate(el=>el.classList.contains('leaflet-container')),true);


  // Regression: Leaflet raster tiles must not be hidden by a later CSS rule.
  const tileDisplay = await page.locator('#map .leaflet-tile-pane').evaluate(el => getComputedStyle(el).display);
  assert.notEqual(tileDisplay, 'none');

  // Periodic autosave must create a recoverable save even without clicking the save button.
  await page.waitForTimeout(6000);
  let autosaved = await page.evaluate(() => JSON.parse(localStorage.getItem('juju-world-saves-v2') || '[]'));
  assert.ok(autosaved[0]?.data, 'Expected periodic autosave during active gameplay');
  // Planet search must recover cleanly when both geocoders are unavailable.
  await page.locator('#locate').click();
  await page.locator('#earthPicker.open').waitFor({state:'visible'});
  citySearchMode = 'slow';
  await page.locator('#earthSearchInput').fill('Very slow location');
  await page.locator('#earthSearchForm').evaluate(form=>form.requestSubmit());
  await page.getByText(/Aucun résultat|No results|Essaie un autre nom|Try another name/).waitFor({state:'visible',timeout:12000});
  assert.equal(await page.locator('#earthSearchButton').isDisabled(), false);
  citySearchMode = 'normal';
  await page.locator('#closeEarthPicker').click();

  const savedSnapshot = await page.evaluate(() => {
    bots = [{pos:offset(player,80,30),score:2,personality:'collector',state:'collect',lastScanAt:123,targetType:'fragment',goal:offset(player,100,50),goalExpires:Date.now()+3000,memory:{visited:[{lat:player.lat,lng:player.lng}],stuck:1}}];
    // Read the exact snapshot in the same browser task as saving. The periodic
    // autosave may legitimately update live bot AI state on the next timer tick.
    saveIntoSlot(0);
    return JSON.parse(localStorage.getItem('juju-world-saves-v2'))[0].data;
  });
  const library = await page.evaluate(() => JSON.parse(localStorage.getItem('juju-world-saves-v2')));
  assert.equal(library.length, 6, 'Expected six independent save slots');
  assert.ok(savedSnapshot && Array.isArray(savedSnapshot.loot) && savedSnapshot.loot.length > 0);
  assert.ok(savedSnapshot.loot.every(item => typeof item.type === 'string' && item.type.length > 0));
  assert.equal(savedSnapshot.bots[0].score, 2, 'Save data must preserve explorer bot score');
  assert.equal(savedSnapshot.bots[0].state, 'collect', 'Save data must preserve explorer bot state');
  assert.equal(savedSnapshot.bots[0].personality, 'collector', 'Save data must preserve explorer bot personality');
  assert.equal(savedSnapshot.bots[0].memory.visited.length, 1, 'Save data must preserve bot exploration memory');
  const restoredInteriorMemory = await page.evaluate(() => restoreInteriorVisited(['18,18','invalid','2,3','4,5']));
  assert.deepEqual(restoredInteriorMemory,['18,18','2,3','4,5'],'Loading a save must retain valid interior exploration memory and reject malformed keys');
  // Multiple slots are usable from the in-game manager and backups can move between devices.
  // The save controls are intentionally collapsed to reduce HUD clutter.
  await page.locator('.save-actions > summary').click();
  await page.locator('#manageSavesBtn').click();
  try {
    await page.locator('#saveLibraryModal.open').waitFor({ state: 'visible', timeout: 8000 });
  } catch (error) {
    const diagnostic = await page.evaluate(() => ({
      button: document.querySelector('#manageSavesBtn')?.outerHTML,
      modal: document.querySelector('#saveLibraryModal')?.className,
      feedback: document.querySelector('#saveLibraryFeedback')?.textContent,
      saveSlots: document.querySelector('#saveSlots')?.innerHTML?.slice(0,500)
    }));
    throw new Error('Save library did not open: '+JSON.stringify({diagnostic,pageErrors})+'; '+error.message);
  }
  await page.locator('.save-slot').nth(1).getByRole('button', { name: 'Sauvegarder ici' }).click();
  assert.match(await page.locator('#saveLibraryFeedback').textContent(), /Partie sauvegardée/);
  const twoSlots = await page.evaluate(() => JSON.parse(localStorage.getItem('juju-world-saves-v2')));
  assert.ok(twoSlots[1].data, 'Expected second save slot to contain a game');
  const [backupDownload] = await Promise.all([page.waitForEvent('download'), page.locator('#exportSaves').click()]);
  assert.equal(backupDownload.suggestedFilename(), 'juju-world-saves-backup.json');
  const backupPayload = await page.evaluate(() => {const slots=JSON.parse(localStorage.getItem('juju-world-saves-v2'));slots[1].data=null;slots[1].savedAt=null;return JSON.stringify({format:'juju-world-backup',version:1,slots});});
  await page.locator('#importSavesFile').setInputFiles({name:'juju-backup.json',mimeType:'application/json',buffer:Buffer.from(backupPayload)});
  await page.waitForFunction(() => {const slots=JSON.parse(localStorage.getItem('juju-world-saves-v2') || '[]');return slots.length===6 && slots[1].data===null;});
  await page.locator('#closeSaveLibrary').click();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#savesBtn').click();
  await page.locator('#saveLibraryModal.open').waitFor({ state: 'visible' });
  assert.equal(await page.locator('.save-slot').count(), 6);
  await page.locator('.save-slot').first().getByRole('button', { name: 'Charger' }).click();
  await page.locator('body.game-active').waitFor({ state: 'attached' });
  const restoredBot = await page.evaluate(() => ({score:bots[0]?.score,personality:bots[0]?.personality,state:bots[0]?.state,visited:bots[0]?.memory?.visited?.length}));
  assert.deepEqual(restoredBot, {score:2,personality:'collector',state:'collect',visited:1}, 'Loading a save must restore explorer AI progress and memory');
  const checkpoint = await page.evaluate(() => ({lat:player.lat,lng:player.lng}));
  await page.evaluate(() => { player = L.latLng(player.lat + 0.0005, player.lng); });
  await page.locator('.save-actions > summary').click();
  await page.locator('#manageSavesBtn').click();
  await page.locator('#saveLibraryModal.open').waitFor({ state: 'visible' });
  await page.locator('.save-slot').first().getByRole('button', { name: 'Charger' }).click();
  const restoredCheckpoint = await page.evaluate(() => ({lat:player.lat,lng:player.lng}));
  assert.ok(Math.abs(restoredCheckpoint.lat-checkpoint.lat)<1e-8, 'Loading the active slot must restore its saved checkpoint, not overwrite it with current state');

  // Restoring a legitimate zero countdown must not reset the match timer.
  const zeroTimerRestore = await page.evaluate(() => {
    const snapshot = captureGameSnapshot();
    snapshot.countdown = 0;
    snapshot.zoneRadius = 0;
    applyGameSnapshot(snapshot);
    return { countdown, zoneRadius };
  });
  assert.deepEqual(zeroTimerRestore, { countdown: 0, zoneRadius: 0 }, 'Save restoration must preserve meaningful zero values rather than replacing them with defaults');

  // Imported saves must reject impossible coordinates and ignore invalid optional points.
  const geographicSaveValidation = await page.evaluate(() => {
    const snapshot = captureGameSnapshot();
    const expectedBots = snapshot.bots.length;
    const expectedLoot = snapshot.loot.length;
    snapshot.zoneCenter = { lat: 999, lng: 999 };
    snapshot.bots.push({ lat: 999, lng: 999, score: 5 });
    snapshot.loot.push({ lat: 999, lng: 999, type: 'water' });
    snapshot.waypoint = { lat: 999, lng: 999 };
    applyGameSnapshot(snapshot);
    let invalidPlayerRejected = false;
    try { applyGameSnapshot({ player: { lat: 999, lng: 0 } }); } catch { invalidPlayerRejected = true; }
    return {
      bots: bots.length,
      loot: loot.length,
      expectedBots,
      expectedLoot,
      zoneCenterMatchesPlayer: Math.abs(zoneCenter.lat-player.lat)<1e-10 && Math.abs(zoneCenter.lng-player.lng)<1e-10,
      waypointCleared: waypoint === null,
      invalidPlayerRejected
    };
  });
  assert.deepEqual(geographicSaveValidation, {
    bots: geographicSaveValidation.expectedBots,
    loot: geographicSaveValidation.expectedLoot,
    expectedBots: geographicSaveValidation.expectedBots,
    expectedLoot: geographicSaveValidation.expectedLoot,
    zoneCenterMatchesPlayer: true,
    waypointCleared: true,
    invalidPlayerRejected: true
  }, 'Save loading must validate geographic ranges and safely discard malformed optional coordinates');

  // Corrupt entries must be normalized instead of crashing the renderer.
  await page.evaluate(() => {
    const slots = JSON.parse(localStorage.getItem('juju-world-saves-v2'));
    slots[0].data.equipment = ['unknown-item'];
    slots[0].data.loot[0].type = 'unknown-item';
    slots[0].data.health = 0;
    localStorage.setItem('juju-world-saves-v2', JSON.stringify(slots));
    localStorage.setItem('juju-autosave', 'false'); // prevent the intentional pagehide backup from replacing the corrupted fixture
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#savesBtn').click();
  await page.locator('#saveLibraryModal.open').waitFor({ state: 'visible' });
  await page.locator('.save-slot').first().getByRole('button', { name: 'Charger' }).click();
  await page.locator('body.game-active').waitFor({ state: 'attached' });
  assert.equal(await page.locator('.weapon b').textContent(), 'Aucun équipement');
  assert.equal(await page.locator('.health b').textContent(), '0', 'A saved zero health value must not be restored as full health');
  await page.waitForFunction(() => document.querySelector('#terrainReadout')?.textContent.includes('ALT. 25 m'), null, { timeout: 15000 });

  // Regression: the mobile D-pad must follow the selected ZQSD layout.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.setViewportSize({ width: 390, height: 500 });
  await page.locator('#settingsBtn').click();
  const settingsBox = await page.locator('#settingsModal .settings-card').boundingBox();
  assert.ok(settingsBox && settingsBox.y >= 0 && settingsBox.y + settingsBox.height <= 500, 'Settings dialog should fit or scroll within a short mobile viewport');
  await page.locator('#movementLayout').selectOption('zqsd');
  await page.locator('#saveSettings').click();
  await choosePlanetStart(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const up = page.locator('.mobile-pad [data-dir=up]');
  await up.waitFor({ state: 'visible' });
  await up.hover();
  await page.mouse.down();
  assert.equal(await up.getAttribute('data-active-key'), 'z');
  await page.mouse.up();
  assert.equal(await up.getAttribute('data-active-key'), null);

  // Fallback endpoint: the primary service fails, the secondary one succeeds.
  overpassMode = 'fail-first';
  await page.reload({ waitUntil: 'domcontentloaded' });
  await choosePlanetStart(page);
  await page.waitForFunction(() => document.querySelector('[data-world-status]')?.textContent.includes('Carte prête'), null, { timeout: 15000 });
  assert.ok(overpassCalls.some(url => url.includes('overpass.private.coffee')), 'Expected independent secondary Overpass endpoint to be used');

  // If the first two independent services fail, the third must be tried.
  overpassMode = 'fail-first-two';
  await page.reload({ waitUntil: 'domcontentloaded' });
  await choosePlanetStart(page);
  await page.waitForFunction(() => document.querySelector('[data-world-status]')?.textContent.includes('Carte prête'), null, { timeout: 15000 });
  assert.ok(overpassCalls.some(url => url.includes('maps.mail.ru')), 'Expected third independent Overpass endpoint to be used');

  // Total outage must expose a working retry control; the next attempt recovers.
  overpassMode = 'fail-all';
  await page.reload({ waitUntil: 'domcontentloaded' });
  await choosePlanetStart(page);
  const retry = page.locator('[data-world-retry]');
  await retry.waitFor({ state: 'visible', timeout: 20000 });
  overpassMode = 'normal';
  await retry.click();
  await page.waitForFunction(() => document.querySelector('[data-world-status]')?.textContent.includes('Carte prête'), null, { timeout: 15000 });

  // Visual fixture: exercise the real renderer with representative mapped features.
  overpassMode = 'visual-fixture';
  await page.reload({ waitUntil: 'domcontentloaded' });
  await choosePlanetStart(page);
  await page.waitForFunction(() => document.querySelector('[data-world-status]')?.textContent.includes('Carte prête'), null, { timeout: 15000 });
  await page.waitForTimeout(800);
  const visualCounts = await page.evaluate(() => ({
    buildings: buildingPolys.length,
    trees: treePoints.length,
    evergreenTrees: treePoints.filter(tree=>tree.leaf_type==='needleleaved'&&tree.leaf_cycle==='evergreen'&&tree.species==='Pinus halepensis'&&tree.circumference>0).length,
    deciduousTrees: treePoints.filter(tree=>tree.leaf_type==='broadleaved'&&tree.leaf_cycle==='deciduous').length,
    parks: greenPolys.length,
    gardens: gardenPolys.length,
    furniture: streetFurniturePoints.length,
    roads: roadLines.length
  }));
  assert.ok(visualCounts.buildings >= 2, 'Visual fixture should render multiple building footprints');
  assert.ok(visualCounts.trees >= 3, 'Visual fixture should render several trees');
  assert.equal(visualCounts.evergreenTrees, 1, 'Mapped evergreen tree attributes must survive OSM parsing');
  assert.equal(visualCounts.deciduousTrees, 1, 'Mapped deciduous tree attributes must survive OSM parsing');
  assert.ok(visualCounts.parks >= 1, 'Visual fixture should render a park');
  assert.equal(visualCounts.gardens, 2, 'Mapped orchard and flowerbed polygons must be classified as garden terrain');
  assert.ok(visualCounts.furniture >= 3, 'Visual fixture should render street furniture');
  assert.ok(visualCounts.roads >= 2, 'Visual fixture should render roads and paths');


  // Nearby object interaction: prompt, selection and replacement when all eight slots are occupied.
  const interactionCheck = await page.evaluate(() => {
    gameEnded = false;
    matchScore = 0;
    player = L.latLng(35.6971,-0.6308);
    equipment = ['bandage','medkit','water','food','battery','bandage','water','food'];
    selectedSlot = 2;
    loot = [{pos:offset(player,24,0),type:'map'},{pos:offset(player,110,0),type:'water'}];
    const focused = nearestLootIndex(70);
    const before = {focusedType:loot[focused]?.type, promptExists:!!document.getElementById('interactionPrompt')};
    collect();
    return {before,slotAfter:equipment[2],droppedOldItem:loot.some(o=>o.type==='water'&&distance(player,o.pos)<35),mapFragments:matchScore};
  });
  assert.deepEqual(interactionCheck,{before:{focusedType:'map',promptExists:true},slotAfter:'map',droppedOldItem:true,mapFragments:1},'Nearby interaction should prioritize the closest object and replace the selected slot when inventory is full');

  // Parked vehicles: enter/exit, speed modifier and collision exemption are reversible.
  const vehicleCheck = await page.evaluate(() => {
    const previous = { player, vehicles: vehiclePoints, obstacles, active: activeVehicleIndex };
    player = L.latLng(0,0);
    const parked = offset(player,18,0);
    vehiclePoints = [{pos:parked,angle:0,seed:1,isVehicle:true}];
    obstacles = [parked];
    activeVehicleIndex = -1;
    const approach = nearestVehicleIndex(30);
    const entered = interactVehicle();
    const whileRiding = {active:activeVehicleIndex,speed:vehicleTravelFactor(),blocked:isBlocked(parked)};
    const exited = interactVehicle();
    const afterExit = {active:activeVehicleIndex,speed:vehicleTravelFactor(),blocked:isBlocked(parked)};
    player = previous.player; vehiclePoints = previous.vehicles; obstacles = previous.obstacles; activeVehicleIndex = previous.active;
    return {approach,entered,whileRiding,exited,afterExit};
  });
  assert.deepEqual(vehicleCheck,{approach:0,entered:true,whileRiding:{active:0,speed:1.65,blocked:false},exited:true,afterExit:{active:-1,speed:1,blocked:true}},'A parked vehicle should provide a reversible travel boost while remaining collision-aware');

  // Building entrance: the nearest facade is highlighted, entry snaps to its outside doorway, and exit returns there.
  const entranceCheck = await page.evaluate(() => {
    const previous = {player,polys:buildingPolys,meta:buildingMeta,inside:interior,doors:buildingDoorStates};
    player = L.latLng(35.69725,-0.6308);
    buildingPolys = [[
      [35.69700,-0.63085],[35.69700,-0.63075],
      [35.69710,-0.63075],[35.69710,-0.63085],
      [35.69700,-0.63085]
    ]];
    buildingPolys.push([[35.71000,-0.63085],[35.71000,-0.63075],[35.71010,-0.63075],[35.71010,-0.63085],[35.71000,-0.63085]]);
    buildingMeta = [{type:'maison',variant:0,levels:1}];
    interior = null;buildingDoorStates={};
    const entrance = nearestBuildingEntrance(24);
    const near = !!entrance && entrance.index===0 && entrance.distance < 24;
    const initiallyOpen = buildingDoorIsOpen(0);
    interactBuildingDoor();
    const closed = !buildingDoorIsOpen(0);
    toggleInterior();
    const blockedWhileClosed = interior === null;
    interactBuildingDoor();
    const reopened = buildingDoorIsOpen(0);
    toggleInterior();
    const entered = !!interior;
    const returnAtDoor = !!interior && distance(interior.returnPos,entrance.position) < .01;
    const playerAtDoor = distance(player,entrance.position) < .01;
    toggleInterior();
    const exited = interior === null;
    const restoredAtDoor = distance(player,entrance.position) < .01;
    buildingDoorStates[buildingDoorKey(0)]=false;
    const savedDoorState = captureGameSnapshot().buildingDoorStates?.[buildingDoorKey(0)]===false;
    player = previous.player; buildingPolys = previous.polys; buildingMeta = previous.meta; interior = previous.inside;buildingDoorStates=previous.doors;
    return {near,initiallyOpen,closed,blockedWhileClosed,reopened,entered,returnAtDoor,playerAtDoor,exited,restoredAtDoor,savedDoorState};
  });
  assert.deepEqual(entranceCheck,{near:true,initiallyOpen:true,closed:true,blockedWhileClosed:true,reopened:true,entered:true,returnAtDoor:true,playerAtDoor:true,exited:true,restoredAtDoor:true,savedDoorState:true},'Exterior doors should open and close, block entry while closed, preserve the exact doorway, and enter the save snapshot');
  // OSM entrance nodes should be assigned to the nearest building and preferred over procedural doors.
  const mappedEntranceCheck = await page.evaluate(() => {
    const previous={player,polys:buildingPolys,meta:buildingMeta};
    const poly=[[35.69700,-0.63085],[35.69700,-0.63075],[35.69710,-0.63075],[35.69710,-0.63085],[35.69700,-0.63085]];
    buildingPolys=[poly];buildingMeta=[{type:'maison',variant:0}];
    const mappedNode={lat:35.69710,lon:-0.63080,tags:{entrance:'main'}};
    associateBuildingEntrances([mappedNode]);
    const mappedCount=buildingMeta[0].entrances.length;
    player=L.latLng(35.69715,-0.63080);
    const chosen=buildingDoor(0,player);
    const node=L.latLng(mappedNode.lat,mappedNode.lon);
    const offsetFromMapped=distance(chosen,node);
    buildingMeta[0].entrances=[];
    const fallback=buildingDoor(0,player);
    const fallbackAvailable=Number.isFinite(fallback.lat)&&Number.isFinite(fallback.lng);
    player=previous.player;buildingPolys=previous.polys;buildingMeta=previous.meta;
    return {mappedCount,offsetFromMapped,fallbackAvailable};
  });
  assert.equal(mappedEntranceCheck.mappedCount,1,'An OSM entrance node near a building outline should be associated with that building');
  assert.ok(mappedEntranceCheck.offsetFromMapped>3&&mappedEntranceCheck.offsetFromMapped<6,'The player doorway should be placed just outside the mapped entrance node');
  assert.equal(mappedEntranceCheck.fallbackAvailable,true,'Procedural entrance fallback should remain available without OSM entrance nodes');


  // Competition regression: scanning a nearby explorer awards points but does not delete the bot.
  const competitionCheck = await page.evaluate(() => {
    gameEnded = false;
    matchScore = 0;
    bots = [{ pos: offset(player, 20, 0), score: 0, lastScanAt: 0, state: 'explore' }];
    arcadeAction();
    const afterFirst = { bots: bots.length, score: matchScore, botScore: bots[0]?.score };
    arcadeAction();
    return { afterFirst, afterCooldownCheck: { bots: bots.length, score: matchScore } };
  });
  assert.deepEqual(competitionCheck.afterFirst, { bots: 1, score: 1, botScore: 0 }, 'Scanning should award one point without removing the explorer bot');
  assert.deepEqual(competitionCheck.afterCooldownCheck, { bots: 1, score: 1 }, 'A bot signal cannot be scanned repeatedly during its cooldown');

  const windowStyleCheck = await page.evaluate(() => ['house','commercial','office','industrial'].map(building=>buildingWindowStyle({tags:{building}})));
  assert.deepEqual(windowStyleCheck,['domestic','display','grid','clerestory'],'Window geometry should reflect the building category');

  // OSM building tags select distinct facade treatments.
  const facadeStyleCheck = await page.evaluate(() => ['industrial','shop','office','residential'].map(building=>buildingFacadeStyle({tags:{building},type:building==='shop'?'commerce':building==='industrial'?'hangar':building==='office'?'bureau':'maison'})));
  assert.deepEqual(facadeStyleCheck,['industrial','shop','office','residential'],'Building facade style should follow OpenStreetMap building classifications');

  // Building doors use stable OSM identity, not transient array positions.
  const stableDoorCheck = await page.evaluate(() => {
    const savedMeta=buildingMeta,savedPolys=buildingPolys,savedStates=buildingDoorStates;
    buildingMeta=[{osmType:'way',osmId:8123},{osmType:'relation',osmId:91}];
    buildingPolys=[[[35.1,-0.6],[35.1,-0.599],[35.101,-0.599],[35.101,-0.6],[35.1,-0.6]],[[35.2,-0.6],[35.2,-0.599],[35.201,-0.599],[35.201,-0.6],[35.2,-0.6]]];
    buildingDoorStates={'way:8123':false};
    const key=buildingDoorKey(0),closed=!buildingDoorIsOpen(0);
    buildingMeta.unshift({osmType:'way',osmId:777});buildingPolys.unshift([[35,-0.6],[35,-0.599],[35.001,-0.599],[35.001,-0.6],[35,-0.6]]);
    const stillClosed=!buildingDoorIsOpen(1),otherOpen=buildingDoorIsOpen(0);
    buildingMeta=savedMeta;buildingPolys=savedPolys;buildingDoorStates=savedStates;
    return {key,closed,stillClosed,otherOpen};
  });
  assert.deepEqual(stableDoorCheck,{key:'way:8123',closed:true,stillClosed:true,otherOpen:true},'Door state must follow the OSM building identity when map array order changes');

  // Match arena: a selected location defines a 1 km diameter play area.
  const arenaCheck = await page.evaluate(() => ({radius:ARENA_RADIUS_METERS,duration:MATCH_DURATION_SECONDS,inside:isInsideArena(offset(zoneCenter,499,0)),outside:isInsideArena(offset(zoneCenter,501,0))}));
  assert.deepEqual(arenaCheck,{radius:500,duration:720,inside:true,outside:false},'The match must use a 1 km diameter arena and a 12 minute round');
  const leaderboardCheck = await page.evaluate(() => {
    const previous={score:matchScore,bots,roster:botRoster};
    matchScore=3;
    botRoster=[
      {score:4,personality:'scout',displayName:'Éclaireur IA 1'},
      {score:1,personality:'collector',displayName:'Collecteur IA 2'},
      {score:3,personality:'investigator',displayName:'Observateur IA 3'}
    ];
    bots=[botRoster[0],botRoster[2]]; // The collector has left the active match but remains in the final standings.
    const ranking=buildMatchRanking().map(({name,score,isPlayer,active})=>({name,score,isPlayer,active}));
    matchScore=previous.score;bots=previous.bots;botRoster=previous.roster;
    return ranking;
  });
  assert.deepEqual(leaderboardCheck,[
    {name:'Éclaireur IA 1',score:4,isPlayer:false,active:true},
    {name:'Toi',score:3,isPlayer:true,active:undefined},
    {name:'Observateur IA 3',score:3,isPlayer:false,active:true},
    {name:'Collecteur IA 2',score:1,isPlayer:false,active:false}
  ],'The final leaderboard must retain inactive explorers and sort all participants by score');
  const arenaSpawnCheck = await page.evaluate(() => Array.from({length:24},()=>distance(zoneCenter,randomArenaPosition(160,420))).every(d=>d>=160&&d<=420));
  assert.equal(arenaSpawnCheck,true,'Loot and explorer spawn sampling must stay inside the selected arena radius band');

  // Interior navigation: bots must open a doorway encountered on their room path.
  const interiorDoorCheck = await page.evaluate(() => {
    const bot = {insideBuilding:0,interiorDoors:{}};
    const opened = botOpenInteriorDoor(bot,.5,.19,{type:'maison'});
    return {opened,doorState:bot.interiorDoors[0]===true};
  });
  assert.deepEqual(interiorDoorCheck,{opened:0,doorState:true},'Explorer bots must open doors along their interior route');

  // Stair navigation: an explorer with a three-floor target advances one floor per landing.
  const stairCheck = await page.evaluate(() => {
    const meta={type:'maison',variant:0,levels:3};
    const stair=botStairPosition(meta);
    const bot = {floor:0,floorGoal:2};
    const first = botStairTransition(bot,meta);
    const afterFirst = bot.floor;
    const second = botStairTransition(bot,meta);
    return {stairReachable:!!stair&&!interiorBlocked(stair.x,stair.y,meta,true),stairNearLanding:!!stair&&Math.hypot(stair.x-.89,stair.y-.83)<.12,first,afterFirst,second,finalFloor:bot.floor,floorGoal:bot.floorGoal};
  });
  assert.deepEqual(stairCheck,{stairReachable:true,stairNearLanding:true,first:true,afterFirst:1,second:true,finalFloor:2,floorGoal:2},'Bots must reach an accessible stair landing and follow their saved floor target through intermediate landings');
  const sameFloorStairCheck = await page.evaluate(() => {const bot={floor:0,floorGoal:0};const changed=botStairTransition(bot,{type:'maison',variant:0,levels:3});return {changed,floor:bot.floor,floorGoal:bot.floorGoal}});
  assert.equal(sameFloorStairCheck.changed,true,'A bot arriving at the stairs with its current floor as target must choose and begin a new floor transition');
  assert.equal(sameFloorStairCheck.floor,1,'A bot must leave the landing instead of remaining stuck on the same floor');
  assert.ok(sameFloorStairCheck.floorGoal>0&&sameFloorStairCheck.floorGoal<3,'The replacement floor target must be a valid different floor');

  // Indoor route planning must choose reachable points and avoid furniture.
  const indoorRouteCheck = await page.evaluate(() => {
    const bot={score:0,interiorVisited:['18,18']},meta={type:'maison',variant:0};
    const requestedExit={x:.5,y:.19};
    const plan=botPlanInteriorRoute(bot,meta,{x:.5,y:.5},requestedExit);
    const end=plan.route.at(-1);
    const plannedKey=Math.round(plan.goal.x*20)+','+Math.round(plan.goal.y*20);
    return {hasRoute:plan.route.length>1,goalReachable:!interiorBlocked(plan.goal.x,plan.goal.y,meta,true),allStepsWalkable:plan.route.every(p=>!interiorBlocked(p.x,p.y,meta,true)),remembersGoal:bot.interiorVisited.includes(plannedKey),routeEndsAtGoal:Math.hypot(end.x-plan.goal.x,end.y-plan.goal.y)<.001,honorsRequestedExit:Math.hypot(plan.goal.x-requestedExit.x,plan.goal.y-requestedExit.y)<.06};
  });
  assert.deepEqual(indoorRouteCheck,{hasRoute:true,goalReachable:true,allStepsWalkable:true,remembersGoal:true,routeEndsAtGoal:true,honorsRequestedExit:true},'Indoor bots must honor the requested exit instead of wandering toward another room');

  // Interior exit: a bot leaves only after reaching the doorway target.
  const interiorExitCheck = await page.evaluate(() => ({atDoor:botInteriorExitReached({interiorExiting:true,roomX:0,roomY:(.19-.5)/.4}),awayFromDoor:botInteriorExitReached({interiorExiting:true,roomX:.5,roomY:.5}),notExiting:botInteriorExitReached({interiorExiting:false,roomX:0,roomY:(.19-.5)/.4})}));
  assert.deepEqual(interiorExitCheck,{atDoor:true,awayFromDoor:false,notExiting:false},'Explorer bots must reach the exit before leaving a building');

  const floorMemoryCheck = await page.evaluate(() => {
    const bot={floor:0,interiorVisited:[],interiorFloorVisited:[]},meta={type:'maison',variant:0};
    const first=botPlanInteriorRoute(bot,meta,{x:.5,y:.5});
    bot.floor=1;
    const second=botPlanInteriorRoute(bot,meta,{x:.5,y:.5});
    return {firstRemembered:bot.interiorFloorVisited.some(k=>k.startsWith('0:')),secondRemembered:bot.interiorFloorVisited.some(k=>k.startsWith('1:')),distinctFloors:new Set(bot.interiorFloorVisited.map(k=>k.split(':')[0])).size,hasRoutes:first.route.length>0&&second.route.length>0};
  });
  assert.deepEqual(floorMemoryCheck,{firstRemembered:true,secondRemembered:true,distinctFloors:2,hasRoutes:true},'Indoor exploration memory must distinguish identical room coordinates on different floors');
  const floorChoiceCheck = await page.evaluate(() => ({
    first:botChooseInteriorFloor({floor:0,score:0,interiorFloorVisited:['0:1,1','1:2,2','1:3,3','2:4,4']},{levels:4},0),
    tieBreak:botChooseInteriorFloor({floor:0,score:1,interiorFloorVisited:[]},{levels:4},0),
    singleFloor:botChooseInteriorFloor({floor:0},{levels:1},0)
  }));
  assert.deepEqual(floorChoiceCheck,{first:3,tieBreak:2,singleFloor:0},'Indoor bots must prefer the least-visited accessible floor and use a stable personality tie-break');

  const stairTransitionCheck = await page.evaluate(() => {
    const meta={type:'maison',variant:0,levels:3},stair=botStairPosition(meta),bot={floor:0,floorGoal:2,roomX:(stair.x-.5)/.4,roomY:(stair.y-.5)/.4,interiorPath:[]};
    const first=botTryInteriorStairTransition(bot,meta),firstFloor=bot.floor;
    const blockedRepeat=botTryInteriorStairTransition(bot,meta);
    bot.roomX=(stair.x+.2-.5)/.4;bot.roomY=(stair.y-.5)/.4;
    botTryInteriorStairTransition(bot,meta);
    bot.roomX=(stair.x-.5)/.4;bot.roomY=(stair.y-.5)/.4;
    const second=botTryInteriorStairTransition(bot,meta),secondFloor=bot.floor;
    const blockedAtGoal=botTryInteriorStairTransition(bot,meta);
    return {first,firstFloor,blockedRepeat,second,secondFloor,blockedAtGoal};
  });
  assert.deepEqual(stairTransitionCheck,{first:true,firstFloor:1,blockedRepeat:false,second:true,secondFloor:2,blockedAtGoal:false},'Indoor bots must advance one floor per stair visit without oscillating on the landing');
  const interiorVisitBudgetCheck = await page.evaluate(() => ({
    oneFloorMin:botInteriorVisitDuration(1,0),
    oneFloorMax:botInteriorVisitDuration(1,.999),
    threeFloor:botInteriorVisitDuration(3,0),
    capped:botInteriorVisitDuration(12,.999),
    floorZeroVisits:botInteriorVisitsOnFloor({floor:0,interiorFloorVisited:['0:1,2','1:1,2','0:3,4']}),
    floorOneVisits:botInteriorVisitsOnFloor({floor:1,interiorFloorVisited:['0:1,2','1:1,2','0:3,4']})
  }));
  assert.deepEqual(interiorVisitBudgetCheck,{oneFloorMin:18,oneFloorMax:30,threeFloor:34,capped:70,floorZeroVisits:2,floorOneVisits:1},'Indoor visit time must scale with building floors and room rotation must use the current floor memory');



  const restoredBotMemory = await page.evaluate(() => restoreBotMemory({visited:[{lat:1,lng:2},{lat:'bad',lng:3}],visitedBuildings:[4,8,-1,2.5],stuck:99}));
  assert.deepEqual(restoredBotMemory,{visited:[{lat:1,lng:2}],visitedBuildings:[4,8],stuck:10},'Restoring bot memory must preserve validated building history and clamp invalid state');

  // Explorer AI should remember visited places, prioritize nearby fragments and avoid the player.
  const botDecisionCheck = await page.evaluate(() => {
    const bot = { pos: offset(player, 250, 0), memory: { visited: [], stuck: 0 }, goal: null, goalExpires: 0 };
    loot = [{ pos: offset(bot.pos, 80, 0), type: 'map' }];
    const fragmentGoal = chooseBotGoal(bot, Date.now());
    const fragmentState = bot.state;
    botRemember(bot, fragmentGoal);
    const remembered = bot.memory.visited.length;
    bot.pos = offset(player, 40, 0);
    const previousDistance = distance(bot.pos, player);
    const escapeGoal = chooseBotGoal(bot, Date.now() + 1);
    return { fragmentState, remembered, avoidsPlayer: bot.state === 'avoid' && distance(escapeGoal, player) > previousDistance };
  });
  assert.deepEqual(botDecisionCheck, { fragmentState: 'collect', remembered: 1, avoidsPlayer: true }, 'Explorer decision logic must collect, remember and evade appropriately');
  const buildingMemoryCheck = await page.evaluate(() => {
    const bot = { memory: { visited: [], visitedBuildings: [], stuck: 0 } };
    botRememberBuilding(bot, 7);
    botRememberBuilding(bot, 12);
    botRememberBuilding(bot, 7);
    const remembered = botHasVisitedBuilding(bot, 7);
    const otherBuilding = botHasVisitedBuilding(bot, 8);
    const saved = snapshotBots;
    bots = [{ pos: player, memory: bot.memory, needs: {}, supplies: {} }];
    const snapshot = snapshotBots()[0].memory.visitedBuildings;
    bots = [];
    return { remembered, otherBuilding, snapshot };
  });
  assert.deepEqual(buildingMemoryCheck, { remembered: true, otherBuilding: false, snapshot: [12, 7] }, 'Bot building history must avoid repeats and remain saveable');

  const collectorSupplyCheck = await page.evaluate(() => {
    const previousLoot = loot;
    const bot = { pos: offset(player, 250, 0), personality: 'collector', memory: { visited: [], stuck: 0 }, goal: null, goalExpires: 0 };
    loot = [{ pos: offset(bot.pos, 70, 0), type: 'water' }, { pos: offset(bot.pos, 95, 0), type: 'food' }];
    const goal = chooseBotGoal(bot, Date.now());
    const result = { state: bot.state, targetType: bot.targetType, targetDistance: Math.round(distance(bot.pos, goal)) };
    loot = previousLoot;
    return result;
  });
  assert.deepEqual(collectorSupplyCheck, { state: 'collect', targetType: 'resource', targetDistance: 70 }, 'Collector explorers should seek useful supplies when no map fragment is nearby');
  const needAwareLootCheck = await page.evaluate(() => {
    const previousLoot = loot;
    const bot = { pos: offset(player, 250, 0), personality: 'collector', needs: { hydration: 25, nutrition: 100, charge: 100, health: 100 }, memory: { visited: [], stuck: 0 }, goal: null, goalExpires: 0 };
    loot = [{ pos: offset(bot.pos, 60, 0), type: 'food' }, { pos: offset(bot.pos, 80, 0), type: 'water' }];
    const goal = chooseBotGoal(bot, Date.now());
    const result = { targetType: bot.targetType, targetDistance: Math.round(distance(bot.pos, goal)) };
    loot = previousLoot;
    return result;
  });
  assert.deepEqual(needAwareLootCheck, { targetType: 'resource', targetDistance: 80 }, 'Collectors should prefer a slightly farther resource that addresses an urgent need');
  const botSupplyUseCheck = await page.evaluate(() => {
    const bot = { needs: { hydration: 35, nutrition: 42, charge: 30, health: 55 }, supplies: { water: 1, food: 1, battery: 1, bandage: 1 } };
    const result = botManageSupplies(bot);
    return { result, needs: Object.fromEntries(Object.entries(bot.needs).map(([key,value])=>[key,Math.round(value*100)/100])), supplies: bot.supplies };
  });
  assert.deepEqual(botSupplyUseCheck, {
    result: undefined,
    needs: { hydration: 69.92, nutrition: 76.94, charge: 69.96, health: 75 },
    supplies: { water: 0, food: 0, battery: 0, bandage: 0 }
  }, 'Bots should automatically consume supplies by updating their state without creating a cloned return snapshot');
  await page.screenshot({ path: 'juju-world-visual-check.png', fullPage: false });

  const miniMapCullCheck = await page.evaluate(() => {
    const previousBots=bots,previousLoot=loot,previousWaypoint=waypoint,previousLocal=local,previousDraw=miniMapLastDraw;
    let localCalls=0;
    local=(...args)=>{localCalls++;return previousLocal(...args)};
    bots=[{pos:offset(player,100,0)},{pos:offset(player,1200,0)}];
    loot=[{pos:offset(player,150,0),type:'water'},{pos:offset(player,1500,0),type:'food'}];
    waypoint=null;
    miniMapLastDraw=-Infinity;
    drawMiniMap();
    bots=previousBots;loot=previousLoot;waypoint=previousWaypoint;local=previousLocal;miniMapLastDraw=previousDraw;
    return localCalls;
  });
  assert.equal(miniMapCullCheck,2,'The minimap should project only nearby bot and loot markers, skipping distant objects before local-coordinate conversion');

  const sharedEntranceLookupCheck = await page.evaluate(() => {
    const previousNearest=nearestBuildingEntrance,previousVehicles=vehiclePoints,previousFurniture=streetFurniturePoints;
    let lookups=0;
    nearestBuildingEntrance=(...args)=>{lookups++;return previousNearest(...args)};
    vehiclePoints=[];streetFurniturePoints=[];
    updateInteractionPrompt(-1,null);
    nearestBuildingEntrance=previousNearest;vehiclePoints=previousVehicles;streetFurniturePoints=previousFurniture;
    return lookups;
  });
  assert.equal(sharedEntranceLookupCheck,0,'The interaction prompt should reuse the entrance already found by render instead of repeating the building search');

  const waypointProjectionReuseCheck = await page.evaluate(() => {
    const previousProject=project,previousWaypoint=waypoint,previousRevision=projectionRevision;
    let calls=0;
    project=(...args)=>{calls++;return previousProject(...args)};
    waypoint=L.latLng(player.lat+0.0002,player.lng+0.0002);
    const playerPoint=previousProject(player);
    drawWaypoint(playerPoint);
    const firstDrawCalls=calls;
    drawWaypoint(playerPoint);
    const secondDrawCalls=calls-firstDrawCalls;
    project=previousProject;waypoint=previousWaypoint;projectionRevision=previousRevision;
    return {firstDrawCalls,secondDrawCalls};
  });
  assert.deepEqual(waypointProjectionReuseCheck,{firstDrawCalls:1,secondDrawCalls:0},'Waypoint drawing should reuse the player projection and cache the waypoint projection between frames');

  const dynamicMarkerProjectionCacheCheck = await page.evaluate(() => {
    const previousProject=project,previousRevision=projectionRevision;
    let calls=0;
    project=(...args)=>{calls++;return previousProject(...args)};
    const marker=L.latLng(player.lat+0.0001,player.lng+0.0001);
    const first=projectCoordinate(marker),sameRevision=projectCoordinate(marker);
    projectionRevision++;
    const nextRevision=projectCoordinate(marker);
    project=previousProject;projectionRevision=previousRevision;
    return {calls,reusedEntry:first===sameRevision&&sameRevision===nextRevision,refreshedPoint:nextRevision.point!==null};
  });
  assert.deepEqual(dynamicMarkerProjectionCacheCheck,{calls:2,reusedEntry:true,refreshedPoint:true},'Loot and bot markers should reuse their projected screen point until the map projection changes');

  const snapshotBoundsCheck = await page.evaluate(() => {
    const previous={bots,loot,buildingDoorStates};
    bots=Array.from({length:125},(_,i)=>({pos:L.latLng(35+i*.00001,0),personality:'scout'}));
    loot=Array.from({length:3010},(_,i)=>({pos:L.latLng(35+i*.00001,0),type:'water'}));
    buildingDoorStates=Object.fromEntries(Array.from({length:510},(_,i)=>['way:'+String(i+1),false]));
    const snapshot=captureGameSnapshot();
    const result={bots:snapshot.bots.length,loot:snapshot.loot.length,doors:Object.keys(snapshot.buildingDoorStates).length};
    bots=previous.bots;loot=previous.loot;buildingDoorStates=previous.buildingDoorStates;
    return result;
  });
  assert.deepEqual(snapshotBoundsCheck,{bots:120,loot:3000,doors:500},'Save snapshots must cap collections to the same safe limits used during restoration');

  const botSupplyAllocationCheck = await page.evaluate(() => {
    const bot={needs:{hydration:58,nutrition:58,charge:50,health:100},supplies:{water:1,food:1,battery:1}};
    const result=botManageSupplies(bot);
    return {result,hydration:Number(bot.needs.hydration.toFixed(2)),nutrition:Number(bot.needs.nutrition.toFixed(2)),charge:Number(bot.needs.charge.toFixed(2)),water:bot.supplies.water,food:bot.supplies.food,battery:bot.supplies.battery};
  });
  assert.deepEqual(botSupplyAllocationCheck,{result:undefined,hydration:92.92,nutrition:92.94,charge:89.96,water:0,food:0,battery:0},'Bot supply updates should mutate the bot state without allocating an unused cloned snapshot');

  const botMovementAnglesCheck = await page.evaluate(() => ({frozen:Object.isFrozen(BOT_STEP_ANGLES),values:[...BOT_STEP_ANGLES]}));
  assert.deepEqual(botMovementAnglesCheck,{frozen:true,values:[0,.42,-.42,.82,-.82,1.25,-1.25,Math.PI]},'Bot movement should reuse one immutable set of steering angles');

  const unchangedSaveWriteCheck = await page.evaluate(() => {
    const slots=readSaveSlots();
    writeSaveSlots(slots);
    const original=Storage.prototype.setItem;
    let writes=0;
    Storage.prototype.setItem=function(...args){writes++;return original.apply(this,args)};
    const result=writeSaveSlots(slots);
    Storage.prototype.setItem=original;
    return {result,writes};
  });
  assert.deepEqual(unchangedSaveWriteCheck,{result:true,writes:0},'Unchanged save slots must not trigger another localStorage write');

  const promptDomWriteCheck = await page.evaluate(() => {
    const el=document.getElementById('interactionPrompt');
    let proto=el,descriptor=null;
    while(proto&&!descriptor){descriptor=Object.getOwnPropertyDescriptor(proto,'textContent');proto=Object.getPrototypeOf(proto)}
    if(!descriptor)throw new Error('textContent descriptor not found');
    let textWrites=0,classWrites=0;
    Object.defineProperty(el,'textContent',{configurable:true,get(){return descriptor.get.call(this)},set(value){textWrites++;descriptor.set.call(this,value)}});
    const originalToggle=el.classList.toggle.bind(el.classList);
    el.classList.toggle=(...args)=>{classWrites++;return originalToggle(...args)};
    const initialText=el.textContent,initialVisible=el.classList.contains('visible');
    setInteractionPrompt(el,initialText,initialVisible);
    const unchanged={textWrites,classWrites};
    setInteractionPrompt(el,'TEST INTERACTION PROMPT',true);
    const changed={textWrites,classWrites,text:el.textContent,visible:el.classList.contains('visible')};
    delete el.textContent;el.classList.toggle=originalToggle;
    return {unchanged,changed};
  });
  assert.deepEqual(promptDomWriteCheck.unchanged,{textWrites:0,classWrites:0},'Unchanged interaction prompts must not write to the DOM');
  assert.deepEqual(promptDomWriteCheck.changed,{textWrites:1,classWrites:1,text:'TEST INTERACTION PROMPT',visible:true},'Changed prompts should update only the necessary DOM properties');

  const vehicleRenderBufferCheck = await page.evaluate(() => {
    const previousVehicles=vehiclePoints;
    vehiclePoints=[{pos:map.getCenter()}];
    const first=collectVisibleVehicles(map.getBounds()),buffer=first,entry=first[0];
    const second=collectVisibleVehicles(map.getBounds());
    vehiclePoints=previousVehicles;
    return {sameArray:first===second,sameEntry:second[0]===entry,count:second.length,stableBuffer:buffer===visibleVehicleScratch};
  });
  assert.deepEqual(vehicleRenderBufferCheck,{sameArray:true,sameEntry:true,count:1,stableBuffer:true},'Visible vehicle collection should reuse its array and entry objects between frames');

  const nearbySearchCullCheck = await page.evaluate(() => {
    const previousLoot=loot,previousDistance=distance;
    let distanceCalls=0;
    distance=(...args)=>{distanceCalls++;return previousDistance(...args)};
    loot=[{pos:offset(player,25,0),type:'water'},{pos:offset(player,900,0),type:'food'}];
    const nearest=nearestLootIndex(70);
    const calls=distanceCalls;
    loot=previousLoot;distance=previousDistance;
    return {nearest,calls};
  });
  assert.deepEqual(nearbySearchCullCheck,{nearest:0,calls:1},'Nearby loot lookup must skip distant objects before computing precise distance');

  // Intermediate desktop widths must keep the top bar, side panels and bottom actions inside the viewport.
  await page.setViewportSize({width:900,height:720});
  const intermediateHud = await page.evaluate(() => {
    const rect = selector => {
      const element=document.querySelector(selector);
      if(!element) return null;
      const box=element.getBoundingClientRect();
      return {left:box.left,right:box.right,top:box.top,bottom:box.bottom,width:box.width,height:box.height};
    };
    const bottom=rect('.bottom-hud');
    const visibleBottomChildren=[...document.querySelectorAll('.bottom-hud > *')]
      .filter(element=>getComputedStyle(element).display!=='none')
      .map(element=>({name:element.className||element.id,left:element.getBoundingClientRect().left,right:element.getBoundingClientRect().right}));
    return {top:rect('.topbar'),left:rect('.left-panel'),right:rect('.right-panel'),bottom,visibleBottomChildren};
  });
  assert.ok(intermediateHud.left.right < intermediateHud.right.left,'Side panels must remain separated at 900px width');
  assert.ok(intermediateHud.top.bottom <= intermediateHud.left.top,'The top bar must not overlap the side panels');
  assert.ok(intermediateHud.left.bottom <= intermediateHud.bottom.top,'The left panel must not cover the bottom HUD');
  assert.ok(intermediateHud.right.bottom <= intermediateHud.bottom.top,'The right panel must not cover the bottom HUD');
  assert.ok(intermediateHud.visibleBottomChildren.every(item=>item.left>=intermediateHud.bottom.left-1&&item.right<=intermediateHud.bottom.right+1),
    'Every visible bottom HUD action must stay inside the HUD at intermediate desktop width');
  await page.setViewportSize({width:1365,height:900});
  console.log('PASS: intermediate desktop HUD layout',JSON.stringify(intermediateHud));
  console.log('VISUAL FIXTURE COUNTS:', JSON.stringify(visualCounts));

  const visibilityPauseCheck = await page.evaluate(() => {
    const previous = Object.getOwnPropertyDescriptor(document, 'hidden');
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    const pausedFrame = animationFrameId;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
    const resumedFrame = animationFrameId;
    if (previous) Object.defineProperty(document, 'hidden', previous);
    else delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    return { pausedFrame, resumed: resumedFrame !== null };
  });
  assert.equal(visibilityPauseCheck.pausedFrame, null, 'Hiding the tab must cancel the active animation frame');
  assert.equal(visibilityPauseCheck.resumed, true, 'Returning to the visible tab must schedule the game loop again');

  assert.deepEqual(pageErrors, [], `Unexpected browser errors: ${pageErrors.join('; ')}`);
  console.log('PASS: start flow, map/elevation, save restore, mobile controls, Overpass fallback, network failure and retry, browser console');
} finally {
  await browser.close();
}
