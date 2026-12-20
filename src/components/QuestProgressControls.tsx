import {useState} from "react";
import type {Progress} from "../lib/eligibility-model.mjs";
import type {QuestProgressModel} from "../lib/use-quest-progress";
import {profileLabel} from "../lib/quest-progress.mjs";
const words={
 tr:{profile:"Yerel karakter profili",newName:"Karakter adı / profil",use:"Profili seç",activate:"Diğer panellerde bu karakteri kullan",default:"Varsayılan (isimsiz)",local:"Hesaba açıkça kaydedilene kadar bu tarayıcıda saklanır.",error:"İlerleme kaydedilemedi veya okunamadı.",progress:"Görev durumu",unknown:"Bilinmiyor",active:"Aktif",completed:"Tamamlandı","not-completed":"Aktif değil / tamamlanmadı"},
 en:{profile:"Local character profile",newName:"Character name / profile",use:"Select profile",activate:"Use this character in other panels",default:"Default (unnamed)",local:"Stored in this browser until explicitly saved to your account.",error:"Progress could not be read or saved.",progress:"Quest status",unknown:"Unknown",active:"Active",completed:"Completed","not-completed":"Neither active nor completed"},
 de:{profile:"Lokales Charakterprofil",newName:"Charaktername / Profil",use:"Profil wählen",activate:"Diesen Charakter in anderen Bereichen verwenden",default:"Standard (unbenannt)",local:"Bis zum ausdrücklichen Speichern im Konto in diesem Browser gespeichert.",error:"Fortschritt konnte nicht gelesen oder gespeichert werden.",progress:"Queststatus",unknown:"Unbekannt",active:"Aktiv",completed:"Abgeschlossen","not-completed":"Weder aktiv noch abgeschlossen"}
};
export function QuestProfileControls({model,locale,showDashboardLink=true}:{model:QuestProgressModel;locale:keyof typeof words;showDashboardLink?:boolean}){
 const t=words[locale],[name,setName]=useState("");
 return <div style={{marginBlock:8}}><label>{t.profile} {model.pinned?<strong>{model.label}</strong>:<select value={model.profile} onChange={e=>model.select(e.target.value)} disabled={!model.ready}>{model.profiles.map(p=><option key={p} value={p}>{p==="named:default"?t.default:profileLabel(p)}</option>)}</select>}</label>{" "}{model.pinned?<button type="button" disabled={!model.ready} onClick={()=>model.select(model.profile)}>{t.activate}</button>:<><input aria-label={t.newName} placeholder={t.newName} value={name} maxLength={64} onChange={e=>setName(e.target.value)}/><button type="button" disabled={!name.trim()} onClick={()=>{if(model.create(name))setName("")}}>{t.use}</button></>}<p><small>{t.local}</small>{showDashboardLink&&<> · <a href="#/character-progress">{locale==="tr"?"Karakter ilerlemesi":locale==="de"?"Charakterfortschritt":"Character progression"}</a></>}</p>{model.error&&<p role="alert">{t.error}</p>}</div>
}
export function QuestProgressSelect({model,id,locale}:{model:QuestProgressModel;id:number;locale:keyof typeof words}){
 const t=words[locale];return <label> {t.progress} <select aria-label={t.progress+" · #"+id} value={model.progress[id]??"unknown"} disabled={!model.ready} onChange={e=>model.update(id,e.target.value as Progress)}>{(["unknown","active","completed","not-completed"] as const).map(s=><option key={s} value={s}>{t[s]}</option>)}</select></label>
}
