// Generate self-hosted, pinned browser-only assets. Never transmit the user's PDF.
import {readFileSync,writeFileSync} from 'node:fs';
const root=process.argv[2];if(!root)throw Error('Specify installed pdfjs-dist path');
const pkg=JSON.parse(readFileSync(root+'/package.json','utf8'));if(pkg.version!=='5.4.624')throw Error('Unexpected PDF.js version');
const assets={};for(const f of ['pdf','pdf.worker'])assets[f+'.mjs']=readFileSync(root+'/legacy/build/'+f+'.min.mjs','utf8');
assets['pdf-LICENSE.txt']=readFileSync(root+'/LICENSE','utf8');
writeFileSync(new URL('../worker/src/meet/pdf-assets.mjs',import.meta.url),'// Generated from PDF.js '+pkg.version+' (Apache-2.0)\nexport const pdfAssets='+JSON.stringify(assets)+';\n');
console.log('Generated same-origin PDF.js assets: '+pkg.version);
