import {ClassWorkshop} from './ClassWorkshop';

export default function ClassJournal({initialClass='',guide}:{initialClass?:string;guide?:string}){
 return <ClassWorkshop journal initialClass={initialClass} guide={guide}/>;
}
