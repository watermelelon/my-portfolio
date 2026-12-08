import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const directory = new URL('../public/images/store-layers/', import.meta.url);
const embedded = async (name) => `data:image/svg+xml;base64,${Buffer.from(await readFile(new URL(name, directory))).toString('base64')}`;
const room = await embedded('interior.svg');
const panel = await embedded('door-panel.svg');
const glow = await embedded('door-glow.svg');
const sign = await embedded('after-hours-sign.svg');
const colors = ['#b86d3e', '#b79a5d', '#7c9a81'];
function word(text, y, size = 61) {
  const spacing = size + 5;
  const start = 450 - (text.length - 1) * spacing / 2;
  return [...text].map((letter, i) => `<g transform="translate(${start + i * spacing} ${y})"><circle r="${size / 2}" fill="#1b2d28" stroke="#677268"/><circle r="${size * .44}" fill="none" stroke="#495b50"/><circle r="${size * .38}" fill="none" stroke="#495b50"/><circle r="${size * .315}" fill="${colors[i % 3]}"/><text text-anchor="middle" dominant-baseline="central" font-family="Georgia,serif" font-weight="bold" font-size="${size * .5}" fill="#152a25">${letter}</text></g>`).join('');
}
const portrait = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="900" height="1400" viewBox="0 0 900 1400">
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#202a4b"/><stop offset=".65" stop-color="#78577e"/><stop offset="1" stop-color="#b58b86"/></linearGradient><pattern id="grain" width="180" height="230" patternUnits="userSpaceOnUse"><path d="m13 0 8 61-6 32m131 40-8 25 10 50" fill="none" stroke="#172426" opacity=".2"/><path d="M0 210h180" stroke="#34413d" opacity=".15"/></pattern><radialGradient id="window"><stop stop-color="#e5b56a"/><stop offset="1" stop-color="#85603f"/></radialGradient><radialGradient id="spill"><stop stop-color="#ffb951" stop-opacity=".5"/><stop offset="1" stop-color="#ffb951" stop-opacity="0"/></radialGradient></defs>
<g id="sky-background"><rect width="900" height="1400" fill="url(#sky)"/><path d="M0 170q450 200 900-10M0 195q450 200 900-10" fill="none" stroke="#232c3d" opacity=".3"/></g>
<g id="neighbor-buildings" fill="#353d48" stroke="#565c63" stroke-width="6"><path d="M-80 370h180v800H-80Zm880-110h180v910H800Z"/><path d="M-60 400h140m740-110h140" stroke-width="18"/><path d="M0 470h60v100H0Zm0 170h60v100H0Zm840-230h60v110h-60Zm0 180h60v110h-60Z" fill="#786e57"/></g>
<g id="pavement"><path d="M0 1170h900v230H0Z" fill="#343f40"/><path d="M0 1260h900M0 1335h900M100 1170l-40 230m200-230v230m180-230 40 230m140-230 80 230m120-230 100 230" stroke="#8d9581" opacity=".15"/></g>
<g id="facade"><path d="M110 530h680v640H110Z" fill="#243b35" stroke="#4e6553" stroke-width="12"/><path d="m98 515 18-20h667l22 20Z" fill="#7b8970"/><path d="M98 515h707v35H98Z" fill="#32493e" stroke="#172a25" stroke-width="7"/><path d="M110 530h680v640H110Z" fill="url(#grain)"/></g>
<g id="roof-sign"><image href="${sign}" x="120" y="275" width="660" height="218"/></g>
<g id="hanging-role-signs" font-family="Arial,sans-serif" font-size="17" font-weight="600" text-anchor="middle" fill="#f9e7be">
${['Creative Technologist', 'Software Engineer', 'Research Enthusiast'].map((role, i) => `<g transform="translate(${145 + i * 209} 594)"><path d="M25-45v45m150-45v45" stroke="#bba97c"/><rect width="195" height="50" fill="#26372e" stroke="#a29870"/><text x="97" y="30">${role}</text></g>`).join('')}
</g>
<g id="display-windows"><image href="${room}" x="147" y="705" width="186" height="408" preserveAspectRatio="xMidYMid slice"/><image href="${room}" x="575" y="705" width="178" height="408" preserveAspectRatio="xMidYMid slice"/><rect x="142" y="700" width="196" height="418" fill="#6c5732" fill-opacity=".2" stroke="#73866b" stroke-width="10"/><rect x="570" y="700" width="188" height="418" fill="#6c5732" fill-opacity=".2" stroke="#73866b" stroke-width="10"/><text x="157" y="757" fill="#ffe9b5" font-family="Georgia,serif" font-size="29">Good ideas.</text><text x="157" y="797" fill="#ffe9b5" font-family="Georgia,serif" font-style="italic" font-size="30">Good grooves.</text><g fill="#987348" stroke="#715039" stroke-width="5"><path d="M160 1035h160v66H160Z"/><path d="m175 1035-5-86 64-9 12 95m-5-4 19-99 58 14-14 89" fill="#546655"/></g><rect x="605" y="747" width="118" height="45" rx="5" fill="#25324b" stroke="#ff80c7"/><text x="619" y="779" fill="#fff0fc" style="filter:drop-shadow(0 0 4px #ff45b5) drop-shadow(0 0 10px #ff168f)" font-family="Arial" font-size="30">OPEN</text><g fill="#a47e4d" stroke="#d6ba7c" stroke-width="6"><path d="m594 840 64-7 8 83-64 7Z"/><path d="m676 851 57 6-8 79-57-6Z"/><path d="m622 962 83-4 5 83-83 4Z"/></g></g>
<g id="door-interior-layer"><image href="${room}" x="364" y="698" width="180" height="426" preserveAspectRatio="xMidYMid slice"/></g>
<g id="door-panel-layer"><image href="${panel}" x="354" y="680" width="200" height="440"/></g>
<g id="door-glow-layer" opacity=".35"><image href="${glow}" x="212" y="650" width="480" height="720"/></g>
<g id="props"><path d="m692 1090 73-4 19 132-81 4Z" fill="#283a2d" stroke="#9a7952" stroke-width="9"/><text x="703" y="1133" fill="#e9d5a4" font-family="Georgia,serif" font-size="15">Fresh work.</text><text x="703" y="1157" fill="#e9d5a4" font-family="Georgia,serif" font-size="14">Recently</text><text x="714" y="1176" fill="#e9d5a4" font-family="Georgia,serif" font-size="14">added!</text><path d="M734 490v-19q0-20 20-20t20 20v19Zm2-35-2-16 13 9m14 0 14-9-2 16m-37 31h-27" fill="#202c26" stroke="#202c26" stroke-width="7"/></g>
<g id="wet-reflections" fill="none" stroke-linecap="round"><path d="M400 1192h108m-126 17h139m-155 19h162m-170 27h178" stroke="#d8a354" stroke-width="9" opacity=".22"/><path d="M611 1200h99m-87 19h103m-109 25h119" stroke="#bd76a3" stroke-width="5" opacity=".2"/><ellipse cx="207" cy="1267" rx="110" ry="12" stroke="#a69b7626"/></g>
</svg>`;
await writeFile(new URL('shop-mobile.svg', directory), portrait);
const alternative = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="330" viewBox="0 0 1000 330"><rect width="1000" height="330" fill="#172c29"/><rect x="10" y="10" width="980" height="310" rx="6" fill="#bfaa7d" stroke="#f0cb83" stroke-width="4"/><g fill="#ffcc7e">${Array.from({ length: 24 }, (_, i) => `<circle cx="${28 + i * 41}" cy="28" r="4"/><circle cx="${28 + i * 41}" cy="302" r="4"/>`).join('')}</g><g fill="#273c32" font-family="Georgia,serif" font-weight="bold" text-anchor="middle"><text x="500" y="140" font-size="105">EMILIO</text><text x="500" y="265" font-size="108">SANTAMARIA</text></g><g fill="#1a2b26" stroke="#6d7a65"><circle cx="125" cy="95" r="44"/><circle cx="875" cy="95" r="44"/></g><g fill="#ba824a"><circle cx="125" cy="95" r="16"/><circle cx="875" cy="95" r="16"/></g></svg>`;
await writeFile(new URL('sign-alternative.svg', directory), alternative);
await writeFile(new URL('door-assembly.svg', directory), `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900"><g id="interior"><image href="${room}" x="218" y="120" width="164" height="290" preserveAspectRatio="xMidYMid slice"/></g><g id="panel"><image href="${panel}" x="200" y="100" width="200" height="440"/></g><g id="glow" opacity=".4"><image href="${glow}" width="600" height="900"/></g></svg>`);
await writeFile(new URL('manifest.json', directory), JSON.stringify({
  version: 3,
  sceneManifest: "../store-baked/layer-manifest.json",
  layoutStatus: "locked",
  master: { file: 'door-assembly.svg', width: 600, height: 900 },
  layers: [
    { name: 'interior', file: 'interior.svg', nativeSize: [600, 900], assemblyRect: [218, 120, 164, 290], fit: 'cover' },
    { name: 'panel', file: 'door-panel.svg', nativeSize: [200, 440], assemblyRect: [200, 100, 200, 440], hinge: [200, 100], localTransformOrigin: '0% 50%' },
    { name: 'glow', file: 'door-glow.svg', nativeSize: [600, 900], assemblyRect: [0, 0, 600, 900], blendMode: 'screen' },
  ],
  portrait: 'shop-mobile.svg', selectedSign: 'after-hours-sign.svg', interior3x: 'interior-3x.svg', alternative: 'sign-alternative.svg',
  runtime: { panel: '.shop-door__leaf', interior: '.shop-door__interior', glow: '.store-glow--amber', firstFrame: '.work-room-arrival', pauseAttribute: 'data-motion-paused', performanceAttribute: 'data-performance-mode', plates: '../store-baked/manifest.json', interiorImage: '../store-baked/interior.webp' },
}, null, 2));
console.log(`Exported self-contained SVG compositions to ${fileURLToPath(directory)}`);
