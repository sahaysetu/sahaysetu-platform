import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dashboard=readFileSync(new URL('../public/laboratory-dashboard.js',import.meta.url),'utf8');
const embeddedSource=readFileSync(new URL('../src/client-assets.js',import.meta.url),'utf8');
const match=embeddedSource.match(/const LABORATORY_DASHBOARD_JS = ("(?:\\\\.|[^"\\\\])*");/);
assert.ok(match,'embedded laboratory dashboard asset must exist');
const embedded=JSON.parse(match[1]);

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
