import process from "node:process";
const base=(process.env.PREVIEW_BASE_URL||"").replace(/\/+$/,"");
if(!base){console.error("Set PREVIEW_BASE_URL to the approved Preview Worker URL before running live verification.");process.exit(2);}
const checks=[["homepage","/","text/html"],["app.js","/app.js","javascript"],["styles.css","/styles.css","text/css"],["admin dashboard","/admin.html","text/html"],["doctor dashboard","/doctor-dashboard.html","text/html"],["laboratory dashboard","/laboratory-dashboard.html","text/html"]];
let failed=false;
for(const [name,route,mime] of checks){
 try{const response=await fetch(base+route,{redirect:"manual",headers:{Accept:"*/*"}});const type=response.headers.get("content-type")||"";const body=response.status===200?await response.text():"";const valid=response.status===200&&type.toLowerCase().includes(mime)&&body.length>0;
  console.log((valid?"PASS ":"FAIL ")+name+": HTTP "+response.status+", "+(type||"no content-type")+(body?" ("+body.length+" chars)":""));if(!valid)failed=true;
 }catch(error){console.error("FAIL "+name+": "+error.message);failed=true;}
}
if(failed){console.error("Preview live verification failed.");process.exit(1);}
console.log("All public Preview smoke checks passed. This does not replace authenticated booking and dashboard workflow tests.");