export function portalPath(slug:unknown):string|null {
 return typeof slug==='string'&&slug.length>=3&&slug.length<=63&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)?'/anamnese/'+slug:null;
}
