const open = () => new Promise((ok, no) => {
  const r = indexedDB.open('sandcity', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('saves');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
async function run(mode, action) {
  const db = await open();
  return new Promise((ok, no) => {
    const t = db.transaction('saves', mode), r = action(t.objectStore('saves'));
    t.oncomplete = () => { db.close(); ok(r.result); }; t.onerror = () => no(t.error);
  });
}
export const load = () => run('readonly', s => s.get('slot1'));
export const save = data => run('readwrite', s => s.put(data, 'slot1'));
export const clear = () => run('readwrite', s => s.delete('slot1'));
