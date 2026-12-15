// Field atlas sections are navigational groupings, not official biome boundaries.
const SECTIONS = {
 'Elder Tree Wilds': [
  {name:'Central grove',ids:[1,8,9,14,15,16,20]},
  {name:'Western woods',ids:[2,3,17,18,19]},
  {name:'Northern isles',ids:[4,5,6,7]},
  {name:'Eastern reaches',ids:[10,11,12,13]}
 ],
 'Stormspire Crags': [
  {name:'Northern crags',ids:[22,25,29,35,36,37,38,39,40]},
  {name:'Western ridges',ids:[28,30,31,32,33,34]},
  {name:'Southern crags',ids:[21,23,27]},
  {name:'Far south',ids:[24,26]}
 ],
 'Scarlet Frostlands': [
  {name:'Northwest glacier',ids:[41,54,59,60]},
  {name:'Eastern icefields',ids:[42,43,44,45,46]},
  {name:'Western cliffs',ids:[47,48,56,57]},
  {name:'Central frostlands',ids:[49,50,53,55,58]},
  {name:'Southern reaches',ids:[51,52]}
 ],
 'Ashbloom Peaks': [
  {name:'Central caldera',ids:[63,67,74,75,78,79,80]},
  {name:'Eastern peaks',ids:[71,72,73,76,77]},
  {name:'Northern range',ids:[68,69,70]},
  {name:'Southwest islands',ids:[61,62,64,65,66]}
 ],
 'Elemental Sanctum': [
  {name:'Western sanctum',ids:[81,83]},
  {name:'Eastern sanctum',ids:[82,84]}
 ]
};
for(const sections of Object.values(SECTIONS)) for(const s of sections) s.ids=s.ids.map(n=>'t'+String(n).padStart(2,'0'));
