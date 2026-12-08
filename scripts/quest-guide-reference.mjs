/** Manually reviewed, quest-ID-scoped Classic reference. Not an API response or Forever verification.
 * Source: https://foreverdb.net/quest/3519-a-friend-in-need (indexed page).
 * Original Classic source: CMaNGOS classic-db, GPL-3.0. No quest prose copied.
 */
export function supplementQuestReference(quest){
 if(quest.id!==3519)return quest;
 const reference='ForeverDB.net · Classic reference (CMaNGOS classic-db, GPL-3.0)';
 const existing=quest.rewards;
 return {...quest,completionGuide:quest.completionGuide||'Talk to Dirania Silvershine in Shadowglen.',guideSource:quest.completionGuide?quest.guideSource:reference,rewards:existing?.reputation?.length?existing:{...(existing??{guaranteed:[],choices:[],experience:null,moneyCopper:null,source:reference}),reputation:[{name:'Darnassus',amount:25,source:reference}]},sourceUrl:'https://foreverdb.net/quest/3519-a-friend-in-need'};
}
