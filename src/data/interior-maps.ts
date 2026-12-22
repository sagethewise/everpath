/** Interior maps in our own storage bucket, one file per dungeon or wing. A dungeon that is missing here has no map yet. */
export const mapBucket='https://sabqnocmojsvqchufplj.supabase.co/storage/v1/object/public/everpath-media/dungeon-maps/';
const files:Record<string,string>={
 'alcaz-prison':'alcaz-prison-map_1','blackfathom-deeps':'blackfathom-deeps-map_1','blackrock-depths':'blackrock-depths-map','city-of-dalaran':'city-of-dalaran-map_1',
 'deadmines':'deadmines-map','dire-maul-east':'dire-maul-east-map','dire-maul-north':'dire-maul-north-map','dire-maul-west':'dire-maul-west-map',
 'drowned-city':'drowned-city-map','excavation-wetlands':'excavation-site-wetlands-map','gnomeregan':'gnomeregan-map','kroldok-stronghold':'kroldok-stronghold-map',
 'stratholme-living':'live-stratholme-map','stratholme-undead':'undead-stratholme-map','lower-blackrock':'lower-blackrock-spire-map','upper-blackrock':'upper-blackrock-spire-map',
 'maraudon-foulspore':'maraudon-map_1','maraudon-wicked':'maraudon-map_1','maraudon-earth':'maraudon-map_1','ragefire-chasm':'ragefire-chasm-map',
 'razorfen-downs':'razorfen-downs-map','razorfen-kraul':'razorfen-kraul-map','ruins-of-lordaeron':'ruins-of-lordaeron-map','sm-armory':'scarlet-monastery-armory-map',
 'sm-cathedral':'scarlet-monastery-cathedral-map','sm-graveyard':'scarlet-monastery-graveyard-map','sm-library':'scarlet-monastery-library-map','scholomance':'scholomance-map',
 'shadowfang-keep':'shadowfang-keep-map','shapers-terrace':'shapers-terrace-map','stockade':'stockade-map','sunken-temple':'sunken-temple-map',
 'hall-of-thanes':'hall-of-thanes-map','uldaman':'uldaman-map','wailing-caverns':'wailing-caverns-map','zulfarrak':'zul-farrak-map'
};
/** Drawn by us (scripts/maps), because no map of the dungeon could be used. Not to scale. */
const drawn:Record<string,string>={'blackmaw-hold':'/maps/blackmaw-hold-interior.webp'};
export const isDrawnMap=(slug:string|null|undefined)=>Boolean(slug&&Object.hasOwn(drawn,slug));
/** Address of the interior map, or null. `slug` is the page's slug, a wing's own one where there are wings. */
export const interiorMap=(slug:string|null|undefined)=>slug&&isDrawnMap(slug)?drawn[slug]:slug&&Object.hasOwn(files,slug)?mapBucket+files[slug]+'.webp':null;
/** One drawing covers all three wings of Maraudon. */
export const sharedInteriorMap=(slug:string|null|undefined)=>Boolean(slug?.startsWith('maraudon-'));
