export function proofPath(raw:unknown, owner:string, base:string) {
  if(typeof raw!=="string" || !owner || !base) return null;
  const prefix=base.replace(/\/$/,"")+"/storage/v1/object/public/round-proofs/";
  const key=raw.startsWith(prefix)?raw.slice(prefix.length):raw;
  if(!key.startsWith(owner+"/") || !/^[\w-]+\/[\w-]+\.[a-zA-Z0-9]{1,10}$/.test(key)) return null;
  return key;
}
