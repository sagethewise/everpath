import QuestGraphPanel from '../components/QuestGraphPanel';
type Link={id:number;name:string;relation:string;source:string};
export type QuestChainData={previous:Link[];next:Link[];questLine?:{name:string;part:number|null;of:number|null}|null};
export function DungeonQuestChain({root,onQuest}:{root:{id:number;name:string;chain:QuestChainData};onQuest:(id:number,name:string)=>void}){
 return <QuestGraphPanel key={root.id} id={root.id} onQuest={onQuest} inline direct={root.chain}/>;
}
