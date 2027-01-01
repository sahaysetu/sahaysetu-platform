import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
const root = process.cwd();
const publicDir = path.join(root, "public");
const required = ["index.html","styles.css","app.js","admin.html","admin-centre.js","admin-centre.css","doctor-dashboard.html","doctor-dashboard.js","laboratory-dashboard.html","laboratory-dashboard.js","sahaysetu-logo.png"];
const errors = [];
async function isFile(file) { try { return (await stat(file)).isFile(); } catch { return false; } }
async function isDirectory(dir) { try { return (await stat(dir)).isDirectory(); } catch { return false; } }
async function walk(dir) { const out=[]; for (const e of await readdir(dir,{withFileTypes:true})) { const f=path.join(dir,e.name); if(e.isDirectory()) out.push(...await walk(f)); else if(e.isFile()) out.push(f); } return out; }
if (!(await isFile(path.join(root,"wrangler.jsonc")))) errors.push("wrangler.jsonc is missing.");
if (!(await isDirectory(publicDir))) errors.push("public/ asset directory is missing.");
if (await isDirectory(publicDir)) {
 const files=await walk(publicDir);
 const names=new Set(files.map(f=>path.relative(publicDir,f).split(path.sep).join("/")));
 for(const name of required) if(!names.has(name)) errors.push("Required asset missing: public/"+name);
 for(const file of files) { const size=(await stat(file)).size; if(!size) errors.push("Empty asset: "+path.relative(root,file)); if(size>25*1024*1024) errors.push("Unexpectedly large asset (>25 MiB): "+path.relative(root,file)); }
 for(const file of files.filter(f=>f.endsWith(".html"))) {
  const html=await readFile(file,"utf8");
  const refs=[...html.matchAll(/\b(?:src|href)\s*=\s*["\x27]([^"\x27]+)["\x27]/gi)].map(m=>m[1]);
  for(const ref of refs) { if(!ref || /^(https?:|data:|blob:|mailto:|tel:|javascript:|#)/i.test(ref)) continue;
   const raw=decodeURIComponent(ref.split(/[?#]/,1)[0]); if(!raw || raw==="/") continue;
   const target=path.resolve(publicDir,"."+ (raw.startsWith("/")?raw:"/"+raw));
   if(target!==publicDir && !target.startsWith(publicDir+path.sep)) errors.push("Asset reference escapes public/: "+path.relative(root,file)+" -> "+ref);
   else if(!(await isFile(target))) errors.push("Broken local asset reference: "+path.relative(root,file)+" -> "+ref);
  }
 }
}
let config=""; try { config=await readFile(path.join(root,"wrangler.jsonc"),"utf8"); } catch {}
if(config) {
 if(!/"name"\s*:\s*"sahaysetu-platform-preview"/.test(config)) errors.push("wrangler.jsonc must target the approved Preview Worker.");
 if(!/"directory"\s*:\s*"\.\/public"/.test(config)) errors.push("wrangler.jsonc must package ./public as Worker assets.");
 if(!/"binding"\s*:\s*"ASSETS"/.test(config)) errors.push("wrangler.jsonc must expose assets as ASSETS.");
 if(!config.includes("c165200b-6ce6-4465-93ba-22da0b30a0bf")) errors.push("Approved Preview D1 database ID is missing.");
}
if(errors.length) { console.error("\nPreview asset verification FAILED:\n"+errors.map(x=>" - "+x).join("\n")); process.exit(1); }
console.log("Preview asset verification passed: "+required.length+" required assets and all literal local HTML asset references are present. Wrangler generates hashes and the manifest during deployment.");