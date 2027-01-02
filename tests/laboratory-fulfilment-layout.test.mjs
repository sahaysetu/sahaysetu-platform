import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dashboard=readFileSync(new URL('../public/laboratory-dashboard.js',import.meta.url),'utf8');
const embeddedSource=readFileSync(new URL('../src/client-assets.js',import.meta.url),'utf8');
const marker='const LABORATORY_DASHBOARD_JS = ';
const start=embeddedSource.indexOf(marker);
assert.ok(start>=0,'embedded laboratory dashboard asset must exist');
const literalStart=start+marker.length;
const end=embeddedSource.indexOf(';\\n',literalStart);
assert.ok(end>literalStart,'embedded laboratory dashboard literal must be terminated');
const embedded=JSON.parse(embeddedSource.slice(literalStart,end));

test('mixed Home Collection and Centre Visit fulfilment groups render together inside Home Collection',()=>{
 const home=dashboard.indexOf('<section class="lab-panel lab-home-collection-group">');
 const associated=dashboard.indexOf('<div class="lab-associated-visit-groups">',home);
 const visit=dashboard.indexOf("'+visitMarkup+'</div>'",associated);
 assert.ok(home>=0&&associated>home&&visit>associated,'Centre Visit group markup must be nested inside the Home Collection panel');
 assert.match(dashboard,/:visitMarkup\)/,'standalone Centre Visit bookings retain their own group display');
});

test('embedded laboratory dashboard matches the public dashboard source',()=>{
 assert.equal(embedded,dashboard);
});
