const fs=require('fs');
const files=[
 'node_modules/expo-asset/build/AssetUris.js',
 'node_modules/expo-asset/src/AssetUris.ts',
 'node_modules/.expo-asset-w2Ysqbqj/build/AssetUris.js',
 'node_modules/.expo-asset-w2Ysqbqj/src/AssetUris.ts',
];
for(const f of files){
  if(!fs.existsSync(f)) continue;
  let c=fs.readFileSync(f,'utf8');
  if(c.includes('urlObject.pathname =') || c.includes('urlObject.protocol =')){
    if(f.endsWith('.js')){
      c=c.replace(/export function getManifestBaseUrl\(manifestUrl\) \{[\s\S]*?return urlObject\.href;\s*\}/,
`export function getManifestBaseUrl(manifestUrl) {
    let normalizedUrl = manifestUrl;
    if (normalizedUrl.startsWith('exp://')) {
        normalizedUrl = 'http://' + normalizedUrl.slice(6);
    }
    else if (normalizedUrl.startsWith('exps://')) {
        normalizedUrl = 'https://' + normalizedUrl.slice(7);
    }
    const urlObject = new URL(normalizedUrl);
    const directory = urlObject.pathname.substring(0, urlObject.pathname.lastIndexOf('/') + 1);
    return \`\${urlObject.protocol}//\${urlObject.host}\${directory}\`;
}`);
    } else {
      c=c.replace(/export function getManifestBaseUrl\(manifestUrl: string\): string \{[\s\S]*?return urlObject\.href;\s*\}/,
`export function getManifestBaseUrl(manifestUrl: string): string {
  let normalizedUrl = manifestUrl;
  if (normalizedUrl.startsWith('exp://')) {
    normalizedUrl = 'http://' + normalizedUrl.slice(6);
  } else if (normalizedUrl.startsWith('exps://')) {
    normalizedUrl = 'https://' + normalizedUrl.slice(7);
  }
  const urlObject = new URL(normalizedUrl);
  const directory = urlObject.pathname.substring(0, urlObject.pathname.lastIndexOf('/') + 1);
  return \`\${urlObject.protocol}//\${urlObject.host}\${directory}\`;
}`);
    }
    fs.writeFileSync(f,c);
    console.log('patched',f);
  }
}
