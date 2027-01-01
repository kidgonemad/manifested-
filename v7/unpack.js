// Files may be packed with gzip under their plain name (the server of the page does not pack .bin): seen by the first two bytes.
export const unpack = async b => { const u = new Uint8Array(b, 0, 2); return u[0] === 0x1f && u[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; };
export const grab = async url => { const r = await fetch(url); if (!r.ok) throw Error(`${url}: ${r.status}`); return unpack(await r.arrayBuffer()); };
