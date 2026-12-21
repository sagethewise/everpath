import {ClassWorkshop} from './ClassWorkshop';

export default function ClassJournal({initialClass=''}:{initialClass?:string}){
 return <ClassWorkshop journal initialClass={initialClass}/>;
}
