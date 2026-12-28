export type StoryQuest={id:number;name:string;side:string|null;status:string;heroClass?:string;step?:{giver:string;place:string;goals:{name:string;count:number}[]}};
export type StoryStep={choice:boolean;quests:StoryQuest[][]};
export type StoryTrack={side:'Alliance'|'Horde'|null;before:StoryStep[];after:StoryStep[]};
export type StoryGraph={rootId:number;truncated:boolean;depthLimit?:number;nodes:(StoryQuest&{previousDepth:number|null;nextDepth:number|null})[];edges:{fromId:number;toId:number;relation:string;direction:'previous'|'next'}[]};
export function questStory(graph:StoryGraph):{tracks:StoryTrack[];earlier:boolean;later:boolean};
